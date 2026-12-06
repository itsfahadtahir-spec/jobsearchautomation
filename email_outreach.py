import argparse
import csv
import json
import os
import re
import sqlite3
from collections import defaultdict
from contextlib import closing
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile


EVENT_FIELDS = {
    "request_id", "event_id", "event_type", "at", "email", "name", "company",
    "role_title", "role_url", "linkedin_url", "subject", "body", "evidence_ref",
}
CONTACT_FIELDS = (
    "contact_id", "category", "name", "company", "role", "linkedin_url", "email",
    "verification_ref", "why_contacted", "draft_state", "sent_at", "replied_at",
    "followed_up_at", "role_url", "linked_opening",
)
TRACKER_CATEGORIES = {
    "job_application": "Application contact", "recruiter_outreach": "Recruiter",
    "job_outreach": "Job outreach", "planned_outreach (email unverified)": "Planned outreach",
}
TRACKER_FIELDS = {"category", "name", "company", "role", "linkedin_url", "email",
                  "why_contacting", "linked_job", "draft_state", "sent", "sent_date",
                  "replied", "reply_date", "followed_up"}
DRAFT_STATES = {
    "follow-up drafted, unsent": "Follow-up drafted · not sent",
    "new-template draft, unsent": "Draft ready · not sent",
    "draft, unsent": "Draft ready · not sent", "empty draft": "Empty draft",
    "no draft": "No draft", "not drafted": "Not drafted",
}
DRAFT_EVENTS = {"draft_ready", "follow_up_draft"}
PROVIDER_EVENTS = {"sent", "reply_received", "follow_up_sent", "bounced"}
EVENT_TYPES = {"lead_added", "handed_off"} | DRAFT_EVENTS | PROVIDER_EVENTS
KEY = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}\Z")
ADDRESS = re.compile(
    r"[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*"
    r"@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\Z"
)


def work_email(value):
    if not isinstance(value, str):
        raise ValueError
    email = value.strip()
    if len(email) > 254 or len(email.partition("@")[0]) > 64 or not ADDRESS.fullmatch(email):
        raise ValueError
    return email


def event_time(value):
    try:
        at = datetime.fromisoformat(value)
        if at.utcoffset() is not None:
            return at.astimezone(timezone.utc).isoformat()
    except (TypeError, ValueError, OverflowError):
        pass
    return ""


def log_date(value):
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", value):
        return event_time(value)
    try:
        return datetime.fromisoformat(value).date().isoformat()
    except ValueError:
        return ""


def normalize_contacts(rows, roles, label_key, safe_url, profile_url):
    by_label = defaultdict(list)
    for role in roles:
        by_label[(label_key(role["company"]), label_key(role["title"]))].append(role)
    result = {}
    for row in rows:
        category = TRACKER_CATEGORIES.get(row["category"])
        if not category or not row["name"] or not row["company"]:
            continue
        try:
            email = work_email(row["email"])
        except ValueError:
            continue
        company, opening = row["company"], row["linked_job"]
        hiring_company = row.get("hiring_company") or company
        hits = by_label[(label_key(hiring_company), label_key(opening))]
        requisition = re.search(r"\(Workday (JR\d+)\)$", opening, re.I)
        if not hits and requisition:
            marker = re.compile(r"\b" + requisition[1] + r"(?!\d)", re.I)
            hits = [role for role in roles if marker.search(role["listing_url"].replace("_", "/"))]
        role_url = safe_url(row.get("role_url")) or (hits[0]["listing_url"] if len(hits) == 1 else "")
        profile = profile_url(row["linkedin_url"])
        keys = [profile or label_key(row["name"]), label_key(company), label_key(row["linked_job"])]
        contact_id = "contact-" + sha256(json.dumps(keys).encode()).hexdigest()[:32]
        follow_up_date = re.match(r"yes \((\d{4}-\d\d-\d\d)\)", row["followed_up"])
        result[contact_id] = {
            "contact_id": contact_id, "category": category, "name": row["name"], "company": company,
            "role": row["role"], "linkedin_url": profile, "email": email,
            "verification_ref": row.get("verification_ref", ""),
            "why_contacted": re.sub(r"\bfor applied role:", "for the opening:", row["why_contacting"], flags=re.I),
            "draft_state": DRAFT_STATES.get(row["draft_state"], ""),
            "sent_at": log_date(row["sent_date"]) if row["sent"].startswith("yes") else "",
            "replied_at": log_date(row["reply_date"]) if row["replied"] == "yes" else "",
            "followed_up_at": log_date(follow_up_date[1]) if follow_up_date else "",
            "role_url": role_url, "linked_opening": row["linked_job"],
        }
    return list(result.values())


