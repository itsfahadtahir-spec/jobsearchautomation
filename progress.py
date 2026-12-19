import argparse
import json
import re
import sqlite3
from contextlib import closing
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import uuid4


ROLE_STEPS = {"easy_apply", "role_closed", "message_sent", "reply_received", "follow_up_due", "referral_received"}
CONTACT_STEPS = {"request_sent", "accepted", "declined", "no_response"}
OUTREACH_STATUSES = {"not_started", "sent", "message_sent", "no_reply", "replied"}
VOICE_CHANGES = ("Words", "Picture", "Reel", "Hook", "Length")
VOICE_DIRECTIONS = ("Warmer", "More direct", "Shorter", "Fewer numbers", "Less text on the picture", "More visual", "Different opening")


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
            client_id = event.get("client_id")
            if client_id and db.execute(
                "SELECT 1 FROM events WHERE json_extract(event, '$.client_id') = ? LIMIT 1", (client_id,)
            ).fetchone():
                return
            self.insert(db, event)

    @staticmethod
    def insert(db, event):
        db.execute("INSERT INTO events(at, event) VALUES (?, ?)", (
            datetime.now(timezone.utc).isoformat(), json.dumps(event, ensure_ascii=False),
        ))

    @staticmethod
    def pending_voice_requests(db):
        return [
            json.loads(body) for (body,) in db.execute("""
                SELECT event FROM events
                WHERE json_extract(event, '$.step') = 'voice_review'
                  AND json_extract(event, '$.decision') = 'changes_requested'
                  AND json_extract(event, '$.request_id') IS NOT NULL
                  AND json_extract(event, '$.request_id') NOT IN (
                    SELECT json_extract(event, '$.request_id') FROM events
                    WHERE json_extract(event, '$.step') = 'voice_request_forwarded'
                  )
                ORDER BY id
            """)
        ]

    def voice_queue(self, forwarded=None):
        if not self.path.is_file():
            raise FileNotFoundError(self.path)
        with closing(self.connect()) as db, db:
            if forwarded is not None:
                db.execute("BEGIN IMMEDIATE")
            pending = self.pending_voice_requests(db)
            if forwarded is None:
                return pending
            if not any(e["request_id"] == forwarded for e in pending):
                return False
            self.insert(db, {"step": "voice_request_forwarded", "request_id": forwarded})
            return True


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
    if step == "voice_posted":
        draft_id = data.get("draft_id")
        proposal = next((p for p in tracker["workspace"]["voice"] if p["id"] == draft_id), None)
        day = data.get("day", "")
        if not proposal or not isinstance(day, str) or not re.fullmatch(r"\d{4}-\d\d-\d\d", day):
            raise ValueError
        date.fromisoformat(day)
        return {"step": step, "draft_id": draft_id, "title": proposal["title"], "day": day}
    if step == "voice_review":
        draft_id, decision = data.get("draft_id"), data.get("decision")
        proposal = next((p for p in tracker["workspace"]["voice"] if p["id"] == draft_id), None)
        if not proposal or (decision == "approved" and not proposal["approval_ready"]):
            raise ValueError
        event = {"step": step, "draft_id": draft_id, "decision": decision}
        if decision in ("approved", "skipped", "reopened"):
            return event
        note = data.get("note", "")
        change, how = data.get("change", []), data.get("how", [])
        voice_note = data.get("voice_note")
        valid_note = isinstance(voice_note, dict) and isinstance(voice_note.get("data"), str) and len(voice_note["data"]) < 1_500_000 and re.fullmatch(r"audio/(webm|mp4|mpeg|ogg|wav)", voice_note.get("mime", ""))
        if valid_note:
            event["voice_note"] = {"mime": voice_note["mime"], "data": voice_note["data"], "name": clean_text(str(voice_note.get("name", "voice note")))[:120]}
        if (decision != "changes_requested" or not isinstance(note, str) or len(note) > 600
                or not isinstance(change, list) or len(change) > len(VOICE_CHANGES)
                or not isinstance(how, list) or len(how) > len(VOICE_DIRECTIONS)
                or any(value not in VOICE_CHANGES for value in change)
                or any(value not in VOICE_DIRECTIONS for value in how)
                or not (note.strip() or change or how or valid_note)):
            raise ValueError
        return {**event, "request_id": uuid4().hex, "title": proposal["title"], "note": clean_text(note.strip()),
                "change": [value for value in VOICE_CHANGES if value in change],
                "how": [value for value in VOICE_DIRECTIONS if value in how]}
    if step == "todo_done":
        key = data.get("todo_key")
        if not isinstance(key, str) or len(key) > 240:
            raise ValueError
        return {"step": step, "todo_key": key, "label": clean_text(str(data.get("label", "")))[:240]}
    if step == "application_note":
        role = next((role for role in tracker["roles"] if role["id"] == data.get("role_id")), None)
        note, stage, next_step, next_date = (data.get(key, "") for key in ("note", "stage", "next_step", "next_date"))
        if (not role or not isinstance(note, str) or not note.strip() or len(note) > 1200
                or stage not in {"applied", "assessment", "interview", "offer", "closed"}
                or not isinstance(next_step, str) or len(next_step) > 240 or not isinstance(next_date, str)):
            raise ValueError
        if next_date and not re.fullmatch(r"\d{4}-\d\d-\d\d", next_date):
            raise ValueError
        interview_round = data.get("interview_round")
        if interview_round is not None and (
                stage != "interview" or type(interview_round) is not int or not 1 <= interview_round <= 99):
            raise ValueError
        return {"step": step, "role_id": role["id"], "company": role["company"], "title": role["title"],
                "stage": stage, "note": clean_text(note.strip()), "next_step": clean_text(next_step.strip()),
                "next_date": next_date, **({"interview_round": interview_round} if interview_round is not None else {})}
    if step in {"profile_opened", "role_opened"}:
        target = data.get("profile" if step == "profile_opened" else "role_id")
        if step == "profile_opened":
            person = next((p for p in tracker["contacts"] if p["url"] == target), None)
            if not person:
                raise ValueError
            return {"step": step, "profile": target, "person": person["name"]}
        role = next((role for role in tracker["roles"] if role["id"] == target), None)
        if not role:
            raise ValueError
        return {"step": step, "role_id": target, "title": role["title"], "company": role["company"]}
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
    if step == "role_closed":
        return event
    person = next((draft for draft in role["outreach_drafts"] if draft["url"] == profile and profile), None)
    if not person:
        raise ValueError
    return {**event, "profile": profile, "person": person["name"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Inspect or acknowledge the private LinkedIn Voice queue.")
    parser.add_argument("--db", type=Path, required=True)
    parser.add_argument("--forwarded", metavar="REQUEST_ID")
    args = parser.parse_args()
    result = Progress(args.db).voice_queue(args.forwarded)
    if args.forwarded is None:
        print(json.dumps(result, ensure_ascii=False))
    elif not result:
        parser.exit(1, "No matching pending request.\n")
