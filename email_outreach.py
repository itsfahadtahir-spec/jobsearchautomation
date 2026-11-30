import argparse
import json
import os
import re
import sqlite3
from collections import defaultdict
from contextlib import closing
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path


EVENT_FIELDS = {
    "request_id", "event_id", "event_type", "at", "email", "name", "company",
    "role_title", "role_url", "linkedin_url", "subject", "body", "evidence_ref",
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
    return {"requests": [
        {**contact, "history": list(history[contact["id"]].values())}
        for contact in sorted(recipients.values(), key=lambda item: (item["at"], item["id"]), reverse=True)
    ]}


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
        return conn

    def save(self, contact, role, email):
        keys = (contact["url"].casefold(), contact["company"].casefold(), role["id"], email.casefold())
        request_id = "portal-" + sha256(json.dumps(keys).encode()).hexdigest()[:32]
        values = (request_id, datetime.now(timezone.utc).isoformat(), email, contact["name"],
                  contact["company"], contact["url"], role["title"], role["listing_url"])
        with closing(self.connect()) as conn, conn:
            conn.execute("INSERT OR IGNORE INTO email_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?)", values)
        return request_id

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
    parser.add_argument("--db", required=True, type=Path)
    parser.add_argument("--id")
    args = parser.parse_args()
    print(json.dumps(EmailOutreach(args.db).read(args.id), ensure_ascii=False))