def contact_records(rows, roles, key_for, safe_url, profile_url):
    jobs = {role["id"]: role for role in roles}
    contacts = {}
    for row in rows:
        if not KEY.fullmatch(row["contact_id"]) or not row["name"] or not row["company"]:
            continue
        if row["category"] not in TRACKER_CATEGORIES.values():
            continue
        try:
            email = work_email(row["email"])
        except ValueError:
            continue
        role = jobs.get(key_for(safe_url(row["role_url"])))
        job = {}
        if role:
            job = {"id": role["id"], "title": role["title"], "company": role["company"],
                   "applied": bool(role["submitted_at"] or role["status"] in {"submitted", "applied"}),
                   "url": role["listing_url"]}
        contacts[row["contact_id"]] = {
            "id": row["contact_id"], "source": "tracker", "at": "", "email": email,
            "linkedin_url": profile_url(row["linkedin_url"]),
            "email_verified": bool(row["verification_ref"]), "application": job,
            **{key: row[key][:500] for key in ("category", "name", "company", "role", "why_contacted",
                                               "draft_state", "linked_opening")},
            **{key: log_date(row[key]) for key in ("sent_at", "replied_at", "followed_up_at")},
        }
    return list(contacts.values())


def email_snapshot(requests, rows):
    recipients = {request["id"]: request for request in requests}
    accepted = []
    for row in rows:
        request_id, event_id, kind = (row[key] for key in ("request_id", "event_id", "event_type"))
        at = event_time(row["at"])
        if not KEY.fullmatch(request_id) or not KEY.fullmatch(event_id) or not at or kind not in EVENT_TYPES:
            continue
        try:
            email = work_email(row["email"])
        except ValueError:
            continue
        if kind == "lead_added":
            if not all(row[key] for key in ("name", "company", "role_title", "evidence_ref")):
                continue
            recipients.setdefault(request_id, {
                "id": request_id, "at": at, "email": email, "source": "screenshot",
                **{key: row[key][:300] for key in ("name", "company", "role_title")},
                "role_url": row["role_url"], "linkedin_url": row["linkedin_url"],
            })
        if kind in PROVIDER_EVENTS and not row["evidence_ref"]:
            continue
        event = {"id": event_id, "kind": kind, "at": at}
        if kind in DRAFT_EVENTS:
            if not row["subject"] or not row["body"]:
                continue
            event.update(subject=row["subject"][:300], body=row["body"][:6000])
        accepted.append((request_id, email, event))

    history = defaultdict(dict)
    for request_id, email, event in sorted(accepted, key=lambda item: (item[2]["at"], item[2]["id"])):
        contact = recipients.get(request_id)
        if not contact or contact["email"].casefold() != email.casefold() or event["at"] < contact["at"]:
            continue
        if event["kind"] != "lead_added":
            history[request_id].setdefault(event["id"], event)
    records = [
        {**contact, "history": list(history[contact["id"]].values())}
        for contact in sorted(recipients.values(), key=lambda item: (item["at"], item["id"]), reverse=True)
    ]
    return {
        "requests": [contact for contact in records if contact["source"] != "tracker"],
        "contacts": sorted([contact for contact in records if contact["source"] == "tracker"],
                           key=lambda contact: (contact["category"] == "Planned outreach",
                                                contact["company"].casefold(), contact["name"].casefold())),
    }


