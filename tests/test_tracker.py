import csv
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import tracker


class TrackerTest(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.store = tracker.Store(self.root)
        self.linkedin = "https://ae.linkedin.com/jobs/view/finance-manager-123"
        self.external = "https://example.test/jobs/456"
        self.write("roles", [
            {"title": "Finance Manager", "company": "Acme", "url": self.linkedin, "source": "LinkedIn"},
            {"title": "Analyst", "company": "Acme", "url": self.external, "source": "Employer careers"},
        ])
        self.write("people", [
            {"person": "J. Example", "company": "Acme", "linkedin_url": "https://ae.linkedin.com/in/example/?trk=unused", "role": "Analyst"},
            {"person": "Unknown Link", "company": "Acme", "linkedin_url": "https://linkedin.com/company/acme", "role": "Analyst"},
            {"person": "not found", "company": "Acme", "linkedin_url": "", "role": "Analyst"},
        ])
        self.write("outreach", [
            {"person": "J. Example", "company": "Acme", "linkedin_url": "https://www.linkedin.com/in/example", "related_role": "Analyst", "status": "drafted", "email": "private@example.test"}
        ])

    def write(self, source, rows):
        relative, required = tracker.FILES[source]
        path = self.root / relative
        path.parent.mkdir(exist_ok=True, parents=True)
        with path.open("w", newline="", encoding="utf-8") as stream:
            writer = csv.DictWriter(stream, sorted(set(required).union(*(r.keys() for r in rows))))
            writer.writeheader()
            writer.writerows(rows)
        return path

    def roles(self):
        return {r["title"]: r for r in self.store.read()["roles"]}

    def test_unknown_linkedin_is_not_easy_apply_and_external_has_no_fabricated_status(self):
        roles = self.roles()
        self.assertEqual(roles["Finance Manager"]["route"], "check")
        self.assertEqual(roles["Analyst"]["route"], "external")
        self.assertEqual(roles["Analyst"]["status"], "")

    def test_refresh_joins_new_application_log_by_canonical_url(self):
        self.assertEqual(self.roles()["Finance Manager"]["route"], "check")
        self.write("applications", [{
            "role_url": "https://www.linkedin.com/jobs/view/123/?trk=unused",
            "apply_channel": "linkedin_easy_apply",
            "status": "Ready",
            "submitted_at": "",
            "notes": "private application note",
        }, {
            "role_url": self.external,
            "apply_channel": "external",
            "status": "Submitted",
            "submitted_at": "2026-11-30",
        }])
        roles = self.roles()
        self.assertEqual(roles["Finance Manager"]["route"], "linkedin")
        self.assertEqual(roles["Finance Manager"]["status"], "ready")
        self.assertEqual(roles["Analyst"]["submitted_at"], "2026-11-30")
        self.assertEqual(roles["Analyst"]["status"], "submitted")
        self.assertNotIn("private application note", json.dumps(roles))

    def test_linkedin_redirect_uses_direct_link_when_available(self):
        path = self.write("applications", [{
            "role_url": self.linkedin, "apply_channel": "linkedin_redirect", "status": "pending",
            "apply_url": "https://careers.example.test/jobs/1",
        }])
        role = self.roles()["Finance Manager"]
        self.assertEqual((role["route"], role["url"]), ("external", "https://careers.example.test/jobs/1"))
        path.unlink()
        self.assertEqual(self.roles()["Finance Manager"]["route"], "check")

    def test_unverified_easy_apply_is_a_checkable_lead_not_a_confirmed_route(self):
        self.write("applications", [{
            "role_url": self.linkedin,
            "apply_channel": "linkedin_easy_apply",
            "status": "listed_for_fahad",
            "notes": "Easy Apply vs redirect not checked.",
        }])
        role = self.roles()["Finance Manager"]
        self.assertEqual(role["route"], "check")
        self.assertEqual(role["linkedin_url"], self.linkedin)
        self.assertNotIn("not checked", json.dumps(role))

    def test_linkedin_prep_joins_questions_and_does_not_expose_external_rows(self):
        self.write("linkedin_prep", [
            {"role_url": "https://www.linkedin.com/jobs/view/123/", "question": "Experience?", "suggested_answer": "[your years]", "question_status": "likely"},
            {"role_url": self.linkedin, "question": "Availability?", "suggested_answer": "[your notice period]", "question_status": "confirmed"},
            {"role_url": self.external, "question": "External question", "suggested_answer": "not part of this view"},
        ])
        roles = self.roles()
        self.assertEqual(roles["Finance Manager"]["questions"], [
            {"question": "Experience?", "answer": "[your years]", "confirmed": False},
            {"question": "Availability?", "answer": "[your notice period]", "confirmed": True},
        ])
        self.assertEqual(roles["Analyst"]["questions"], [])

    def test_verified_employer_destination_and_result_are_exposed_without_private_notes(self):
        employer = "https://careers.example.test/openings/456"
        self.write("applications", [{
            "role_url": self.external, "apply_channel": "external", "status": "submitted",
            "employer_url": employer, "result_summary": "The site confirmed receipt.", "notes": "private note",
        }])
        role = self.roles()["Analyst"]
        self.assertEqual((role["url"], role["employer_url"], role["action_label"]), (employer, employer, "Open employer listing"))
        self.assertEqual(role["result_summary"], "The site confirmed receipt.")
        self.assertNotIn("private note", json.dumps(role))

    def test_contacts_dedupe_across_logs_and_require_profile_links(self):
        result = self.store.read()
        self.assertEqual(result["missing_profiles"], 1)
        self.assertEqual(len(result["contacts"]), 1)
        contact = result["contacts"][0]
        self.assertEqual(contact["url"], "https://www.linkedin.com/in/example")
        self.assertEqual(contact["roles"], [{"title": "Analyst", "status": "drafted"}])
        self.assertNotIn("private@example.test", json.dumps(result))

    def test_outreach_drafts_are_scoped_to_the_matching_role_and_verified_profile(self):
        self.write("outreach", [
            {"person": "J. Example", "company": "ACME", "related_role": "Analyst",
             "linkedin_url": "", "linkedin_note": "Connection note", "email_subject": "Hello",
             "email_body": "Draft email", "email": "private@example.test", "notes": "private notes"},
            {"person": "not found", "company": "Acme", "related_role": "Analyst",
             "linkedin_url": "", "email_body": "Unassigned template"},
            {"person": "Unknown Link", "company": "Acme", "related_role": "Analyst",
             "linkedin_url": "", "email_body": "Do not expose an unverified person"},
            {"person": "J. Example", "company": "Other company", "related_role": "Analyst",
             "linkedin_url": "https://www.linkedin.com/in/example", "email_body": "Wrong role"},
        ])
        roles = self.roles()
        self.assertFalse(roles["Finance Manager"]["outreach_drafts"])
        linked, unassigned = roles["Analyst"]["outreach_drafts"]
        self.assertEqual((linked["name"], linked["url"]), ("J. Example", "https://www.linkedin.com/in/example"))
        self.assertEqual((linked["linkedin_note"], linked["email_subject"], linked["email_body"]),
                         ("Connection note", "Hello", "Draft email"))
        self.assertEqual((unassigned["name"], unassigned["url"]), ("", ""))
        self.assertNotIn("private", json.dumps(roles))

    def test_former_contact_stays_out_of_active_outreach(self):
        self.write("people", [{"person": "J. Example", "company": "Acme", "title": "Former recruiter", "linkedin_url": "https://linkedin.com/in/example"}])
        self.assertTrue(self.store.read()["contacts"][0]["inactive"])

    def test_url_validation(self):
        for value in ["javascript:alert(1)", "https://linkedin.com.evil.test/in/example", "https://linkedin.com@evil.test/in/example", "https://www.linkedin.com/search/results/people/"]:
            self.assertEqual(tracker.profile_url(value), "")

    def test_malformed_update_keeps_last_good_snapshot(self):
        initial = self.store.read()
        (self.root / "uae-job-hunt" / "roles-seen.csv").write_text("broken\n")
        self.assertEqual(self.store.read(), {**initial, "stale": True})

    def test_api_only_exposes_projection_and_is_read_only(self):
        with patch.object(tracker, "store", self.store):
            status = []
            start = lambda value, headers: status.append(value)
            res = tracker.application({"PATH_INFO": "/api/tracker", "REQUEST_METHOD": "GET"}, start)
            self.assertEqual(status[-1], "200 OK")
            self.assertEqual(len(json.loads(res[0])["roles"]), 2)
            tracker.application({"PATH_INFO": "/api/tracker", "REQUEST_METHOD": "POST"}, start)
            self.assertEqual(status[-1], "405 Method Not Allowed")
            tracker.application({"PATH_INFO": "/uae-job-hunt/people.csv", "REQUEST_METHOD": "GET"}, start)
            self.assertEqual(status[-1], "404 Not Found")
            tracker.application({"PATH_INFO": "/applicant-answers.json", "REQUEST_METHOD": "GET"}, start)
            self.assertEqual(status[-1], "404 Not Found")


if __name__ == "__main__":
    unittest.main()
