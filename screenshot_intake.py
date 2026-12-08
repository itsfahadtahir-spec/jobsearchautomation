"""Idempotently merge the 8 Dec LinkedIn screenshot intake into the mounted CSV data."""
import csv
import json
import os
import tempfile
from pathlib import Path

FALLBACK_FIELDS = {
    "uae-job-hunt/roles-seen.csv": ["title", "company", "location", "posted", "source", "url", "seniority_fit", "why_fit", "red_flags", "poster"],
    "uae-job-hunt/applications.csv": ["role_url", "company", "title", "apply_channel", "status", "submitted_at", "notes", "employer_url", "route_verified", "screening_questions", "result_summary"],
    "uae-job-hunt/people.csv": ["role_rank", "company", "role", "person", "title", "type", "linkedin_url", "source_url", "email_pattern", "confidence", "xray_query"],
    "outreach/outreach_tracker.csv": ["date_first_contact", "company", "person", "title", "linkedin_url", "email", "email_verified", "type(hiring_mgr/cfo_mentor/recruiter)", "channel", "related_role", "status(drafted/sent/replied/call/no_reply)", "followup_day4", "followup_day10", "notes", "linkedin_note", "post_accept_message", "reporting_line_status", "email_subject", "email_body", "role_url"],
    "uae-job-hunt/linkedin-acceptances.csv": ["person", "linkedin_url", "accepted_at", "email_link"],
    "uae-job-hunt/eligibility.csv": ["role_url", "reason"],
    "outreach/email-outreach-events.csv": ["request_id", "event_id", "event_type", "at", "email", "name", "company", "role_title", "role_url", "linkedin_url", "subject", "body", "evidence_ref"],
}


def read_csv(path, fallback):
    if not path.exists():
        return list(fallback), []
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        fields = list(reader.fieldnames or fallback)
        return fields, [dict(row) for row in reader]


def write_csv(path, fields, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(prefix=path.name + ".", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore", lineterminator="\n")
            writer.writeheader()
            for row in rows:
                writer.writerow({field: row.get(field, "") for field in fields})
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def merge_file(root, relative, spec):
    path = root / relative
    fields, rows = read_csv(path, FALLBACK_FIELDS[relative])
    for row in spec["rows"]:
        for field in row:
            if field not in fields:
                fields.append(field)
    keys = spec["key"]
    index = {tuple(row.get(key, "") for key in keys): row for row in rows}
    removed = 0
    for incoming in spec.get("remove", []):
        key = tuple(incoming.get(key_field, "") for key_field in keys)
        existing = index.pop(key, None)
        if existing is not None:
            rows.remove(existing)
            removed += 1
    added = updated = 0
    for incoming in spec["rows"]:
        key = tuple(incoming.get(key_field, "") for key_field in keys)
        existing = index.get(key)
        if existing is None:
            rows.append(dict(incoming))
            index[key] = rows[-1]
            added += 1
            continue
        changed = False
        for field, value in incoming.items():
            if value and not existing.get(field):
                existing[field] = value
                changed = True
        updated += int(changed)
    if added or updated or removed or not path.exists() or any(field not in read_csv(path, FALLBACK_FIELDS[relative])[0] for row in spec["rows"] for field in row):
        write_csv(path, fields, rows)
    return added, updated, removed


def main():
    root = Path(os.environ.get("JOB_HUNTER_DATA", "/data/files"))
    source = Path(os.environ.get("SCREENSHOT_INTAKE_JSON", str(Path(__file__).with_name("screenshot-intake.json"))))
    data = json.loads(source.read_text(encoding="utf-8"))
    results = {}
    for relative, spec in data["files"].items():
        results[relative] = merge_file(root, relative, spec)
    print(json.dumps(results, sort_keys=True))


if __name__ == "__main__":
    main()