class EmailOutreach:
    def __init__(self, database):
        self.database = database

    def connect(self):
        self.database.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        fd = os.open(self.database, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
        os.close(fd)
        conn = sqlite3.connect(self.database)
        conn.row_factory = sqlite3.Row
        conn.execute("""
            CREATE TABLE IF NOT EXISTS email_requests (
                id TEXT PRIMARY KEY, at TEXT NOT NULL, email TEXT NOT NULL,
                name TEXT NOT NULL, company TEXT NOT NULL, linkedin_url TEXT NOT NULL,
                role_title TEXT NOT NULL, role_url TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS email_preferences (
                linkedin_url TEXT NOT NULL, company TEXT NOT NULL,
                PRIMARY KEY (linkedin_url, company)
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS email_draft_relay (
                request_id TEXT PRIMARY KEY, state TEXT NOT NULL, updated_at TEXT NOT NULL,
                handed_off_at TEXT NOT NULL DEFAULT '',
                subject TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT ''
            )
        """)
        return conn

    def set_preference(self, contact, use_email):
        key = (contact["url"], contact["company"].casefold())
        with closing(self.connect()) as conn, conn:
            if use_email:
                conn.execute("INSERT OR IGNORE INTO email_preferences VALUES (?, ?)", key)
            else:
                conn.execute("DELETE FROM email_preferences WHERE linkedin_url = ? AND company = ?", key)

    def preferences(self):
        if not self.database.exists():
            return set()
        with closing(self.connect()) as conn:
            return {tuple(row) for row in conn.execute("SELECT linkedin_url, company FROM email_preferences")}

    def save(self, contact, role, email, queue=False):
        keys = (contact["url"].casefold(), contact["company"].casefold(), role["id"], email.casefold())
        request_id = "portal-" + sha256(json.dumps(keys).encode()).hexdigest()[:32]
        values = (request_id, datetime.now(timezone.utc).isoformat(), email, contact["name"],
                  contact["company"], contact["url"], role["title"], role["listing_url"])
        with closing(self.connect()) as conn, conn:
            conn.execute("INSERT OR IGNORE INTO email_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?)", values)
            if queue:
                conn.execute("INSERT OR IGNORE INTO email_draft_relay (request_id, state, updated_at) VALUES (?, 'queued', ?)",
                             (request_id, values[1]))
        return request_id

    def claim_drafts(self):
        with closing(self.connect()) as conn, conn:
            rows = conn.execute("""
                UPDATE email_draft_relay SET state = 'claimed', updated_at = ?
                WHERE state = 'queued' RETURNING request_id
            """, (datetime.now(timezone.utc).isoformat(),)).fetchall()
            return [dict(conn.execute("SELECT * FROM email_requests WHERE id = ?", (row[0],)).fetchone())
                    for row in rows]

    def advance_draft(self, request_id, state, subject="", body=""):
        previous = {"handed_off": ("claimed",), "draft_ready": ("claimed", "handed_off")}.get(state)
        if not previous or (state == "draft_ready" and not (subject.strip() and body.strip())):
            raise ValueError("Invalid draft transition or missing draft.")
        with closing(self.connect()) as conn, conn:
            now = datetime.now(timezone.utc).isoformat()
            placeholders = ", ".join("?" for _ in previous)
            cursor = conn.execute(f"""
                UPDATE email_draft_relay SET state = ?, updated_at = ?, subject = ?, body = ?,
                handed_off_at = CASE WHEN handed_off_at = '' THEN ? ELSE handed_off_at END
                WHERE request_id = ? AND state IN ({placeholders})
            """, (state, now, subject.strip()[:300], body.strip()[:6000], now, request_id, *previous))
            if not cursor.rowcount:
                existing = conn.execute("SELECT state, subject, body FROM email_draft_relay WHERE request_id = ?",
                                        (request_id,)).fetchone()
                if not existing or tuple(existing) != (state, subject.strip()[:300], body.strip()[:6000]):
                    raise ValueError("Request not found or transition not allowed.")

    def draft_relay(self, request_id=None):
        if not self.database.exists():
            return {}
        with closing(self.connect()) as conn:
            rows = conn.execute("SELECT * FROM email_draft_relay WHERE request_id = ?", (request_id,)) if request_id else (
                conn.execute("SELECT * FROM email_draft_relay"))
            return {row["request_id"]: dict(row) for row in rows}

    def read(self, request_id=None):
        if not self.database.exists():
            return []
        with closing(self.connect()) as conn:
            rows = conn.execute("SELECT * FROM email_requests WHERE id = ?", (request_id,)) if request_id else (
                conn.execute("SELECT * FROM email_requests ORDER BY at, id")
            )
            return [{**dict(row), "source": "portal"} for row in rows]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Read private email outreach requests; no mail is sent.")
    parser.add_argument("--db", type=Path)
    parser.add_argument("--id")
    relay = parser.add_mutually_exclusive_group()
    relay.add_argument("--claim-drafts", action="store_true")
    relay.add_argument("--handed-off")
    relay.add_argument("--accept-draft")
    parser.add_argument("--import-tracker", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.import_tracker and args.output and not args.db:
        from tracker import label_key, profile_url, read_rows, safe_url, store
        data = normalize_contacts(read_rows(args.import_tracker, TRACKER_FIELDS), store.read()["roles"],
                                  label_key, safe_url, profile_url)
        with NamedTemporaryFile(mode="w", newline="", encoding="utf-8", dir=args.output.parent,
                                delete=False) as stream:
            temporary = Path(stream.name)
            writer = csv.DictWriter(stream, fieldnames=CONTACT_FIELDS)
            writer.writeheader()
            writer.writerows(data)
        try:
            temporary.replace(args.output)
        finally:
            temporary.unlink(missing_ok=True)
        print(f"Imported {len(data)} outreach contacts.")
    elif args.db and not (args.import_tracker or args.output):
        outreach = EmailOutreach(args.db)
        if args.claim_drafts:
            print(json.dumps(outreach.claim_drafts(), ensure_ascii=False))
        elif args.handed_off:
            outreach.advance_draft(args.handed_off, "handed_off")
        elif args.accept_draft:
            import sys
            draft = json.load(sys.stdin)
            outreach.advance_draft(args.accept_draft, "draft_ready", draft["subject"], draft["body"])
        else:
            print(json.dumps(outreach.read(args.id), ensure_ascii=False))
    else:
        parser.error("Use --db for requests or --import-tracker and --output for contacts.")
