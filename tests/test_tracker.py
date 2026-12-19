import csv
import json
import unittest
import wave
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import tracker
from email_outreach import TRACKER_FIELDS, normalize_contacts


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
            {"question": "Experience?", "answer": "", "confirmed": False, "prep_note": "[your years]"},
            {"question": "Availability?", "answer": "", "confirmed": True, "prep_note": "[your notice period]"},
        ])
        self.assertEqual(roles["Analyst"]["questions"], [])

    def test_internal_notes_never_enter_copy_fields(self):
        self.write("linkedin_prep", [
            {"role_url": self.linkedin, "question": "Insurance?",
             "suggested_answer": "No insurer is documented in my CV. [Confirm before applying; this is mandatory.]"},
            {"role_url": self.linkedin, "question": "Years?", "suggested_answer": "UAE experience: [confirm years]."},
        ])
        self.write("outreach", [
            {"person": "J. Example", "company": "Acme", "linkedin_url": "https://www.linkedin.com/in/example",
             "related_role": "Analyst", "linkedin_message": "Hello, a real draft.\nInternal note: verify remit.",
             "connection_note": "Hi [name], I work in finance."}
        ])
        roles = self.roles()
        insurance, years = roles["Finance Manager"]["questions"]
        self.assertEqual(insurance["answer"], "No insurer is documented in my CV.")
        self.assertEqual(insurance["prep_note"], "Confirm before applying; this is mandatory.")
        self.assertEqual(years["answer"], "")
        self.assertIn("confirm years", years["prep_note"])
        draft = roles["Analyst"]["outreach_drafts"][0]
        self.assertEqual(draft["linkedin_message"], "Hello, a real draft.")
        self.assertEqual(draft["connection_note"], "")
        self.assertEqual(len(draft["review_fragments"]), 2)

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
        self.assertEqual((linked["linkedin_message"], linked["email_subject"], linked["email_body"]),
                         ("Connection note", "Hello", "Draft email"))
        self.assertEqual((unassigned["name"], unassigned["url"]), ("", ""))
        self.assertNotIn("private", json.dumps(roles))

    def test_former_contact_stays_out_of_active_outreach(self):
        self.write("people", [{"person": "J. Example", "company": "Acme", "title": "Former recruiter", "linkedin_url": "https://linkedin.com/in/example"}])
        self.assertTrue(self.store.read()["contacts"][0]["inactive"])

    def test_roles_list_each_matched_contact_manager_first_even_without_a_draft(self):
        recruiter = {"person": "J. Example", "company": "Acme", "related_role": "Analyst",
                     "linkedin_url": "https://linkedin.com/in/example", "type": "recruiter"}
        manager = {"person": "Manager Example", "company": "Acme", "related_role": "Different label",
                   "role_url": self.external, "linkedin_url": "https://linkedin.com/in/manager",
                   "type(hiring_mgr/cfo_mentor/recruiter)": "hiring_mgr"}
        self.write("outreach", [
            recruiter, {**recruiter, "linkedin_message": "Recruiter draft"},
            {**recruiter, "email_body": "Recruiter email"},
            manager, {**manager, "person": "No profile", "linkedin_url": "https://linkedin.com/company/acme"},
            {**manager, "person": "Not pursuing", "linkedin_url": "https://linkedin.com/in/old", "status": "not_pursuing"},
        ])
        drafts = self.roles()["Analyst"]["outreach_drafts"]
        self.assertEqual([(d["name"], d["contact_type"]) for d in drafts],
                         [("Manager Example", "Hiring manager"), ("J. Example", "Recruiter")])
        self.assertEqual(drafts[1]["linkedin_message"], "Recruiter draft")
        self.assertEqual(drafts[1]["email_body"], "Recruiter email")

    def test_url_validation(self):
        for value in ["javascript:alert(1)", "https://linkedin.com.evil.test/in/example", "https://linkedin.com@evil.test/in/example", "https://www.linkedin.com/search/results/people/"]:
            self.assertEqual(tracker.profile_url(value), "")

    def test_manual_voice_chat_is_optional_safe_and_independent_of_relay(self):
        base = "https://app.devin.ai/sessions/" + "a" * 32
        for value, expected in [("", None), (base + "?query=private", None), (base, base)]:
            with self.subTest(value=value), patch.dict(tracker.os.environ, {
                "WORKSPACE_VOICE_CHAT_URL": value, "WORKSPACE_VOICE_RELAY_CONFIG": ""
            }):
                _, _, body = self.request("/api/tracker")
                workspace = json.loads(body)["workspace"]
                self.assertEqual(workspace.get("voice_chat_url"), expected)
                self.assertFalse(workspace["voice_relay_enabled"])

    def test_sprint_anchor_and_manual_outreach_chat_are_validated(self):
        chat = "https://app.devin.ai/sessions/" + "b" * 32
        for start, url, expected_start, expected_chat in [
            ("", "", None, None),
            ("2026-02-30", chat + "?email=private", None, None),
            ("2026-W49-1", "https://example.com", None, None),
            ("2026-11-30", chat, "2026-11-30", chat),
        ]:
            with self.subTest(start=start, url=url), patch.dict(tracker.os.environ, {
                "WORKSPACE_SPRINT_START": start, "WORKSPACE_OUTREACH_CHAT_URL": url,
                "WORKSPACE_PRIVATE_EMAIL_OUTREACH": "",
            }):
                _, _, body = self.request("/api/tracker")
                workspace = json.loads(body)["workspace"]
                self.assertEqual(workspace.get("sprint_start"), expected_start)
                self.assertEqual(workspace.get("outreach_chat_url"), expected_chat)
                status, _, _ = self.request("/api/email-outreach")
                self.assertEqual(status, "404 Not Found")

    def test_malformed_update_keeps_last_good_snapshot(self):
        initial = self.store.read()
        (self.root / "uae-job-hunt" / "roles-seen.csv").write_text("broken\n")
        self.assertEqual(self.store.read(), {**initial, "stale": True})

    def test_api_only_exposes_projection_and_keeps_source_read_only(self):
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

    def request(self, path, method="GET", data=None, site="same-origin", range_header=None):
        body = json.dumps(data).encode() if data is not None else b""
        environ = {
            "PATH_INFO": path, "REQUEST_METHOD": method, "CONTENT_TYPE": "application/json",
            "HTTP_SEC_FETCH_SITE": site, "CONTENT_LENGTH": str(len(body)), "wsgi.input": BytesIO(body),
        }
        if range_header is not None:
            environ["HTTP_RANGE"] = range_header
        headers = []
        with patch.object(tracker, "store", self.store), patch.object(
            tracker, "progress", tracker.Progress(self.root / "state" / "progress.sqlite3")
        ), patch.object(
            tracker, "email_outreach", tracker.EmailOutreach(self.root / "state" / "email-outreach.sqlite3")
        ):
            response = tracker.application(environ, lambda status, h: headers.extend([status, dict(h)]))
        return headers[0], headers[1], response[0]

    def test_role_can_be_closed_and_reopened_in_progress(self):
        role = self.roles()["Analyst"]
        path = "/api/progress"
        for checked in (True, False):
            event = {"step": "role_closed", "role_id": role["id"], "checked": checked}
            self.assertEqual(self.request(path, "POST", event)[0], "200 OK")
            saved = json.loads(self.request(path)[2])[-1]
            self.assertEqual(saved["role_id"], role["id"])
            self.assertIs(saved["checked"], checked)

    def test_screenshot_storage_requires_private_gate(self):
        api = "/api/screenshot-uploads"
        image = "/screenshot-upload/example"
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_SCREENSHOT_UPLOADS": ""}):
            self.assertEqual(self.request(api)[0], "404 Not Found")
            self.assertEqual(self.request(image)[0], "404 Not Found")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_SCREENSHOT_UPLOADS": "1"}), patch.object(
            tracker, "screenshot_uploads", tracker.ScreenshotUploads(self.root / "uploads.sqlite3")
        ):
            self.assertEqual(self.request(api)[0], "200 OK")
            self.assertEqual(self.request(api, "DELETE", {"id": "unknown"}, site="cross-site")[0], "403 Forbidden")

    def test_email_outreach_is_private_and_can_only_save_a_matched_recipient(self):
        path = "/api/email-outreach"
        contact = self.store.read()["contacts"][0]
        data = {"email": "recruiting@example.test", "linkedin_url": contact["url"], "company": "Acme",
                "role_id": self.roles()["Analyst"]["id"]}
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": ""}):
            self.assertEqual(self.request(path)[0], "404 Not Found")
            self.assertEqual(self.request(path, "POST", data)[0], "404 Not Found")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": "1"}):
            self.assertEqual(self.request(path, "POST", data, site="cross-site")[0], "403 Forbidden")
            for invalid in ({"email": "one@company.test,two@company.test"},
                            {"email": "a@company.test\nb@company.test"},
                            {"role_id": self.roles()["Finance Manager"]["id"]},
                            {"company": "Different company"}, {"status": "sent"}):
                self.assertEqual(self.request(path, "POST", {**data, **invalid})[0], "400 Bad Request", invalid)
            first = self.request(path, "POST", data)
            self.assertEqual(first[0], "200 OK")
            self.assertEqual(first, self.request(path, "POST", {**data, "email": data["email"].upper()}))
            status, headers, body = self.request(path)
            self.assertEqual((status, headers["Cache-Control"]), ("200 OK", "no-store"))
            records = json.loads(body)["requests"]
            self.assertEqual(len(records), 1)
            self.assertEqual(records[0]["role_title"], "Analyst")
            self.assertEqual(records[0]["history"], [])
            self.assertNotIn(data["email"].encode(), self.request("/api/tracker")[2])
            self.assertNotIn(data["email"].encode(), self.request("/api/progress")[2])
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": ""}):
            self.assertNotIn(data["email"].encode(), self.request(path)[2])

    def test_email_draft_handoff_claims_once_and_returns_draft_only_to_private_card(self):
        profile = "https://www.linkedin.com/in/example"
        self.write("outreach", [{
            "person": "J. Example", "company": "Acme", "linkedin_url": profile, "related_role": "Analyst",
            "email": "unverified@example.test", "email_verified": "unverified (source note)",
        }])
        path = "/api/email-outreach"
        data = {"email": "confirmed@example.test", "linkedin_url": profile, "company": "Acme",
                "role_id": self.roles()["Analyst"]["id"]}
        db = tracker.EmailOutreach(self.root / "state" / "email-outreach.sqlite3")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": "1",
                                            "WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG": "fixture"}), patch.object(
                tracker, "wake_private_relay") as notify:
            snapshot = json.loads(self.request(path)[2])
            self.assertEqual(snapshot["unverified_addresses"][0]["email"], "unverified@example.test")
            saved = json.loads(self.request(path, "POST", data)[2])
            self.assertTrue(saved["queued"])
            self.assertEqual(self.request(path, "POST", data)[0], "200 OK")
            notify.assert_called_with("WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG", "email_draft_pending")
            self.assertEqual([item["id"] for item in db.claim_drafts()], [saved["id"]])
            self.assertEqual(db.claim_drafts(), [])
            self.assertEqual(json.loads(self.request(path)[2])["requests"][0]["relay_state"], "claimed")
            db.advance_draft(saved["id"], "handed_off")
            db.advance_draft(saved["id"], "draft_ready", "Draft subject", "Draft body")
            db.advance_draft(saved["id"], "draft_ready", "Draft subject", "Draft body")
            with self.assertRaises(ValueError):
                db.advance_draft(saved["id"], "sent")
            self.assertEqual(self.request(path, "POST", data)[0], "200 OK")
            self.assertEqual(db.claim_drafts(), [])
            request = json.loads(self.request(path)[2])["requests"][0]
            self.assertEqual((request["history"][-1]["kind"], request["history"][-1]["body"]), ("draft_ready", "Draft body"))
            for private in (b"Draft body", b"unverified@example.test", b"confirmed@example.test"):
                self.assertNotIn(private, self.request("/api/tracker")[2])

    def test_design_log_preserves_revisions_and_serves_verified_images_only(self):
        status, _, body = self.request("/api/design-log")
        self.assertEqual(status, "200 OK")
        data = json.loads(body)
        identities = {(entry["id"], entry["revision"]) for entry in data["entries"]}
        self.assertGreaterEqual(len(identities), 16)
        self.assertEqual(len(identities), len(data["entries"]))
        manifest = json.loads((tracker.DESIGN_LOG / "SHA256SUMS.json").read_bytes())
        for path, expected in manifest.items():
            if path.endswith(".png"):
                status, headers, image = self.request("/design-evidence/" + path)
                self.assertEqual((status, headers["Content-Type"], sha256(image).hexdigest()),
                                 ("200 OK", "image/png", expected))
        for path in ("/design-evidence/SHA256SUMS.json", "/design-evidence/../tracker.py", "/design-evidence/change-log.json"):
            self.assertEqual(self.request(path)[0], "404 Not Found")
        fixture = self.root / "design"
        fixture.mkdir()
        (fixture / "change-log.json").write_text("{}")
        (fixture / "SHA256SUMS.json").write_text('{"change-log.json":"invalid"}')
        with patch.object(tracker, "DESIGN_LOG", fixture):
            self.assertEqual(self.request("/api/design-log")[0], "503 Service Unavailable")

    def test_email_outreach_imports_confirmed_history_without_leaking_evidence_refs(self):
        path = self.root / tracker.EMAIL_OUTREACH_FILE
        base = {"request_id": "bisma-lead-42", "at": "2026-11-30T14:00:00+04:00", "email": "hiring@example.test"}
        lead = {**base, "event_id": "a-lead", "event_type": "lead_added", "name": "Sample Recruiter",
                "company": "Sample Company", "role_title": "Senior Accountant", "evidence_ref": "private-source-ref",
                "role_url": "javascript:alert(1)", "linkedin_url": "https://www.linkedin.com/company/example"}
        draft = {**base, "event_id": "b-draft", "event_type": "draft_ready", "subject": "Sample subject",
                 "body": "Private draft", "evidence_ref": "gmail-private-draft-ref"}
        sent = {**base, "event_id": "c-sent", "event_type": "sent", "evidence_ref": "gmail-private-send-ref"}
        reply = {**base, "event_id": "d-reply", "event_type": "reply_received", "evidence_ref": "confirmed",
                 "body": "private reply text"}
        follow_up = {**base, "event_id": "e-follow-up", "event_type": "follow_up_sent", "evidence_ref": "confirmed"}
        ignored = [{**follow_up, "event_id": "bad-email", "email": "different@example.test"},
                   {**follow_up, "event_id": "bad-date", "at": "not a date"},
                   {**follow_up, "event_id": "bad-evidence", "evidence_ref": ""},
                   {**follow_up, "event_id": "unsaved-request", "request_id": "unknown"}]
        with path.open("w", newline="", encoding="utf-8") as stream:
            writer = csv.DictWriter(stream, sorted(tracker.EMAIL_EVENT_FIELDS))
            writer.writeheader()
            writer.writerows([follow_up, lead, draft, sent, sent, reply, *ignored])
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": "1"}):
            _, _, body = self.request("/api/email-outreach")
            lead = json.loads(body)["requests"][0]
            self.assertEqual(lead["source"], "screenshot")
            self.assertFalse(lead["role_url"] or lead["linkedin_url"])
            self.assertEqual([e["kind"] for e in lead["history"]],
                             ["draft_ready", "sent", "reply_received", "follow_up_sent"])
            self.assertEqual(lead["history"][0]["body"], "Private draft")
            self.assertNotIn(b"gmail-private", body)
            self.assertNotIn(b"private-source-ref", body)
            self.assertNotIn(b"private reply text", body)

    def test_existing_email_draft_is_private_and_available_without_an_address_after_marking(self):
        profile = "https://www.linkedin.com/in/example"
        self.write("outreach", [{
            "person": "J. Example", "company": "Acme", "related_role": "Analyst",
            "linkedin_url": profile, "email_subject": "Private sample subject",
            "email_body": "Private sample body.\nInternal note: private sample note.",
        }])
        data = {"linkedin_url": profile, "company": "Acme", "reach_by_email": True}
        path = "/api/email-outreach"
        for gate in ("", "1"):
            with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": gate}):
                self.assertNotIn(b"Private sample", self.request("/api/tracker")[2])
                self.assertNotIn(b"private sample note", self.request("/api/tracker")[2])
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": ""}):
            self.assertEqual(self.request(path, "POST", data)[0], "404 Not Found")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": "1"}):
            self.assertEqual(json.loads(self.request(path)[2])["preferences"], [])
            self.assertEqual(self.request(path, "POST", data, site="cross-site")[0], "403 Forbidden")
            self.assertEqual(self.request(path, "POST", {**data, "reach_by_email": "yes"})[0], "400 Bad Request")
            self.assertEqual(self.request(path, "POST", {**data, "company": "Wrong company"})[0], "400 Bad Request")
            self.assertEqual(self.request(path, "POST", data)[0], "200 OK")
            snapshot = json.loads(self.request(path)[2])
            self.assertEqual(snapshot["requests"], [])
            self.assertEqual(snapshot["preferences"], [{
                "linkedin_url": profile, "company": "Acme", "drafts": [{
                    "role_title": "Analyst", "subject": "Private sample subject", "body": "Private sample body.",
                }],
            }])
            self.assertEqual(self.request(path, "POST", {**data, "reach_by_email": False})[0], "200 OK")
            self.assertEqual(json.loads(self.request(path)[2])["preferences"], [])

    def test_imported_contacts_exclude_unrelated_mail_and_link_only_logged_applications(self):
        source = dict.fromkeys(TRACKER_FIELDS, "")
        source.update(category="planned_outreach (email unverified)", name="Plan Example", company="Acme",
                      role="Recruiter", linkedin_url="https://www.linkedin.com/in/plan",
                      email="guessed@example.test", why_contacting="Role introduction", linked_job="Analyst",
                      draft_state="not drafted", sent="no", sent_date="2026-11-20")
        verified = {**source, "name": "Other Example", "email": "verified@example.test",
                    "linkedin_url": "", "linked_job": "Finance Manager",
                    "category": "recruiter_outreach", "verification_ref": "private-confirmation",
                    "sent": "yes", "replied": "yes", "reply_date": "2026-11-21",
                    "followed_up": "yes (2026-11-22), another drafted"}
        self.write("applications", [{
            "role_url": self.external, "apply_channel": "external", "status": "submitted",
            "submitted_at": "2026-11-30",
        }])
        contacts = normalize_contacts([source, verified, {**source, "category": "not_outreach"}],
                                      list(self.roles().values()), tracker.label_key, tracker.safe_url, tracker.profile_url)
        self.assertEqual(len(contacts), 2)
        self.assertEqual(contacts[0]["role_url"], self.external)
        path = self.root / tracker.EMAIL_CONTACTS_FILE
        with path.open("w", newline="", encoding="utf-8") as stream:
            writer = csv.DictWriter(stream, fieldnames=tracker.EMAIL_CONTACT_FIELDS)
            writer.writeheader()
            writer.writerows(contacts)
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": "1"}):
            _, _, body = self.request("/api/email-outreach")
            actual = {row["name"]: row for row in json.loads(body)["contacts"]}
            self.assertFalse(actual["Plan Example"]["email_verified"])
            self.assertEqual(actual["Plan Example"]["sent_at"], "")
            self.assertTrue(actual["Plan Example"]["application"]["applied"])
            self.assertTrue(actual["Other Example"]["email_verified"])
            self.assertFalse(actual["Other Example"]["application"]["applied"])
            self.assertEqual(actual["Other Example"]["replied_at"], "2026-11-21")
            self.assertEqual(actual["Other Example"]["followed_up_at"], "2026-11-22")
            self.assertNotIn(b"private-confirmation", body)
            self.assertNotIn(source["email"].encode(), self.request("/api/tracker")[2])
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_EMAIL_OUTREACH": ""}):
            self.assertEqual(self.request("/api/email-outreach")[0], "404 Not Found")

    def test_responses_are_gated_read_only_and_keep_email_out_of_tracker_api(self):
        path = self.root / tracker.RESPONSES_FILE
        path.write_text("role_url,response_status,checked_at\n", encoding="utf-8")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_RESPONSES": ""}):
            self.assertEqual(self.request("/api/responses")[0], "404 Not Found")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_RESPONSES": "1"}):
            status, headers, body = self.request("/api/responses")
            self.assertEqual(status, "200 OK")
            self.assertEqual(headers["Cache-Control"], "no-store")
            self.assertEqual(json.loads(body), {"state": "ready", "checked_at": "", "roles": []})
            self.assertEqual(self.request("/api/responses", "POST")[0], "405 Method Not Allowed")
            self.assertNotIn("responses", json.loads(self.request("/api/tracker")[2]))
            path.unlink()
            self.assertEqual(json.loads(self.request("/api/responses")[2]), {"state": "pending"})
            path.write_text("invalid headers\n", encoding="utf-8")
            self.assertEqual(self.request("/api/responses")[0], "503 Service Unavailable")
            self.assertEqual(self.request("/api/tracker")[0], "200 OK")

    def test_responses_match_only_applied_roles_and_keep_latest_verified_email(self):
        self.write("applications", [{
            "role_url": self.external, "apply_channel": "external", "status": "submitted",
        }])
        initial = {"role_url": self.external, "response_status": "application_received", "checked_at": "2026-11-29T17:00:00+04:00",
                   "email_date": "2026-11-28T16:00:00Z", "email_subject": "Application received",
                   "email_excerpt": "Thank you, example@example.test."}
        followup = {**initial, "response_status": "not_this_time", "email_date": "2026-11-30T16:00:00+04:00",
                    "checked_at": "2026-11-30T17:00:00+04:00", "email_subject": "Application decision",
                    "gmail_url": "https://mail.google.com/mail/u/0/#all/abc123"}
        rows = [followup, initial, {**followup, "role_url": self.linkedin, "response_status": "interview_invited",
                                    "gmail_url": "https://other.example/mail"},
                {**initial, "response_status": "no_response", "email_date": "", "checked_at": "2026-12-01T17:00:00+04:00"}]
        roles = list(self.roles().values())
        data = tracker.application_responses(roles, rows, [])
        self.assertEqual(data["checked_at"], "2026-12-01T17:00:00+04:00")
        self.assertEqual([(r["title"], r["status"]) for r in data["roles"]], [("Analyst", "not_this_time")])
        email = data["roles"][0]
        self.assertEqual(email["gmail_url"], followup["gmail_url"])
        self.assertEqual(email["excerpt"], "Thank you, [email redacted].")
        marked = [{"step": "easy_apply", "role_id": "linkedin:123", "checked": True}]
        data = tracker.application_responses(roles, rows, marked)
        linkedin = next(role for role in data["roles"] if role["id"] == "linkedin:123")
        self.assertEqual(linkedin["status"], "interview_invited")
        self.assertEqual(linkedin["gmail_url"], "")
        cleared = tracker.application_responses(roles, rows, marked + [{**marked[0], "checked": False}])
        self.assertEqual(len(cleared["roles"]), 1)

    def test_responses_show_verified_application_action_deadlines_without_guessing(self):
        summary = "Complete the behavioral games assessment."
        outcome = tracker.response_action(
            {"action_required": "true", "email_date": "2026-11-30T11:54:54+04:00"}, "assessment_invited",
            "Please complete the assessment within 3 days of receiving this email.", summary,
        )
        self.assertEqual(outcome, {"next_step": summary, "deadline": "Within 3 days of receiving the email",
                                   "deadline_at": "2026-12-03T07:54:54+00:00"})
        outcome = tracker.response_action(
            {"action_required": "true", "email_date": "2026-11-30T07:54:54Z"}, "assessment_invited",
            "Please complete the assessment within 3 business days of receiving this email.", summary,
        )
        self.assertEqual(outcome, {"next_step": summary, "deadline": "Within 3 business days of receiving the email"})
        outcome = tracker.response_action(
            {"action_required": "Choose an interview slot."}, "interview_invited",
            "We will respond within 2 days.", summary,
        )
        self.assertEqual(outcome, {"next_step": "Choose an interview slot."})
        self.assertEqual(tracker.response_action(
            {"action_required": "false"}, "application_received", "", summary,
        ), {})

    def test_application_response_classification_preserves_only_hiring_tasks(self):
        roles = [{"id": self.external, "status": "submitted", "submitted_at": "2026-11-29",
                  "listing_url": self.external, "employer_url": "", "title": "Analyst", "company": "Acme"}]
        row = {"role_url": self.external, "response_status": "action_needed", "checked_at": "2026-11-30T12:00:00Z",
               "email_date": "2026-11-30T11:00:00Z", "email_subject": "Application update",
               "email_excerpt": "Please reply within 14 days of receiving this email to confirm CV retention.",
               "response_summary": "Acme decided not to move forward but asks whether it may keep the CV.",
               "action_required": "true"}
        for summary in (
            row["response_summary"],
            "Acme decided not to move forward and asks if it can keep the CV.",
        ):
            with self.subTest(summary=summary):
                response, = tracker.application_responses(roles, [{**row, "response_summary": summary}], [])["roles"]
                self.assertEqual(response["status"], "not_this_time")
                self.assertFalse({"next_step", "deadline", "deadline_at"} & response.keys())
        for summary, subject, excerpt in (
            ("Can we keep your CV?", "Follow-up", row["email_excerpt"]),
            ("The team asks for consent to retain the candidate's CV.", "Follow-up", row["email_excerpt"]),
            ("Please reply to Acme.", "CV retention consent", row["email_excerpt"]),
        ):
            with self.subTest(summary=summary, subject=subject):
                consent = {**row, "response_summary": summary, "email_subject": subject, "email_excerpt": excerpt}
                snapshot = tracker.application_responses(roles, [consent], [])
                response, = snapshot["roles"]
                self.assertEqual(response["status"], "cv_retention")
                self.assertFalse({"next_step", "deadline", "deadline_at"} & response.keys())
                self.assertEqual(tracker.response_statuses(snapshot)["roles"][0]["status"], "cv_retention")

        deadline = "Please send the document within 2 days of receiving this email."
        for status, task in (
            ("action_needed", "Please upload the missing document."),
            ("assessment_invited", "Please complete the assessment."),
            ("interview_invited", "Please schedule the interview."),
        ):
            with self.subTest(status=status):
                hiring = {**row, "response_status": status, "response_summary": task,
                          "email_excerpt": deadline + " See our CV retention policy."}
                response, = tracker.application_responses(roles, [hiring], [])["roles"]
                self.assertEqual(response["status"], status)
                self.assertEqual(response["next_step"], task)
                self.assertEqual(response["deadline_at"], "2026-12-02T11:00:00+00:00")

        for summary, excerpt, task in (
            ("Acme won’t move forward with your application until you send the document.", deadline, None),
            ("Acme won't proceed with the application, unless you send the document.", deadline, None),
            ("Acme won't proceed with the application if you do not send the document.", deadline, None),
            ("Acme decided not to proceed pending receipt of your document.", deadline, None),
            ("Acme decided not to proceed.", "We won't proceed until you send the document. " + deadline,
             "won't proceed until you send the document"),
        ):
            for upstream_status in ("action_needed", "not_this_time"):
                with self.subTest(summary=summary, excerpt=excerpt, upstream_status=upstream_status):
                    conditional = {**row, "response_status": upstream_status,
                                   "response_summary": summary, "email_excerpt": excerpt}
                    response, = tracker.application_responses(roles, [conditional], [])["roles"]
                    self.assertEqual(response["status"], "action_needed")
                    self.assertEqual(response["next_step"], task or summary)
                    self.assertEqual(response["deadline_at"], "2026-12-02T11:00:00+00:00")

    def test_hiring_request_in_excerpt_takes_precedence_over_retention_footer(self):
        task = "Please upload the requested documents within 2 days of receiving this email"
        excerpt = task + ". See our CV retention policy."
        status, next_step = tracker.classify_application_response(
            "action_needed", "Please see the instructions below.", excerpt, "Application update",
        )
        self.assertEqual(status, "action_needed")
        self.assertEqual(tracker.response_action(
            {"action_required": "true", "email_date": "2026-11-30T11:00:00Z"}, status, excerpt, next_step,
        ), {"next_step": task, "deadline": "Within 2 days of receiving the email",
            "deadline_at": "2026-12-02T11:00:00+00:00"})

    def test_email_channel_restriction_is_not_a_hiring_decline(self):
        task = "Please upload your documents through the job portal"
        summary = "We will not proceed by email."
        status, next_step = tracker.classify_application_response(
            "action_needed", summary, summary + " " + task + ".", "Application update",
        )
        self.assertEqual((status, next_step), ("action_needed", task))

    def test_interview_progression_is_not_an_application_channel(self):
        for excerpt, expected in (
            ("We will not be proceeding with your application through to the interview stage.", "not_this_time"),
            ("We will not proceed through to the interview stage.", "not_this_time"),
            ("We will not proceed through email. Please upload your documents through the job portal.", "action_needed"),
        ):
            with self.subTest(excerpt=excerpt):
                status, task = tracker.classify_application_response(
                    "action_needed", "Application update.", excerpt, "Application update",
                )
                self.assertEqual(status, expected)
                if expected == "not_this_time":
                    self.assertEqual(tracker.response_action({"action_required": "true"}, status, excerpt, task), {})

    def test_separate_cv_consent_condition_does_not_reopen_a_decline(self):
        summary = "We will not proceed with your application, and if you agree, we can keep your CV on file."
        excerpt = summary + " Please reply within 14 days of receiving this email."
        status, next_step = tracker.classify_application_response("action_needed", summary, excerpt, "Application update")
        self.assertEqual(status, "not_this_time")
        self.assertEqual(tracker.response_action({"action_required": "true"}, status, excerpt, next_step), {})

    def test_employer_promised_timing_is_not_the_applicants_deadline(self):
        row = {"action_required": "Upload the document.", "email_date": "2026-11-30T11:00:00Z"}
        promise = "We'll send instructions within 3 days of this email."
        task = "Upload the document within 2 days of receiving this email."
        self.assertEqual(tracker.response_action(row, "action_needed", promise, ""), {
            "next_step": "Upload the document.",
        })
        self.assertEqual(tracker.response_action(
            row, "action_needed", "Please upload the document and " + promise, "",
        ), {"next_step": "Upload the document."})
        self.assertEqual(tracker.response_action(row, "action_needed", promise + " " + task, ""), {
            "next_step": "Upload the document.",
            "deadline": "Within 2 days of receiving the email",
            "deadline_at": "2026-12-02T11:00:00+00:00",
        })

    def test_response_statuses_never_serve_email_evidence_with_gate_off(self):
        self.write("applications", [{"role_url": self.external, "apply_channel": "external", "status": "submitted"}])
        row = {
            "role_url": self.external, "response_status": "assessment_invited",
            "checked_at": "2026-11-30T12:00:00Z", "email_date": "2026-11-30T07:54:54Z",
            "email_subject": "Private subject", "email_from": "Private sender",
            "email_excerpt": "Private excerpt. Please complete the assessment within 3 days of receiving this email.",
            "gmail_url": "https://mail.google.com/mail/u/0/#all/opaqueMessageId",
            "action_required": "Private next step", "response_summary": "Private summary",
        }
        with (self.root / tracker.RESPONSES_FILE).open("w", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=list(row))
            writer.writeheader()
            writer.writerow(row)
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_RESPONSES": ""}):
            self.assertEqual(self.request("/api/responses")[0], "404 Not Found")
            self.assertEqual(self.request("/api/response-statuses", "POST")[0], "405 Method Not Allowed")
            status, headers, body = self.request("/api/response-statuses")
            self.assertEqual(status, "200 OK")
            self.assertEqual(headers["Cache-Control"], "no-store")
            self.assertNotIn(b"Private", body)
            self.assertNotIn(b"opaqueMessageId", body)
            snapshot = json.loads(body)
            self.assertTrue(snapshot["email_evidence_hidden"])
            self.assertEqual(set(snapshot["roles"][0]), {"id", "title", "company", "status", "at", "deadline", "deadline_at"})
            self.assertEqual(snapshot["roles"][0]["deadline_at"], "2026-12-03T07:54:54+00:00")
        with patch.dict(tracker.os.environ, {"WORKSPACE_PRIVATE_RESPONSES": "1"}):
            self.assertIn(b"opaqueMessageId", self.request("/api/responses")[2])
            self.assertNotIn(b"opaqueMessageId", self.request("/api/response-statuses")[2])

    def test_audit_joins_exact_role_and_sorts_across_time_zones(self):
        self.write("audit", [
            {"role_url": self.linkedin, "company": "Acme", "step": "application submitted",
             "at": "2026-11-30T08:50:00+04:00", "site_said": "We received your application."},
            {"role_url": self.linkedin, "company": "Acme", "step": "verify email",
             "at": "2026-11-30T04:51:00Z", "site_said": "Email: private@example.com. OTP: 123456."},
            {"role_url": "", "company": "Acme", "step": "portal account",
             "at": "2026-11-30T04:20:00Z", "site_said": "Welcome to the portal."},
        ])
        payload = self.store.read()
        roles = {r["title"]: r for r in payload["roles"]}
        self.assertEqual([a["step"] for a in roles["Finance Manager"]["audit"]], [
            "portal account", "application submitted", "verify email",
        ])
        self.assertEqual([a["step"] for a in roles["Analyst"]["audit"]], ["portal account"])
        self.assertEqual(roles["Finance Manager"]["audit"][1]["text"], "We received your application.")
        self.assertEqual(payload["audit_log"][0]["step"], "verify email")
        self.assertNotIn("123456", json.dumps(payload))
        self.assertNotIn("private@example.com", json.dumps(payload))
        self.assertFalse(roles["Finance Manager"]["status"])

    def test_proof_is_role_scoped_and_only_manifest_images_can_be_served(self):
        path = self.root / "uae-job-hunt" / "confirmations"
        path.mkdir()
        png = b"\x89PNG\r\n\x1a\n" + b"example"
        for filename in ("receipt.png", "unlisted.png"):
            (path / filename).write_bytes(png)
        (path / "wrong.png").write_text("not an image")
        attachment = "https://app.devin.ai/attachments/00000000-0000-0000-0000-000000000000/attached.png"
        self.write("proof", [
            {"role_url": self.external, "screenshot_path": "confirmations/receipt.png"},
            {"role_url": self.external, "screenshot_path": "wrong.png"},
            {"role_url": self.linkedin, "screenshot_url": attachment},
            {"role_url": self.linkedin, "screenshot_url": "https://app.devin.ai.example.com/receipt.png"},
            {"role_url": self.linkedin, "screenshot_path": "../receipt.png"},
        ])
        roles = self.roles()
        self.assertEqual(roles["Finance Manager"]["proof"], [attachment])
        self.assertEqual(roles["Analyst"]["proof"], ["/confirmation/receipt.png", "/confirmation/wrong.png"])
        status, headers, body = self.request("/confirmation/receipt.png")
        self.assertEqual((status, headers["Content-Type"], body), ("200 OK", "image/png", png))
        for filename in ("unlisted.png", "wrong.png", "../receipt.png"):
            self.assertEqual(self.request("/confirmation/" + filename)[0], "404 Not Found")

    def test_credential_captures_are_not_projected_or_served(self):
        directory = self.root / "uae-job-hunt" / "confirmations"
        directory.mkdir()
        filename = "choithrams-profile-1-password.png"
        (directory / filename).write_bytes(b"\x89PNG\r\n\x1a\n" + b"example")
        self.write("proof", [
            {"role_url": self.external, "screenshot_path": "confirmations/" + filename},
            {"role_url": self.external, "screenshot_url":
                "https://app.devin.ai/attachments/00000000-0000-0000-0000-000000000000/portal-%70assword.png"},
        ])
        self.write("audit", [
            {"role_url": self.external, "company": "Acme", "step": "account_setup", "at": "2026-11-30",
             "site_said": "Account setup was attempted.", "screenshot_path": filename},
        ])
        role = self.roles()["Analyst"]
        self.assertEqual(role["proof"], [])
        self.assertEqual(role["audit"][0]["proof"], "")
        self.assertEqual(self.request("/confirmation/" + filename)[0], "404 Not Found")

    def test_app_progress_persists_checkoffs_and_corrections_without_touching_source(self):
        self.write("applications", [{
            "role_url": self.linkedin, "apply_channel": "linkedin_easy_apply", "status": "listed_for_fahad",
        }])
        api = "/api/progress"
        step = {"step": "easy_apply", "role_id": "linkedin:123", "checked": True}
        self.assertEqual(self.request(api, "POST", step, site="cross-site")[0], "403 Forbidden")
        self.assertEqual(self.request(api, "POST", {**step, "role_id": self.external})[0], "400 Bad Request")
        self.assertEqual(self.request(api, "POST", step)[0], "200 OK")
        profile = "https://www.linkedin.com/in/example"
        for name in ("request_sent", "accepted"):
            self.assertEqual(self.request(api, "POST", {"step": name, "profile": profile, "checked": True})[0], "200 OK")
        message = {"step": "message_sent", "role_id": self.external, "profile": profile, "checked": True}
        self.assertEqual(self.request(api, "POST", {**message, "role_id": "linkedin:123"})[0], "400 Bad Request")
        self.assertEqual(self.request(api, "POST", message)[0], "200 OK")
        self.assertEqual(self.request(api, "POST", {**step, "checked": False})[0], "200 OK")
        events = json.loads(self.request(api)[2])
        self.assertEqual([event["step"] for event in events], [
            "easy_apply", "request_sent", "accepted", "message_sent", "easy_apply",
        ])
        self.assertTrue(all(event["at"].endswith("+00:00") for event in events))
        self.assertFalse(events[-1]["checked"])
        self.assertEqual(self.roles()["Finance Manager"]["status"], "listed_for_fahad")

    def test_referral_logs_optional_referrer_without_applying(self):
        step = {"step": "referral_received", "role_id": self.external, "checked": True, "referrer": "J. Example"}
        status, _, body = self.request("/api/progress", "POST", step)
        self.assertEqual(status, "200 OK")
        self.assertEqual(json.loads(body)[-1]["referrer"], "J. Example")
        self.assertEqual(self.roles()["Analyst"]["status"], "")
        self.assertEqual(self.request("/api/progress", "POST", {**step, "role_id": "unknown"})[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**step, "referrer": []})[0], "400 Bad Request")
        status, _, body = self.request("/api/progress", "POST", {**step, "checked": False})
        self.assertEqual(status, "200 OK")
        self.assertNotIn("referrer", json.loads(body)[-1])

    def test_application_interview_round_is_validated_and_persists(self):
        note = {"step": "application_note", "role_id": self.external, "stage": "interview",
                "note": "Met the finance lead.", "next_step": "Send follow-up", "next_date": "2026-12-20"}
        self.assertEqual(self.request("/api/progress", "POST", note)[0], "200 OK")
        for invalid in (True, "2", 0, 100):
            self.assertEqual(self.request("/api/progress", "POST", {**note, "interview_round": invalid})[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**note, "stage": "offer", "interview_round": 2})[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**note, "interview_round": 2})[0], "200 OK")
        first, second = json.loads(self.request("/api/progress")[2])
        self.assertNotIn("interview_round", first)
        self.assertEqual((second["interview_round"], second["next_step"], second["next_date"]), (2, "Send follow-up", "2026-12-20"))

    def test_workspace_only_projects_approved_content_and_safe_attachments(self):
        self.write("community", [
            {"title": "Approved event", "stage": "upcoming", "city": "Dubai", "review_status": "approved"},
            {"title": "Pending event", "stage": "idea", "city": "Dubai", "review_status": "draft"},
        ])
        asset = "https://app.devin.ai/attachments/00000000-0000-0000-0000-000000000000/preview.png"
        source = self.write("voice", [
            {"title": "Reviewed image", "format": "image", "review_status": "approved", "media_url": asset},
            {"title": "Reviewed caption", "format": "reel", "review_status": "approved", "media_url": asset + "?secret=example"},
            {"title": "Unreviewed post", "format": "post", "review_status": "draft"},
        ])
        self.assertEqual(self.store.read()["workspace"]["voice"], [])
        self.store = tracker.Store(self.root, source)
        data = self.store.read()["workspace"]
        self.assertEqual([e["title"] for e in data["community"]], ["Approved event"])
        self.assertEqual([e["title"] for e in data["voice"]], ["Reviewed image", "Reviewed caption"])
        self.assertEqual(data["voice"][0]["media_url"], asset)
        self.assertNotIn("media_url", data["voice"][1])
        self.assertEqual(self.request("/workspace/community.csv")[0], "404 Not Found")

    def test_private_voice_slots_caveats_and_media_ranges_are_explicit(self):
        source = self.write("voice", [
            {"title": "Review this", "format": "reel", "review_status": "approved",
             "media_file": "correct.mp4", "media_url": "https://example.com/wrong.mp4",
             "poster_file": "cover.jpg", "caveat": "Past result"},
            {"title": "Scheduled placeholder", "format": "slot", "review_status": "approved",
             "media_file": "not-approved.png", "poster_file": "not-approved.png", "caption": "Planning notes, not a caption"},
            {"title": "Do not show", "format": "image", "review_status": "draft", "media_file": "not-approved.png"},
        ])
        directory = source.parent / "media"
        directory.mkdir()
        clip = b"\x00\x00\x00\x10ftyp12345678"
        (directory / "correct.mp4").write_bytes(clip)
        (directory / "cover.jpg").write_bytes(b"\xff\xd8\xff")
        (directory / "not-approved.png").write_bytes(b"\x89PNG\r\n\x1a\n")
        path = "/voice-media/correct.mp4"
        self.assertEqual(self.request(path)[0], "404 Not Found")
        self.store = tracker.Store(self.root, source)
        proposals = json.loads(self.request("/api/tracker")[2])["workspace"]["voice"]
        self.assertEqual([p["format"] for p in proposals], ["reel", "slot"])
        self.assertEqual(proposals[0]["media_url"], path)
        self.assertEqual(proposals[0]["poster_url"], "/voice-media/cover.jpg")
        self.assertEqual(self.request(proposals[0]["poster_url"])[0], "200 OK")
        self.assertEqual(proposals[0]["caveat"], "Past result")
        self.assertNotIn("media_url", proposals[1])
        self.assertNotIn("poster_url", proposals[1])
        self.assertEqual(self.request("/voice-media/not-approved.png")[0], "404 Not Found")
        self.assertEqual(self.request("/voice-media/../correct.mp4")[0], "404 Not Found")
        self.assertEqual(self.request("/workspace/linkedin-voice.csv")[0], "404 Not Found")
        status, headers, body = self.request(path, range_header="bytes=4-7")
        self.assertEqual((status, body), ("206 Partial Content", b"ftyp"))
        self.assertEqual(headers["Content-Range"], f"bytes 4-7/{len(clip)}")
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(self.request(path, range_header="bytes=-4")[2], b"5678")
        self.assertEqual(self.request(path, range_header="bytes=100-")[0], "416 Range Not Satisfiable")
        self.assertEqual(self.request(path, "HEAD")[2], b"")

    def test_voice_review_requires_current_draft_and_saves_feedback_without_posting(self):
        original = {"title": "Ready for Fahad", "format": "post", "review_status": "approved", "caption": "First draft"}
        source = self.write("voice", [original])
        self.store = tracker.Store(self.root, source)
        draft_id = self.store.read()["workspace"]["voice"][0]["id"]
        review = {"step": "voice_review", "draft_id": draft_id}
        request = {**review, "decision": "changes_requested"}
        self.assertEqual(self.request("/api/progress", "POST", request)[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**request, "note": " "})[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**request, "note": "a" * 601})[0], "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**request, "change": ["unknown"]})[0], "400 Bad Request")
        with patch.object(tracker, "wake_voice_relay") as relay:
            status, _, body = self.request("/api/progress", "POST", {
                **request, "note": "Use navy", "title": "Fake title", "change": ["Hook", "Words"], "how": ["Shorter"],
            })
            self.assertEqual(status, "200 OK")
            saved = json.loads(body)[-1]
            self.assertEqual((saved["title"], saved["note"]), ("Ready for Fahad", "Use navy"))
            self.assertEqual((saved["change"], saved["how"]), (["Words", "Hook"], ["Shorter"]))
            status, _, body = self.request("/api/progress", "POST", {**request, "how": ["Warmer"]})
            self.assertEqual((status, json.loads(body)[-1]["note"]), ("200 OK", ""))
            status, _, body = self.request("/api/progress", "POST", {**review, "decision": "approved"})
            self.assertEqual(status, "200 OK")
            self.assertEqual([e["decision"] for e in json.loads(body)], ["changes_requested", "changes_requested", "approved"])
            self.assertEqual(self.request("/api/progress", "POST", {**review, "decision": "skipped"})[0], "200 OK")
            self.assertEqual(self.request("/api/progress", "POST", {**review, "decision": "reopened"})[0], "200 OK")
            self.assertEqual(relay.call_count, 2)
        self.write("voice", [{**original, "caption": "Revised draft"}])
        self.assertEqual(self.request("/api/progress", "POST", {**review, "decision": "approved"})[0], "400 Bad Request")

    def test_progress_accepts_large_voice_note_only_for_voice_feedback(self):
        source = self.write("voice", [{"title": "Draft", "format": "post", "review_status": "approved", "caption": "First draft"}])
        self.store = tracker.Store(self.root, source)
        draft_id = self.store.read()["workspace"]["voice"][0]["id"]
        stream = BytesIO()
        with wave.open(stream, "wb") as wav:
            wav.setparams((1, 1, 8000, 0, "NONE", "not compressed"))
            wav.writeframes(b"\x80" * (900_000 - 44))
        self.assertEqual(len(stream.getvalue()), 900_000)
        self.assertIn("media-src 'self' data:;", self.request("/")[1]["Content-Security-Policy"])
        voice_note = {"mime": "audio/wav", "name": "feedback.wav",
                      "data": b64encode(stream.getvalue()).decode("ascii")}
        review = {"step": "voice_review", "draft_id": draft_id, "decision": "changes_requested"}
        with patch.object(tracker, "wake_voice_relay"):
            self.assertEqual(self.request("/api/progress", "POST", {**review, "voice_note": voice_note})[0], "200 OK")
        self.assertEqual(json.loads(self.request("/api/progress")[2])[-1]["voice_note"], voice_note)
        for oversized in (
            {**review, "voice_note": voice_note, "padding": " " * 20_000},
            {**review, "note": "Feedback", "padding": " " * 4096},
            {**review, "decision": "approved", "voice_note": voice_note},
            {"step": "role_closed", "role_id": self.roles()["Analyst"]["id"], "checked": True, "padding": " " * 4096},
        ):
            self.assertEqual(self.request("/api/progress", "POST", oversized)[0], "400 Bad Request")
        self.assertEqual(len(json.loads(self.request("/api/progress")[2])), 1)

    def test_voice_approval_requires_copy_and_rejects_planning_slots(self):
        rows = [
            {"title": title, "format": kind, "review_status": "approved", "caption": caption}
            for title, kind, caption in (
                ("Planning slot", "slot", "Planning notes, not a caption"),
                ("Empty text post", "post", ""),
                ("Blank image caption", "image", " \n "),
                ("Empty reel caption", "reel", ""),
                ("Ready post", "post", "A complete draft."),
            )
        ]
        self.store = tracker.Store(self.root, self.write("voice", rows))
        status, _, body = self.request("/api/tracker")
        self.assertEqual(status, "200 OK")
        proposals = json.loads(body)["workspace"]["voice"]
        self.assertEqual([p["approval_ready"] for p in proposals], [False, False, False, False, True])
        for proposal in proposals[:-1]:
            review = {"step": "voice_review", "draft_id": proposal["id"], "decision": "approved"}
            self.assertEqual(self.request("/api/progress", "POST", review)[0], "400 Bad Request")
        self.assertEqual(json.loads(self.request("/api/progress")[2]), [])
        feedback = {"step": "voice_review", "draft_id": proposals[1]["id"],
                    "decision": "changes_requested", "note": "Please add a caption."}
        with patch.object(tracker, "wake_voice_relay"):
            self.assertEqual(self.request("/api/progress", "POST", feedback)[0], "200 OK")
        review = {"step": "voice_review", "draft_id": proposals[-1]["id"], "decision": "approved"}
        self.assertEqual(self.request("/api/progress", "POST", review)[0], "200 OK")

    def test_voice_gallery_keeps_order_and_only_serves_reviewed_images(self):
        row = {"title": "Reviewed slides", "format": "image", "review_status": "approved",
               "media_files": "one.png | two.png", "media_alts": "Opening | Next step"}
        source = self.write("voice", [
            row, {**row, "title": "Unreviewed", "review_status": "draft", "media_files": "hidden.png | hidden2.png"},
            {**row, "title": "Invalid paths", "media_files": "hidden.png | ../hidden2.png"},
        ])
        directory = source.parent / "media"
        directory.mkdir()
        for name in ("one.png", "two.png", "hidden.png", "hidden2.png"):
            (directory / name).write_bytes(b"\x89PNG\r\n\x1a\n")
        self.store = tracker.Store(self.root, source)
        approved, invalid = self.store.read()["workspace"]["voice"]
        self.assertEqual(approved["images"], [
            {"url": "/voice-media/one.png", "alt": "Opening"},
            {"url": "/voice-media/two.png", "alt": "Next step"},
        ])
        self.assertNotIn("images", invalid)
        self.assertEqual(self.request("/voice-media/two.png")[0], "200 OK")
        self.assertEqual(self.request("/voice-media/hidden.png")[0], "404 Not Found")
        self.write("voice", [
            {**row, "superseded": "yes"},
            {**row, "revision": "2", "caption": "New caption", "media_files": "one.png | three.png"},
            {**row, "title": "Orphan", "superseded": "yes", "media_files": "hidden.png | hidden2.png"},
        ])
        [revision] = self.store.read()["workspace"]["voice"]
        self.assertNotEqual(approved["id"], revision["id"])
        self.assertEqual(revision["previous_versions"], [approved])
        self.assertEqual(self.request("/voice-media/two.png")[0], "200 OK")
        self.assertEqual(self.request("/voice-media/hidden.png")[0], "404 Not Found")

    def test_voice_relay_queue_keeps_requests_across_revisions_and_acknowledges_once(self):
        progress = tracker.Progress(self.root / "relay.sqlite3")
        old_review = {"step": "voice_review", "decision": "changes_requested", "draft_id": "old", "note": "Old note"}
        first = {**old_review, "title": "Draft title", "request_id": "first"}
        second = {**first, "request_id": "second", "note": "New note"}
        for event in (old_review, first, {**old_review, "draft_id": "new", "decision": "approved"}, second):
            progress.record(event)
        self.assertEqual(progress.voice_queue(), [first, second])
        self.assertFalse(progress.voice_queue("absent"))
        self.assertTrue(progress.voice_queue("first"))
        self.assertFalse(progress.voice_queue("first"))
        self.assertEqual(progress.voice_queue(), [second])

    def test_relay_webhook_only_transmits_a_wake_signal(self):
        path = self.root / "voice-relay.json"
        path.write_text(json.dumps({"url": "https://api.devin.ai/example", "secret": "test-placeholder"}))
        path.chmod(0o600)
        with patch.dict(tracker.os.environ, {"WORKSPACE_VOICE_RELAY_CONFIG": str(path)}):
            with patch.object(tracker, "build_opener") as build:
                tracker.wake_voice_relay()
                request = build.return_value.open.call_args.args[0]
                self.assertEqual(request.get_method(), "POST")
                self.assertEqual(json.loads(request.data), {"event": "voice_request_pending"})
                self.assertEqual(request.get_header("X-webhook-secret"), "test-placeholder")
                self.assertIsNone(tracker.NoWebhookRedirect().redirect_request(request, None, 307, "", {}, "https://example.test/"))
                path.chmod(0o644)
                with self.assertLogs(tracker.__name__, level="WARNING"):
                    tracker.wake_voice_relay()
                build.assert_called_once()

    def test_private_community_is_explicitly_enabled_and_choices_are_independent(self):
        api = "/api/community-planning"
        path = self.root / "seed.json"
        path.write_text(json.dumps({
            "meta": {"series_label": "Fixture", "artifact_source": "source-hidden"},
            "calendar_anchors_2027": [], "recommended_lineup": [
                {"night": 1, "recommended_idea_id": 1, "luma_copy": {"title": "Draft", "description": "Review first"}},
                {"night": 3, "recommended_idea_id": 2}
            ],
            "ideas": [{"id": 1, "verdict": "Keep"}, {"id": 2, "verdict": "Keep"}],
            "venues": {
                "evening_nights_1_and_3": [{"id": "evening"}], "ramadan_suhoor_night_2": [{"id": "suhoor"}],
            },
            "sponsors": [{"name": "Sponsor", "outreach_draft": "Private draft", "best_nights": [3]}], "cohost_options": [],
            "budget_models": {"lean_self_funded": {"total_aed": 7770}},
            "dubai_quadrant_points": [{"name": "Fixture", "hands_on": 80, "openness": 75}],
            "other_city_benchmarks": [], "dubai_mapped_events": [],
        }), encoding="utf-8")
        with patch.object(tracker, "community", tracker.Community(None, self.root / "community.sqlite")):
            self.assertEqual(self.request(api)[0], "404 Not Found")
            self.assertEqual(self.request(api, "POST", {})[0], "404 Not Found")
        with patch.object(tracker, "community", tracker.Community(path, self.root / "community.sqlite")):
            status, headers, body = self.request(api)
            self.assertEqual(status, "200 OK")
            self.assertEqual(headers["Cache-Control"], "no-store")
            self.assertNotIn(b"source-hidden", body)
            snapshot = json.loads(body)
            self.assertEqual(snapshot["choices"]["lineup"], {})
            self.assertEqual(snapshot["plan"]["budget_models"]["lean_self_funded"]["total_aed"], 7770)
            self.assertEqual(snapshot["plan"]["dubai_quadrant_points"][0]["hands_on"], 80)
            self.assertEqual(snapshot["plan"]["recommended_lineup"][0]["luma_copy"]["title"], "Draft")
            self.assertEqual(snapshot["plan"]["sponsors"][0]["outreach_draft"], "Private draft")
            reply = {"step": "target", "target": "Sponsor", "value": "replied"}
            self.assertEqual(self.request(api, "POST", {**reply, "target": "Unknown"})[0], "400 Bad Request")
            self.assertEqual(self.request(api, "POST", {**reply, "value": "committed"})[0], "400 Bad Request")
            self.assertEqual(json.loads(self.request(api, "POST", reply)[2])["choices"]["targets"], {"Sponsor": "replied"})
            pick = {"step": "lineup", "night": 3, "value": 1}
            vote = {"step": "vote", "idea": 1, "value": "keep"}
            self.assertEqual(self.request(api, "POST", pick)[0], "400 Bad Request")
            self.assertEqual(self.request(api, "POST", vote, site="cross-site")[0], "403 Forbidden")
            self.assertEqual(self.request(api, "POST", vote)[0], "200 OK")
            self.assertEqual(self.request(api, "POST", pick)[0], "200 OK")
            slot = {"step": "handoff", "night": 3, "slot": 1, "value": True}
            self.assertEqual(self.request(api, "POST", slot)[0], "200 OK")
            self.assertEqual(json.loads(self.request(api)[2])["choices"]["handoffs"], {"3:1:1": True})
            self.assertEqual(self.request(api, "POST", {**pick, "night": 1})[0], "200 OK")
            self.assertEqual(json.loads(self.request(api)[2])["choices"]["lineup"], {"1": 1})
            self.assertEqual(self.request(api, "POST", {**vote, "value": "skip"})[0], "200 OK")
            self.assertEqual(json.loads(self.request(api)[2])["choices"]["lineup"], {})
            venue = {"step": "venue", "night": 3, "value": "suhoor"}
            self.assertEqual(self.request(api, "POST", venue)[0], "400 Bad Request")
            self.assertEqual(self.request(api, "POST", {**venue, "value": "evening"})[0], "200 OK")
            self.assertEqual(self.request("/seed.json")[0], "404 Not Found")
            self.assertEqual(json.loads(self.request("/api/progress")[2]), [])

    def test_outreach_saves_one_explicit_status_per_profile_without_erasing_history(self):
        profile = "https://www.linkedin.com/in/example"
        for status in ("sent", "no_reply", "replied", "not_started"):
            response, _, _ = self.request("/api/progress", "POST", {
                "step": "outreach_status", "profile": profile, "status": status,
            })
            self.assertEqual(response, "200 OK")
        _, _, body = self.request("/api/progress")
        events = json.loads(body)
        self.assertEqual([event["status"] for event in events], ["sent", "no_reply", "replied", "not_started"])
        for profile, value in ((profile, "accepted"), ("https://www.linkedin.com/in/unknown", "sent"), (profile, [])):
            response, _, _ = self.request("/api/progress", "POST", {
                "step": "outreach_status", "profile": profile, "status": value,
            })
            self.assertEqual(response, "400 Bad Request")

    def test_workspace_write_accepts_same_site_preview_requests(self):
        request = {"step": "outreach_status", "profile": "https://www.linkedin.com/in/example", "status": "sent"}
        self.assertEqual(self.request("/api/progress", "POST", request, site="same-site")[0], "200 OK")
        self.assertEqual(self.request("/api/progress", "POST", request, site="cross-site")[0], "403 Forbidden")

    def test_retried_progress_event_with_client_id_is_saved_once(self):
        request = {"step": "outreach_status", "profile": "https://www.linkedin.com/in/example", "status": "sent",
                   "client_id": "retry-test-1234"}
        self.assertEqual(self.request("/api/progress", "POST", request)[0], "200 OK")
        self.assertEqual(self.request("/api/progress", "POST", request)[0], "200 OK")
        events = json.loads(self.request("/api/progress")[2])
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["client_id"], "retry-test-1234")

    def test_connection_request_log_is_a_sent_status_with_a_specific_history_entry(self):
        request = {"step": "outreach_status", "profile": "https://www.linkedin.com/in/example", "status": "sent"}
        self.assertEqual(self.request("/api/progress", "POST", {**request, "status": "no_reply", "method": "connection_request"})[0],
                         "400 Bad Request")
        self.assertEqual(self.request("/api/progress", "POST", {**request, "method": "email"})[0], "400 Bad Request")
        code, _, body = self.request("/api/progress", "POST", {**request, "method": "connection_request"})
        self.assertEqual(code, "200 OK")
        self.assertEqual({key: json.loads(body)[-1][key] for key in ("status", "method")},
                         {"status": "sent", "method": "connection_request"})

    def test_hard_eligibility_blocks_actions_but_preserves_role_and_reason(self):
        self.write("eligibility", [{"role_url": self.linkedin, "reason": "UAE nationals only"}])
        self.write("applications", [{
            "role_url": self.linkedin, "apply_channel": "linkedin_easy_apply", "status": "listed_for_fahad",
        }])
        self.assertEqual(self.roles()["Finance Manager"]["ineligible_reason"], "UAE nationals only")
        self.assertEqual(self.roles()["Finance Manager"]["action_label"], "View listing")
        status, _, _ = self.request("/api/progress", "POST", {
            "step": "easy_apply", "role_id": "linkedin:123", "checked": True,
        })
        self.assertEqual(status, "400 Bad Request")

    def test_only_explicit_unresolved_handoffs_require_owner_action(self):
        blocked = {"role_url": self.external, "apply_channel": "external", "status": "blocked"}
        self.write("applications", [blocked])
        self.assertIsNone(self.roles()["Analyst"]["owner_action"])
        self.write("handoffs", [{
            "role_url": self.external, "reason": "Address line required",
            "next_step": "Reply to Job Hunter privately",
        }])
        self.assertEqual(self.roles()["Analyst"]["owner_action"], {
            "reason": "Address line required", "next_step": "Reply to Job Hunter privately",
        })
        self.write("applications", [{**blocked, "status": "submitted"}])
        self.assertIsNone(self.roles()["Analyst"]["owner_action"])
        self.write("applications", [blocked])
        self.write("eligibility", [{"role_url": self.external, "reason": "Not eligible"}])
        self.assertIsNone(self.roles()["Analyst"]["owner_action"])

    def test_handoff_includes_only_shareable_work_and_public_same_site_form(self):
        self.write("applications", [{"role_url": self.external, "apply_channel": "external", "status": "pending"}])
        handoff = {"role_url": self.external, "reason": "No confirmation",
                   "next_step": "Check your inbox before retrying", "completed_work": "Sent for applicant@example.test"}
        form = self.external + "/apply/"
        self.write("handoffs", [{**handoff, "form_url": form}])
        self.assertEqual(self.roles()["Analyst"]["owner_action"], {
            "reason": "No confirmation", "next_step": "Check your inbox before retrying",
            "completed_work": "Sent for [email redacted]", "form_url": form,
        })
        for unsafe in (form + "?token=secret", "https://elsewhere.test/apply/", "javascript:alert(1)"):
            with self.subTest(unsafe=unsafe):
                self.write("handoffs", [{**handoff, "form_url": unsafe}])
                self.assertNotIn("form_url", self.roles()["Analyst"]["owner_action"])

    def test_bot_follow_up_never_requests_owner_action_and_clears_on_submission(self):
        pending = {"role_url": self.external, "apply_channel": "external", "status": "pending"}
        self.write("applications", [pending])
        self.write("handoffs", [{
            "role_url": self.external, "reason": "Unconfirmed", "next_step": "Job Hunter will check for a receipt",
            "completed_work": "Application prepared", "form_url": self.external + "/apply/", "next_actor": "job_hunter",
        }])
        self.assertIsNone(self.roles()["Analyst"]["owner_action"])
        self.assertEqual(self.roles()["Analyst"]["bot_follow_up"], {
            "reason": "Unconfirmed", "next_step": "Job Hunter will check for a receipt",
            "completed_work": "Application prepared",
        })
        self.write("applications", [{**pending, "status": "submitted"}])
        self.assertIsNone(self.roles()["Analyst"]["bot_follow_up"])

    def test_actual_answers_require_review_and_omit_private_questions(self):
        event = {"role_url": self.external, "company": "Acme", "step": "submission",
                 "at": "2026-11-30T07:00:00Z", "site_said": "Application received"}
        self.write("audit", [
            {**event, "question": "What is your degree?", "answer_given": "Bachelor of Commerce",
             "answer_visibility": "reviewed_shareable"},
            {**event, "question": "What is your home address?", "answer_given": "A private address",
             "answer_visibility": "reviewed_shareable"},
            {**event, "question": "What languages are you fluent in?", "answer_given": "draft only"},
        ])
        events = self.roles()["Analyst"]["audit"]
        self.assertEqual([e["form_answer"] for e in events if e["form_answer"]],
                         [{"question": "What is your degree?", "answer": "Bachelor of Commerce"}])
        self.assertNotIn("A private address", json.dumps(events))
        self.assertNotIn("draft only", json.dumps(events))

    def test_recovered_answers_are_role_scoped_and_do_not_invent_missing_values(self):
        self.write("applications", [{"role_url": self.external, "apply_channel": "external", "status": "submitted"}])
        self.assertEqual(self.roles()["Analyst"]["submitted_answers"], [])
        self.write("submitted_answers", [
            {"role_url": self.external, "question": "Degree?", "answer_entered": "Bachelor of Commerce",
             "recovered_from": "saved form"},
            {"role_url": self.external, "question": "Degree?", "answer_entered": "not recoverable",
             "recovered_from": ""},
            {"role_url": self.external, "question": "Languages?", "answer_entered": "not recoverable",
             "recovered_from": ""},
            {"role_url": self.external, "question": "Home address?", "answer_entered": "Private",
             "recovered_from": "saved form"},
            {"role_url": self.external, "question": "Start date?", "answer_entered": "Unverified guess",
             "recovered_from": ""},
            {"role_url": self.linkedin, "question": "Degree?", "answer_entered": "Draft",
             "recovered_from": "saved form"},
        ])
        self.assertEqual(self.roles()["Analyst"]["submitted_answers"], [
            {"question": "Degree?", "answer": "Bachelor of Commerce"}, {"question": "Languages?", "answer": ""},
            {"question": "Start date?", "answer": ""},
        ])
        self.assertEqual(self.roles()["Finance Manager"]["submitted_answers"], [])

    def test_audit_handles_legacy_rows_and_duplicate_paste_without_losing_evidence(self):
        audit = self.root / tracker.FILES["audit"][0]
        header = "role_url,company,step,at,site_said"
        event = f"{self.external},Acme,submission,2026-11-30T07:00:00Z,Application received"
        audit.write_text(f"{header},screenshot_path\n{event},confirmations/receipt.png\n{header}\n{event}\n")
        rows = self.roles()["Analyst"]["audit"]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["proof"], "/confirmation/receipt.png")

    def test_employer_alias_joins_evidence_and_answers_to_the_source_listing(self):
        employer = "https://careers.example.test/workday/789"
        self.write("applications", [{"role_url": self.external, "employer_url": employer, "apply_channel": "external", "status": "submitted"}])
        self.write("proof", [{"role_url": employer, "screenshot_path": "confirmations/receipt.png"}])
        self.write("submitted_answers", [{"role_url": employer, "question": "Degree?", "answer_entered": "B.Com", "recovered_from": "saved form"}])
        role = self.roles()["Analyst"]
        self.assertEqual(role["proof"], ["/confirmation/receipt.png"])
        self.assertEqual(role["submitted_answers"], [{"question": "Degree?", "answer": "B.Com"}])
        amazon = "https://amazon.jobs/en/jobs/10531078/verified-title"
        lookup = tracker.evidence_role_lookup([{"id": amazon, "listing_url": amazon, "employer_url": ""}])
        self.assertEqual(lookup("https://www.amazon.jobs/en/jobs/10531078/different-title"), amazon)

    def test_non_linkedin_source_without_linkedin_destination_requires_route_review(self):
        self.write("applications", [{
            "role_url": self.external, "apply_channel": "linkedin_easy_apply", "status": "listed_for_fahad",
        }])
        role = self.roles()["Analyst"]
        self.assertEqual((role["route"], role["linkedin_url"], role["action_label"]), ("check", "", "View source listing"))

    def test_connection_note_keeps_specific_value_without_em_dashes_or_mid_sentence_cut(self):
        self.write("outreach", [{
            "person": "J. Example", "company": "Acme", "related_role": "Analyst",
            "linkedin_url": "https://www.linkedin.com/in/example",
            "linkedin_note": "Hi J — For Acme, a separate price and volume view makes margin shifts easier to explain. "
                             + "I " + "can share a working example " * 8 + ".",
        }])
        draft = self.roles()["Analyst"]["outreach_drafts"][0]
        self.assertEqual(draft["connection_note"],
                         "Hi J, for Acme, a separate price and volume view makes margin shifts easier to explain.")
        self.assertNotIn("—", draft["linkedin_message"])

    def test_new_outreach_schema_uses_one_person_note_and_follow_up_across_roles(self):
        profile = "https://www.linkedin.com/in/example"
        self.write("outreach", [
            {"person": "J. Example", "company": "Acme", "related_role": "Analyst", "linkedin_url": profile,
             "linkedin_note": "A note for both roles.", "post_accept_message": "One follow-up for both roles.",
             "reporting_line_status": "unconfirmed",
             "connection_note": "Outdated", "email_body": "Email for Analyst only."},
            {"person": "J. Example", "company": "Acme", "related_role": "Finance Manager", "linkedin_url": profile,
             "linkedin_note": "Outdated role-specific draft.", "email_body": "Email for Finance Manager only."},
        ])
        for title, role in self.roles().items():
            draft = role["outreach_drafts"][0]
            self.assertEqual(draft["connection_note"], "A note for both roles.")
            self.assertEqual(draft["linkedin_message"], "One follow-up for both roles.")
            self.assertEqual(draft["email_body"], f"Email for {title} only.")
            self.assertEqual(draft["reporting_line_status"], "Unconfirmed" if title == "Analyst" else "")

    def test_answers_omit_private_field_variants(self):
        self.write("applications", [{"role_url": self.external, "apply_channel": "external", "status": "submitted"}])
        self.write("submitted_answers", [
            {"role_url": self.external, "question": question, "answer_entered": "Private", "recovered_from": "form"}
            for question in ("Name", "Postal Code", "What year were you born?", "I have a preferred name",
                             "What city or town do you live in?", "Do you require any adjustments?",
                             "Title", "Po Box", "Emirate", "Citizenship From Date", "Current Location: (City, Country)",
                             "Visa Status", "Number of Dependents")
        ] + [
            {"role_url": self.external, "question": "Upload your resume", "answer_entered": "Uploaded",
             "recovered_from": "form"},
            {"role_url": self.external, "question": "Cover letter", "answer_entered": "Joe Example.pdf",
             "recovered_from": "form"},
            {"role_url": self.external, "question": "Portfolio", "answer_entered": "https://private.example.test/",
             "recovered_from": "form"},
        ])
        self.assertEqual(self.roles()["Analyst"]["submitted_answers"], [])

    def test_linkedin_post_log_validates_links_and_keeps_observation(self):
        api = "/api/progress"
        post = {"step": "post_logged", "day": "2026-11-30", "topic": "Forecasting", "observed": "One reply mentioned it."}
        self.assertEqual(self.request(api, "POST", {**post, "url": "https://linkedin.com.evil.test/posts/foo"})[0], "400 Bad Request")
        status, _, body = self.request(api, "POST", {
            **post, "url": "https://www.linkedin.com/feed/update/urn:li:activity:123/?tracking=removed",
        })
        self.assertEqual(status, "200 OK")
        entry = json.loads(body)[0]
        self.assertEqual(entry["observed"], post["observed"])
        self.assertNotIn("tracking", entry["url"])
        self.assertEqual(self.request(api, "POST", {"step": "post_removed", "post_id": entry["post_id"]})[0], "200 OK")


if __name__ == "__main__":
    unittest.main()
