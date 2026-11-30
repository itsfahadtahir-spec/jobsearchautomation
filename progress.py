import json
import re
import sqlite3
from contextlib import closing
from datetime import date, datetime, timezone
from uuid import uuid4


ROLE_STEPS = {"easy_apply", "message_sent", "reply_received", "follow_up_due", "referral_received"}
CONTACT_STEPS = {"request_sent", "accepted", "declined", "no_response"}
OUTREACH_STATUSES = {"not_started", "sent", "no_reply", "replied"}


class Progress:
    def __init__(self, path):
        self.path = path

    def connect(self):
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        db = sqlite3.connect(self.path)
        db.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY, at TEXT NOT NULL, event TEXT NOT NULL
            )
        """)
        return db

    def read(self):
        with closing(self.connect()) as db:
            return [
                {**json.loads(body), "at": at}
                for at, body in db.execute("SELECT at, event FROM events ORDER BY id")
            ]

    def record(self, event):
        with closing(self.connect()) as db, db:
            db.execute("INSERT INTO events(at, event) VALUES (?, ?)", (
                datetime.now(timezone.utc).isoformat(), json.dumps(event, ensure_ascii=False),
            ))


def validate_event(data, tracker, history, post_url, clean_text):
    if not isinstance(data, dict):
        raise ValueError
    step = data.get("step")
    if not isinstance(step, str):
        raise ValueError
    if step == "post_logged":
        day, topic, url = (data.get(field) for field in ("day", "topic", "url"))
        observed = data.get("observed", "")
        if not all(isinstance(value, str) for value in (day, topic, url, observed)):
            raise ValueError
        if not re.fullmatch(r"\d{4}-\d\d-\d\d", day) or not topic.strip() or len(topic) > 180 or len(observed) > 400:
            raise ValueError
        date.fromisoformat(day)
        url = post_url(url)
        if not url:
            raise ValueError
        return {
            "step": step, "post_id": uuid4().hex, "day": day,
            "topic": clean_text(topic.strip()), "url": url, "observed": clean_text(observed.strip()),
        }
    if step == "post_removed":
        post_id = data.get("post_id")
        if not any(e["step"] == "post_logged" and e["post_id"] == post_id for e in history.read()):
            raise ValueError
        return {"step": step, "post_id": post_id}
    if step == "voice_review":
        draft_id, decision = data.get("draft_id"), data.get("decision")
        if not any(p["id"] == draft_id for p in tracker["workspace"]["voice"]):
            raise ValueError
        event = {"step": step, "draft_id": draft_id, "decision": decision}
        if decision == "approved":
            return event
        category, note = data.get("category"), data.get("note")
        if decision != "changes_requested" or category not in ("wording", "tone", "visual"):
            raise ValueError
        if not isinstance(note, str) or not note.strip() or len(note) > 600:
            raise ValueError
        return {**event, "category": category, "note": clean_text(note.strip())}
    if step == "outreach_status":
        status, profile = data.get("status"), data.get("profile")
        if not isinstance(status, str) or status not in OUTREACH_STATUSES:
            raise ValueError
        person = next((p for p in tracker["contacts"] if not p["inactive"] and p["url"] == profile), None)
        if not person:
            raise ValueError
        event = {"step": step, "status": status, "profile": profile, "person": person["name"]}
        if "method" in data:
            if status != "sent" or data["method"] != "connection_request":
                raise ValueError
            event["method"] = "connection_request"
        return event
    checked, role_id, profile = (data.get(field) for field in ("checked", "role_id", "profile"))
    if type(checked) is not bool:
        raise ValueError
    if step in CONTACT_STEPS:
        person = next((p for p in tracker["contacts"] if not p["inactive"] and p["url"] == profile), None)
        if not person:
            raise ValueError
        return {"step": step, "checked": checked, "profile": profile, "person": person["name"]}
    role = next((role for role in tracker["roles"] if role["id"] == role_id), None)
    if step not in ROLE_STEPS or not role:
        raise ValueError
    event = {"step": step, "checked": checked, "role_id": role_id, "title": role["title"], "company": role["company"]}
    if step == "referral_received":
        referrer = data.get("referrer", "")
        if not isinstance(referrer, str) or len(referrer) > 100 or "\n" in referrer or "\r" in referrer:
            raise ValueError
        if checked and referrer.strip():
            event["referrer"] = clean_text(referrer.strip())
        return event
    if step == "easy_apply":
        if role["route"] not in {"linkedin", "check"} or not role["linkedin_url"] or role["ineligible_reason"]:
            raise ValueError
        return event
    person = next((draft for draft in role["outreach_drafts"] if draft["url"] == profile and profile), None)
    if not person:
        raise ValueError
    return {**event, "profile": profile, "person": person["name"]}
