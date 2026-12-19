import csv
import json
import logging
import mimetypes
import os
import re
import sqlite3
import tempfile
import unicodedata
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
from pathlib import Path
from threading import Lock
from urllib.parse import unquote, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from community import Community
from email_outreach import (
    CONTACT_FIELDS as EMAIL_CONTACT_FIELDS, EVENT_FIELDS as EMAIL_EVENT_FIELDS, EmailOutreach,
    contact_records, email_snapshot, work_email,
)
from progress import Progress, validate_event
from screenshot_uploads import ScreenshotUploads, UploadInputError, multipart_upload, response_json


ROOT = Path(__file__).resolve().parent
DESIGN_LOG = ROOT / "design-log"
DESIGN_PREFIX = "/design-evidence/"
DESIGN_FILE = re.compile(r"assets/(?:[a-z0-9_-]+/)*[a-z0-9_.-]+\.png", re.I)
FILES = {
    "roles": ("uae-job-hunt/roles-seen.csv", {"title", "company", "url"}),
    "people": ("uae-job-hunt/people.csv", {"person", "linkedin_url"}),
    "outreach": ("outreach/outreach_tracker.csv", {"person", "linkedin_url"}),
    "applications": ("uae-job-hunt/applications.csv", {"apply_channel", "status"}),
    "linkedin_prep": ("uae-job-hunt/linkedin-prep.csv", {"role_url", "question"}),
    "audit": ("uae-job-hunt/audit-log.csv", {"role_url", "company", "step", "at", "site_said"}),
    "proof": ("uae-job-hunt/application-proof.csv", {"role_url"}),
    "eligibility": ("uae-job-hunt/eligibility.csv", {"role_url", "reason"}),
    "handoffs": ("uae-job-hunt/application-handoffs.csv", {"role_url", "reason", "next_step"}),
    "submitted_answers": ("uae-job-hunt/submitted-answers.csv", {"role_url", "question", "answer_entered", "recovered_from"}),
    "linkedin_acceptances": ("uae-job-hunt/linkedin-acceptances.csv", {"person", "linkedin_url", "accepted_at", "email_link"}),
    "contact_emails": ("uae-job-hunt/contact-emails.csv", {"person", "email"}),
    "responses": ("uae-job-hunt/responses.csv", {"role_url", "response_status", "checked_at"}),
    "community": ("workspace/community.csv", {"title", "stage", "city", "review_status"}),
    "voice": ("workspace/linkedin-voice.csv", {"title", "format", "review_status"}),
}
OPTIONAL_FILES = {"applications", "linkedin_prep", "audit", "proof", "eligibility", "handoffs", "submitted_answers",
                  "linkedin_acceptances", "contact_emails", "responses", "community", "voice"}
SYNC_FILES = {relative: fields for name, (relative, fields) in FILES.items() if name not in {"community", "voice"}}
MAX_SYNC_REQUEST = 4 * 1024 * 1024
ASSETS = {"/": "index.html", **{
    f"/{name}": name for name in (
        "app.css", "precision.css", "app.js", "community.js", "fahad-portrait.webp", "favicon.ico", "icon.svg", "icon-192.png", "icon-512.png", "manifest.webmanifest",
        "geist.woff2", "geist-mono.woff2", "geist-OFL.txt",
    )
}, **{f"/{file.name}": file.name for file in (ROOT / "public").glob("company-*.png") if not file.is_symlink()}}
CHANNELS = {"linkedin_easy_apply": "linkedin", "linkedin_redirect": "external", "external": "external"}
CONTACT_TYPES = {
    "hiring_mgr": "Hiring manager", "cfo_mentor": "CFO / mentor", "recruiter": "Recruiter"
}
UNNAMED = {"", "not found", "unknown", "not disclosed", "n/a"}
PROOF_PREFIX = "/confirmation/"
PROOF_FILENAME = re.compile(r"[a-z0-9][a-z0-9_.-]{0,127}\.(?:png|jpe?g|webp)", re.I)
VOICE_PREFIX = "/voice-media/"
VOICE_FILENAME = re.compile(r"[a-z0-9][a-z0-9_.-]{0,127}\.(?:png|jpe?g|webp|mp4)", re.I)
RESPONSES_FILE = "uae-job-hunt/responses.csv"
EMAIL_OUTREACH_FILE = "outreach/email-outreach-events.csv"
EMAIL_CONTACTS_FILE = "outreach/email-outreach-contacts.csv"
RESPONSE_FIELDS = {"role_url", "response_status", "checked_at"}
RESPONSE_STATES = {"application_received", "assessment_invited", "assessment_completed", "interview_invited", "action_needed",
                   "in_progress", "not_this_time", "no_response", "unclear"}
RESPONSE_WITHOUT_EMAIL = {"no_response", "unclear"}
RESPONSE_ACTION_STATES = {"assessment_invited", "interview_invited", "action_needed"}
RESPONSE_DEADLINE = re.compile(
    r"\b(?:complete|finish|submit|respond|reply|schedule|book)\b[^.!?\n]{0,90}?\bwithin\s+"
    r"(\d{1,3}\s+(?:(?:business|calendar)\s+)?(?:days?|hours?|minutes?))\s+(?:of|after)\s+"
    r"(?:receiving\s+)?(?:this|the)\s+(?:email|message|notice)\b", re.I
)


def safe_url(raw):
    raw = (raw or "").strip()
    if any(c.isspace() or ord(c) < 32 or c == "\\" for c in raw):
        return ""
    try:
        url = urlsplit(raw)
        if url.scheme == "https" and url.hostname and not (url.username or url.password):
            return urlunsplit(url._replace(fragment=""))
    except ValueError:
        pass
    return ""


def is_linkedin(hostname):
    return hostname == "linkedin.com" or hostname.endswith(".linkedin.com")


def profile_url(raw):
    url = urlsplit(safe_url(raw))
    if is_linkedin(url.hostname or "") and re.fullmatch(r"/in/[\w%-]+/?", url.path):
        return f"https://www.linkedin.com{url.path.rstrip('/')}"
    return ""


def post_url(raw):
    url = urlsplit(safe_url(raw))
    if is_linkedin(url.hostname or "") and re.fullmatch(r"/(?:posts/[\w%-]+|feed/update/[\w:%-]+)/?", url.path):
        return f"https://www.linkedin.com{url.path}"
    return ""


def role_key(raw):
    url = urlsplit(safe_url(raw))
    host = url.hostname or ""
    if is_linkedin(host):
        match = re.fullmatch(r"/jobs/view/(?:[^/]*-)?(\d+)/?", url.path)
        if match:
            return f"linkedin:{match[1]}"
    if not host:
        return ""
    return urlunsplit(url._replace(netloc=url.netloc.lower(), path=url.path.rstrip("/"), fragment=""))


def read_rows(path, fields, allow_legacy=False):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        if not fields.issubset(reader.fieldnames or ()):
            raise ValueError(f"Unexpected headers in {path.name}")
        rows = []
        for row in reader:
            if None in row or any(row[field] is None for field in fields) or (
                not allow_legacy and None in row.values()
            ):
                raise ValueError(f"Unexpected field count in {path.name}:{reader.line_num}")
            if allow_legacy and all(row[field] == field for field in fields):
                continue
            rows.append({key: (value or "").strip() for key, value in row.items()})
        return rows


def approved_workspace_content(community, voice):
    events = [
        {key: row.get(key, "") for key in ("title", "stage", "city", "date", "summary")}
        for row in community
        if row["review_status"] == "approved" and row["title"] and row["city"]
        and row["stage"] in {"upcoming", "idea"}
    ]
    proposals = []
    versions = defaultdict(list)
    for row in voice:
        if row["review_status"] != "approved" or not row["title"] or row["format"] not in {"post", "image", "reel", "slot"}:
            continue
        proposal = {key: row.get(key, "") for key in ("title", "format", "caption", "media_alt", "caveat")}
        filename = row.get("media_file", "")
        media = urlsplit(safe_url(row.get("media_url")))
        extension = {"image": r"(?:png|jpe?g|webp)", "reel": "mp4"}.get(row["format"])
        if extension and VOICE_FILENAME.fullmatch(filename) and re.search(r"\." + extension + "$", filename, re.I):
            proposal["media_url"] = VOICE_PREFIX + filename
        elif (extension and media.netloc == "app.devin.ai" and not media.query
                and re.fullmatch(r"/attachments/[0-9a-f-]{36}/[a-z0-9_.%-]+\." + extension, media.path, re.I)):
            proposal["media_url"] = media.geturl()
        if row["format"] == "image" and row.get("media_files"):
            images = [name.strip() for name in row["media_files"].split("|")]
            if (2 <= len(images) <= 3 and len(set(images)) == len(images)
                    and all(PROOF_FILENAME.fullmatch(name) for name in images)):
                alts = [alt.strip() for alt in row.get("media_alts", "").split("|")]
                proposal["media_url"] = VOICE_PREFIX + images[0]
                proposal["images"] = [
                    {"url": VOICE_PREFIX + name, "alt": alts[i] if len(alts) == len(images) and alts[i]
                     else f"{row['title']} — image {i + 1} of {len(images)}"}
                    for i, name in enumerate(images)
                ]
        if row.get("revision"):
            proposal["revision"] = row["revision"]
        proposal["id"] = sha256(json.dumps(proposal, sort_keys=True).encode()).hexdigest()[:24]
        proposal["approval_ready"] = proposal["format"] != "slot" and bool(proposal["caption"].strip())
        poster = row.get("poster_file", "")
        if proposal.get("media_url", "").startswith(VOICE_PREFIX) and row["format"] == "reel" and PROOF_FILENAME.fullmatch(poster):
            proposal["poster_url"] = VOICE_PREFIX + poster
        if row.get("superseded") == "yes":
            versions[(row["format"], row["title"])].append(proposal)
        else:
            proposals.append(proposal)
    for proposal in proposals:
        previous = [old for old in versions[(proposal["format"], proposal["title"])] if old["id"] != proposal["id"]]
        if previous:
            proposal["previous_versions"] = previous
    return {"community": events, "voice": proposals}


PRIVATE_DRAFT_LINE = re.compile(r"(?im)^[ \t]*(?:internal(?: note)?|reporting.line(?: status)?|note to (?:self|reviewer)|(?:do not|don't) (?:send|copy)|confirm before applying)\b[^\n]*")


def copy_parts(value):
    notes = PRIVATE_DRAFT_LINE.findall(value)
    value = PRIVATE_DRAFT_LINE.sub("", value).strip()
    trailing = re.search(r"(?<=[.!?])\s+(\[(?:confirm|verify|check|internal)\b[^\[\]]*\])\.?$", value, re.I)
    if trailing:
        notes.append(trailing[1][1:-1])
        value = value[:trailing.start()].strip()
    if "[" in value or "]" in value:
        notes.insert(0, value)
        value = ""
    return value, "\n".join(n.strip() for n in notes if n.strip())


def token(value):
    return re.sub(r"[^a-z0-9]+", "_", value.casefold()).strip("_")


def roles_data(rows, applications, linkedin_prep=(), eligibility=(), handoffs=()):
    ineligible = {role_key(row["role_url"]): row["reason"] for row in eligibility if row["reason"]}
    handoff_by_role = {role_key(row["role_url"]): row for row in handoffs}
    outcomes = {}
    for row in applications:
        key = role_key(row.get("role_url") or row.get("role url") or row.get("url"))
        if key:
            outcomes[key] = row
    prep = {}
    for row in linkedin_prep:
        key = role_key(row["role_url"])
        question = row["question"]
        if key and question:
            answer, note = copy_parts(row.get("suggested_answer", ""))
            note = "\n".join(filter(None, (note, row.get("prep_note"))))
            prep.setdefault(key, {})[question.casefold()] = {
                "question": question,
                "answer": answer,
                "confirmed": token(row.get("question_status", "")) == "confirmed",
                **({"prep_note": note} if note else {}),
            }

    results = {}
    for row in rows:
        url = safe_url(row.get("url"))
        key = role_key(url)
        if not key or not row.get("title"):
            continue
        outcome = outcomes.get(key, {})
        channel = token(outcome.get("apply_channel", ""))
        employer_url = safe_url(outcome.get("employer_url") or row.get("employer_url"))
        if employer_url and is_linkedin(urlsplit(employer_url).hostname or ""):
            employer_url = ""
        apply_url = employer_url or safe_url(outcome.get("apply_url") or row.get("apply_url"))
        linkedin_post = is_linkedin(urlsplit(url).hostname or "")
        route = CHANNELS.get(channel, "check" if linkedin_post else "external")
        verified = token(outcome.get("route_verified", ""))
        if route == "linkedin" and (
            verified in {"no", "false", "unverified", "not_checked"}
            or (not verified and re.search(r"not (?:yet )?(?:checked|verified|confirmed)|unverified",
                                           outcome.get("notes", ""), re.IGNORECASE))
        ):
            route = "check"
        if route == "check" and apply_url and not is_linkedin(urlsplit(apply_url).hostname or ""):
            route = "external"
        source = row.get("source", "")
        if route == "external" and not linkedin_post and source.casefold() in {
            "employer careers", "workable (employer)"
        }:
            employer_url = employer_url or url
        if route == "external" and linkedin_post and not apply_url:
            action_url = url
            action_label = "Open LinkedIn listing"
        else:
            action_url = employer_url or apply_url or url
            action_label = {
                "linkedin": "Apply on LinkedIn",
                "external": "Open application destination" if apply_url else "View source listing",
                "check": "Check on LinkedIn",
            }[route]
            if route == "external" and employer_url:
                action_label = "Open employer listing"
        status = token(outcome.get("status", ""))
        if route == "external" and status == "listed_for_fahad":
            status = "needs_route_review"
        linkedin_url = action_url if is_linkedin(urlsplit(action_url).hostname or "") else ""
        if route == "linkedin" and not linkedin_url:
            route = "check"
        if route == "check" and not linkedin_url:
            action_label = "View source listing"
        if key in ineligible:
            action_label, action_url = "View listing", url
        handoff = handoff_by_role.get(key, {})
        unresolved = status in {"blocked", "needs_login", "pending"} and not outcome.get("submitted_at") and key not in ineligible
        next_actor = token(handoff.get("next_actor") or "fahad")
        handoff_details = {
            "reason": audit_text(handoff["reason"]),
            "next_step": audit_text(handoff["next_step"]),
        } if unresolved and handoff.get("reason") and handoff.get("next_step") else None
        if handoff_details:
            if handoff.get("completed_work"):
                handoff_details["completed_work"] = audit_text(handoff["completed_work"])
            form_url = urlsplit(safe_url(handoff.get("form_url")))
            if next_actor == "fahad" and form_url.netloc and not form_url.query and form_url.netloc == urlsplit(employer_url).netloc:
                handoff_details["form_url"] = form_url.geturl()
        results[key] = {
            "id": key, "title": row["title"], "company": row.get("company", ""),
            "location": row.get("location", ""), "posted": row.get("posted", ""),
            "source": source, "fit": row.get("seniority_fit", "").lower(),
            "route": route, "status": status, "apply_channel": channel, "submitted_at": outcome.get("submitted_at", ""),
            "url": action_url, "listing_url": url, "action_label": action_label,
            "employer_url": employer_url, "result_summary": audit_text(outcome.get("result_summary", "")),
            "screening_questions": audit_text(outcome.get("screening_questions", "")),
            "ineligible_reason": ineligible.get(key, ""),
            "owner_action": handoff_details if next_actor == "fahad" else None,
            "bot_follow_up": handoff_details if next_actor == "job_hunter" else None,
            "linkedin_url": linkedin_url if route in {"linkedin", "check"} else "",
            "questions": list(prep.get(key, {}).values()) if route in {"linkedin", "check"} else [],
        }
    return sorted(results.values(), key=lambda r: (
        r["posted"][:10] if re.match(r"\d{4}-\d{2}-\d{2}", r["posted"]) else "",
        {"strong": 2, "ok": 1, "stretch": 0}.get(r["fit"], -1),
    ), reverse=True)


def contact_data(people, outreach):
    statuses = {}
    for row in outreach:
        name = row["person"].casefold()
        company = row.get("company", "").casefold()
        role = row.get("related_role", "")
        state = token(row.get("status(drafted/sent/replied/call/no_reply)") or row.get("status", ""))
        statuses[(name, company, role.casefold())] = state

    contacts = {}
    missing = set()
    for row in [*people, *outreach]:
        name = row["person"]
        if name.casefold() in UNNAMED:
            continue
        company = row.get("company", "")
        identity = (name.casefold(), company.casefold())
        url = profile_url(row["linkedin_url"]) or profile_url(row.get("source_url"))
        if not url:
            missing.add(identity)
            continue
        contact_type = CONTACT_TYPES.get(token(row.get("type") or row.get("type(hiring_mgr/cfo_mentor/recruiter)", "")))
        contact = contacts.setdefault((url.casefold(), company.casefold()), {
            "name": name, "company": company, "title": row.get("title", ""), "url": url,
            "type": "Contact", "priority": False,
            "inactive": False, "roles": {},
        })
        if re.search(r"\bPRIORITY\b", row.get("notes") or "", re.I):
            contact["priority"] = True
        if contact_type:
            contact["type"] = contact_type
        if not contact["title"]:
            contact["title"] = row.get("title", "")
        role = row.get("role") or row.get("related_role", "")
        state = statuses.get((*identity, role.casefold()), "")
        if role:
            contact["roles"][role] = state
        if row.get("title", "").casefold().startswith("former "):
            contact["inactive"] = True
            contact["title"] = row["title"]
        if not role and state:
            contact["status"] = state

    for contact in contacts.values():
        states = set(contact["roles"].values()) - {""}
        contact["inactive"] = contact["inactive"] or (
            (states == {"not_pursuing"} and all(contact["roles"].values()))
            or contact.get("status") == "not_pursuing"
        )
        contact["roles"] = [{"title": role, "status": status} for role, status in contact["roles"].items()]
        missing.discard((contact["name"].casefold(), contact["company"].casefold()))
    return sorted(contacts.values(), key=lambda c: (c["inactive"], not c["priority"], c["company"].casefold(), c["name"].casefold())), len(missing)


def label_key(value):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", value).casefold()))


def draft_text(value):
    value = re.sub(r"(?m)^(Hi [^\n—]+?)\s+—\s+", r"\1,\n", value)
    return re.sub(r"[ \t]*—[ \t]*", ". ", value)


def short_note(value):
    note = " ".join(value.split())
    note = re.sub(r"^(Hi [^,]+, )(For|In|On|When|With|A|To|The|At)\b", lambda m: m[1] + m[2].lower(), note)
    if len(note.encode("utf-16-le")) <= 400:
        return note
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z])", note)
    candidates = [" ".join(sentences[:end]) for end in range(1, len(sentences))]
    return next((text for text in reversed(candidates) if len(text.encode("utf-16-le")) <= 400 and len(text) >= 30), "")


def role_outreach(roles, contacts, outreach):
    by_id = {role["id"]: role for role in roles}
    by_label = defaultdict(list)
    for role in roles:
        role["outreach_drafts"] = []
        by_label[(label_key(role["company"]), label_key(role["title"]))].append(role)
    profiles = defaultdict(set)
    contact_types = {}
    linkedin_drafts = {}
    for contact in contacts:
        if not contact["inactive"]:
            company = label_key(contact["company"])
            profiles[(company, label_key(contact["name"]))].add(contact["url"])
            contact_types[(company, contact["url"].casefold())] = contact["type"]

    for row in outreach:
        state = token(row.get("status(drafted/sent/replied/call/no_reply)") or row.get("status", ""))
        if state == "not_pursuing":
            continue
        if row.get("title", "").casefold().startswith("former "):
            continue
        parts = {key: copy_parts(row.get(key, "")) for key in (
            "connection_note", "linkedin_note", "linkedin_message", "post_accept_message", "email_subject", "email_body"
        )}
        fields = {key: draft_text(value) for key, (value, _) in parts.items()}
        review = list(dict.fromkeys(note for key, (_, note) in parts.items()
                                    if note and not key.startswith("email_")))
        company = label_key(row.get("company", ""))
        candidates = by_label.get((company, label_key(row.get("related_role", ""))), [])
        role = by_id.get(role_key(row.get("role_url")))
        if role is None and len(candidates) == 1:
            role = candidates[0]
        if role is None or role["ineligible_reason"]:
            continue
        named = row["person"].casefold() not in UNNAMED
        if not named and not any(fields.values()) and not review:
            continue
        url = profile_url(row["linkedin_url"])
        if named and not url:
            matches = profiles.get((company, label_key(row["person"])), ())
            if len(matches) == 1:
                url = next(iter(matches))
        referral = token(row.get("type") or row.get("type(hiring_mgr/cfo_mentor/recruiter)", "")) == "referrer"
        if named and not url and not referral:
            continue
        if named and (fields["linkedin_note"] or fields["post_accept_message"]):
            existing = linkedin_drafts.setdefault(url, {})
            note = short_note(fields["linkedin_note"]) if fields["post_accept_message"] else ""
            if note and not existing.get("connection_note"):
                existing["connection_note"] = note
            if fields["post_accept_message"] and not existing.get("linkedin_message"):
                existing["linkedin_message"] = fields["post_accept_message"]
        role["outreach_drafts"].append({
            "linkedin_message": fields["linkedin_message"] or (
                fields["linkedin_note"] if not fields["post_accept_message"] else ""
            ),
            "email_subject": fields["email_subject"],
            "email_body": fields["email_body"],
            **({"review_fragments": review} if review else {}),
            "reporting_line_status": {
                "confirmed": "Confirmed", "unconfirmed": "Unconfirmed",
            }.get(token(row.get("reporting_line_status", "")), ""),
            "connection_note": short_note(fields["connection_note"] or fields["linkedin_note"]) if named else "",
            "name": row["person"] if named else "",
            "title": row.get("title", "") if named else "",
            "url": url if named else "",
            "status": state,
            **({"contact_type": "Referral"} if referral else {}),
        })
    for person in contacts:
        if person["inactive"]:
            continue
        for related in person["roles"]:
            candidates = by_label[(label_key(person["company"]), label_key(related["title"]))]
            if related["status"] == "not_pursuing" or len(candidates) != 1:
                continue
            role = candidates[0]
            if role["ineligible_reason"]:
                continue
            if not any(draft["url"] == person["url"] for draft in role["outreach_drafts"]):
                role["outreach_drafts"].append({
                    "name": person["name"], "title": person["title"], "url": person["url"],
                    "status": related["status"],
                })
    for role in roles:
        drafts = []
        by_profile = {}
        for draft in role["outreach_drafts"]:
            profile = draft["url"].casefold()
            existing = by_profile.get(profile)
            if existing:
                existing.update({key: value for key, value in draft.items() if value and not existing.get(key)})
                if draft.get("review_fragments"):
                    existing["review_fragments"] = list(dict.fromkeys(existing["review_fragments"] + draft["review_fragments"]))
                continue
            if profile:
                by_profile[profile] = draft
            drafts.append(draft)
        for draft in drafts:
            draft.update(linkedin_drafts.get(draft["url"], {}))
            if draft["url"]:
                draft["contact_type"] = contact_types.get(
                    (label_key(role["company"]), draft["url"].casefold()), "Contact")
        role["outreach_drafts"] = sorted(drafts, key=lambda draft: (
            not draft["name"], draft.get("contact_type") != "Hiring manager"))


def audit_text(value):
    value = re.sub(r"\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b", "[email redacted]", value)
    value = re.sub(r"\b784[- ]?\d{4}[- ]?\d{7}[- ]?\d\b", "[ID redacted]", value)
    value = re.sub(
        r"(?i)(\b(?:password|otp|passcode|passport number|emirates id)\s*[:=]\s*)[^\s,;]+",
        r"\1[redacted]", value,
    )
    return re.sub(
        r"(?i)https?://[^\s<>()]*[?&](?:token|code|key|secret|password)=[^\s<>()]+",
        "[private link redacted]", value,
    )


def audit_time(event):
    try:
        value = event["at"]
        stamp = datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
        return stamp.replace(tzinfo=timezone.utc) if stamp.tzinfo is None else stamp
    except ValueError:
        return datetime.min.replace(tzinfo=timezone.utc)


PRIVATE_ANSWER = re.compile(
    r"\b(?:password|otp|passcode|national id|emirates id|passport|birth|born|dob|phone|mobile|"
    r"e[- ]?mail|address|postal code|zip code|marital|gender|disability|"
    r"accommodation|adjustments|preferred name|legal name|first name|last name|given name|family name|"
    r"full name|middle name|surname|resume|résumé|cv|attachment|additional files|"
    r"p\.?\s*o\.?\s+box|home location|dependents)\b"
    r"|^(?:name|link\s*\d*|upload cover letter)\b"
    r"|^title[\s:?.]*$|\b(?:city or town) do you live in\b",
    re.I,
)
PRIVATE_ANSWER_FILE = re.compile(r"\.(?:pdf|docx?|rtf|odt)(?:[\s,;)'\"]|$)", re.I)
PRIVATE_ANSWER_URL = re.compile(r"(?:https?://|www\.)\S+", re.I)
PUBLIC_PROFILE_URL = re.compile(
    r"^(?:https?://)?(?:www\.)?(?:fahadtahir\.me|linkedin\.com/in/fahadtahiruae)/?$",
    re.I,
)


def shareable_answer(question, answer):
    if PRIVATE_ANSWER.search(question) or PRIVATE_ANSWER_FILE.search(answer):
        return False
    for match in PRIVATE_ANSWER_URL.finditer(answer):
        if not PUBLIC_PROFILE_URL.match(match.group(0).rstrip(".,;)'\">]")):
            return False
    return True


def reviewable_answer(row, role):
    question = row.get("question", "")
    answer = row.get("answer_given", "")
    if (role and token(row.get("answer_visibility", "")) == "reviewed_shareable"
            and question and answer and shareable_answer(question, answer)):
        return {"question": audit_text(question), "answer": audit_text(answer)}
    return None


def evidence_keys(raw):
    key = role_key(raw)
    yield key
    url = urlsplit(key)
    if url.hostname in {"amazon.jobs", "www.amazon.jobs"}:
        match = re.fullmatch(r"/[a-zA-Z-]+/jobs/(\d+)(?:/[^/]*)?/?", url.path)
        if match:
            yield f"amazon:{match[1]}"


def evidence_role_lookup(roles):
    source_ids = {role["id"] for role in roles}
    aliases = defaultdict(set)
    for role in roles:
        for url in (role["listing_url"], role["employer_url"]):
            for key in evidence_keys(url):
                if key and key not in source_ids:
                    aliases[key].add(role["id"])
    lookup = {key: next(iter(ids)) for key, ids in aliases.items() if len(ids) == 1}
    lookup.update((key, key) for key in source_ids)

    def key_for(raw):
        return next((lookup[key] for key in evidence_keys(raw) if key in lookup), role_key(raw))

    return key_for


def submitted_answers(roles, rows):
    by_role = defaultdict(dict)
    key_for = evidence_role_lookup(roles)
    for row in rows:
        key, question = key_for(row["role_url"]), row["question"].strip()
        given = row["answer_entered"].strip()
        if not key or not question or not shareable_answer(question, given):
            continue
        answer = audit_text(given) if token(given) not in {"", "not_recoverable"} and row["recovered_from"].strip() else ""
        field = question.casefold()
        if answer or field not in by_role[key]:
            by_role[key][field] = {"question": audit_text(question), "answer": answer}
    for role in roles:
        has_submission = role["status"] in {"submitted", "applied"} or role["submitted_at"]
        role["submitted_answers"] = list(by_role[role["id"]].values()) if has_submission else []


def gmail_message_url(raw):
    url = urlsplit(safe_url(raw))
    if url.netloc == "mail.google.com" and re.fullmatch(r"/mail/(?:u/\d+/)?", url.path) and not url.query:
        fragment = urlsplit(raw).fragment
        if re.fullmatch(r"(?:all|inbox)/[A-Za-z0-9]+", fragment):
            return urlunsplit(url._replace(fragment=fragment))
    return ""


def response_action(row, status, excerpt, summary):
    raw = row.get("action_required", "").strip()
    if status not in RESPONSE_ACTION_STATES and token(raw) not in {"true", "yes"}:
        return {}
    if token(raw) in {"", "yes", "true", "no", "false", "none", "n/a"}:
        next_step = summary
    else:
        next_step = audit_text(raw)[:400]
    intervals = {" ".join(match.lower().split()) for match in RESPONSE_DEADLINE.findall(excerpt)}
    if len(intervals) != 1:
        return {"next_step": next_step}
    interval = intervals.pop()
    deadline = {"deadline": f"Within {interval} of receiving the email"}
    amount, *words = interval.split()
    email_at = row.get("email_date", "")
    if "business" not in words and "T" in email_at and re.search(r"(?:Z|[+-]\d{2}:\d{2})\Z", email_at):
        received = audit_time({"at": email_at})
        if received != datetime.min.replace(tzinfo=timezone.utc):
            unit = words[-1].rstrip("s") + "s"
            try:
                deadline["deadline_at"] = (received.astimezone(timezone.utc) + timedelta(**{unit: int(amount)})).isoformat()
            except OverflowError:
                pass
    return {"next_step": next_step, **deadline}


def application_responses(roles, rows, events):
    marked_applied = {}
    for event in events:
        if event.get("step") == "easy_apply":
            marked_applied[event["role_id"]] = event["checked"]
    applied = [role for role in roles if role["status"] in {"submitted", "applied"} or role["submitted_at"]
               or marked_applied.get(role["id"])]
    ids = {role["id"] for role in applied}
    key_for = evidence_role_lookup(roles)
    minimum = datetime.min.replace(tzinfo=timezone.utc)
    latest = {}
    last_check = ""
    for row in rows:
        key = key_for(row["role_url"])
        status = token(row["response_status"])
        checked = audit_time({"at": row["checked_at"]})
        received = audit_time({"at": row.get("email_date", "")})
        gmail_url = gmail_message_url(row.get("gmail_url", ""))
        subject = audit_text(row.get("email_subject", ""))[:250]
        excerpt = audit_text(row.get("email_excerpt", ""))[:1600]
        summary = audit_text(row.get("response_summary", ""))[:400]
        if key not in ids or status not in RESPONSE_STATES or checked == minimum:
            continue
        has_email = status not in RESPONSE_WITHOUT_EMAIL
        if has_email and (received == minimum or not (gmail_url or (subject and excerpt))):
            continue
        if checked > audit_time({"at": last_check}):
            last_check = row["checked_at"]
        # A later scan with no new match must not erase a verified response.
        order = (received if has_email else minimum, checked)
        if key in latest and order <= latest[key][0]:
            continue
        stage = audit_text(row.get("stage", "")).strip()
        stage_data = {"stage": stage} if stage in {"Applied", "Assessment", "Interview", "Offer", "Closed"} else {}
        stage_at = audit_time({"at": row.get("stage_datetime", "")})
        if stage_data and stage_at != minimum:
            stage_data["stage_at"] = row["stage_datetime"]
        latest[key] = (order, {"status": status, **stage_data,
                               **({"at": row["email_date"], "subject": subject, "excerpt": excerpt,
                                   "sender": audit_text(row.get("email_from", ""))[:200], "gmail_url": gmail_url,
                                   "summary": summary, **response_action(row, status, excerpt, summary)}
                                  if has_email else {})})
    applied.sort(key=lambda r: (latest.get(r["id"], ((minimum, minimum), {}))[0][0],
                                r["submitted_at"], r["id"]), reverse=True)
    return {"state": "ready", "checked_at": last_check, "roles": [
        {field: role[field] for field in ("id", "company", "title")} | latest.get(role["id"], (None, {"status": "not_checked"}))[1]
        for role in applied
    ]}


def response_statuses(snapshot):
    visible = {"id", "company", "title", "status", "at", "deadline", "deadline_at", "stage", "stage_at"}
    return {"state": snapshot["state"], "checked_at": snapshot["checked_at"], "email_evidence_hidden": True, "roles": [
        {key: value for key, value in role.items() if key in visible} for role in snapshot["roles"]
    ]}


def application_audit(roles, rows, directory):
    by_id = {role["id"]: role for role in roles}
    key_for = evidence_role_lookup(roles)
    portal_roles = defaultdict(list)
    by_event = {}
    for role in roles:
        role["audit"] = []
        portal_roles[label_key(role["company"])].append(role)
    for row in rows:
        key = key_for(row["role_url"])
        role = by_id.get(key)
        event = {
            "at": row["at"], "step": row["step"], "company": row["company"],
            "role_id": role["id"] if role else "",
            "text": audit_text(row["site_said"]), "title": role["title"] if role else "",
            "proof": image_ref(row, directory),
            "form_answer": reviewable_answer(row, role),
        }
        identity = (key, event["company"], event["step"], event["at"], event["text"], row.get("question", ""))
        if identity in by_event:
            previous = by_event[identity]
            previous["proof"] = previous["proof"] or event["proof"]
            previous["form_answer"] = previous["form_answer"] or event["form_answer"]
            continue
        by_event[identity] = event
        if role:
            role["audit"].append(event)
        elif not key and "portal" in row["step"].casefold():
            for candidate in portal_roles.get(label_key(row["company"]), ()):
                candidate["audit"].append(event)
    for role in roles:
        role["audit"].sort(key=audit_time)
    return sorted(by_event.values(), key=audit_time, reverse=True)


def linkedin_acceptance_rows(rows):
    accepted = {}
    minimum = datetime.min.replace(tzinfo=timezone.utc)
    for row in rows:
        profile = profile_url(row.get("linkedin_url"))
        at = audit_time({"at": row.get("accepted_at", "")})
        link = gmail_message_url(row.get("email_link", "")) or safe_url(row.get("email_link"))
        if not profile or at == minimum:
            continue
        current = {
            "person": audit_text(row.get("person", ""))[:160],
            "linkedin_url": profile,
            "accepted_at": at.isoformat(),
            "email_link": link,
        }
        key = profile.casefold()
        if key not in accepted or accepted[key]["accepted_at"] < current["accepted_at"]:
            accepted[key] = current
    return sorted(accepted.values(), key=lambda row: row["accepted_at"], reverse=True)


def contact_email_rows(rows):
    result = []
    minimum = datetime.min.replace(tzinfo=timezone.utc)
    for row in rows:
        person = audit_text(row.get("person", ""))[:160]
        email = row.get("email", "").strip()
        if not person or not email:
            continue
        result.append({
            "person": person, "email": email,
            "emailed_at": row.get("emailed_at", "") if audit_time({"at": row.get("emailed_at", "")}) != minimum else "",
            "replied_at": row.get("replied_at", "") if audit_time({"at": row.get("replied_at", "")}) != minimum else "",
            "email_link": gmail_message_url(row.get("email_link", "")) or safe_url(row.get("email_link")),
        })
    return result


def sensitive_proof_name(name):
    return bool({"password", "passcode", "otp", "credential", "credentials"} & set(token(unquote(name)).split("_")))


def image_ref(row, directory):
    filename = (row.get("screenshot_path") or row.get("screenshot_file") or "")
    filename = filename.removeprefix("uae-job-hunt/").removeprefix("confirmations/")
    if sensitive_proof_name(filename):
        return ""
    if PROOF_FILENAME.fullmatch(filename):
        return PROOF_PREFIX + filename
    url = urlsplit(safe_url(row.get("screenshot_url")))
    if (url.netloc == "app.devin.ai" and not url.query
            and re.fullmatch(r"/attachments/[0-9a-f-]{36}/[^/]+\.(?:png|jpe?g|webp)", url.path, re.I)):
        name = url.path.rsplit("/", 1)[-1]
        if sensitive_proof_name(name):
            return ""
        local = directory / name
        has_local_copy = PROOF_FILENAME.fullmatch(name) and local.is_file() and not local.is_symlink()
        return PROOF_PREFIX + name if has_local_copy else url.geturl()
    return ""


def application_proof(roles, rows, directory):
    urls = defaultdict(dict)
    key_for = evidence_role_lookup(roles)
    for row in rows:
        url = image_ref(row, directory)
        if url:
            urls[key_for(row["role_url"])][url] = None
    for role in roles:
        role["proof"] = list(urls[role["id"]])


class Store:
    def __init__(self, root, voice_source=None):
        self.root = root
        self.voice_source = voice_source
        self.signature = None
        self.payload = None
        self.lock = Lock()

    def read(self):
        with self.lock:
            try:
                stats = {}
                paths = {name: self.root / relative for name, (relative, _) in FILES.items() if name != "voice"}
                if self.voice_source:
                    paths["voice"] = self.voice_source
                for name, path in paths.items():
                    try:
                        stats[name] = path.stat()
                    except FileNotFoundError:
                        if name not in OPTIONAL_FILES:
                            raise
                signature = tuple(
                    (key, stat.st_ino, stat.st_mtime_ns, stat.st_size) for key, stat in stats.items()
                )
                directory = self.root / "uae-job-hunt" / "confirmations"
                if directory.is_dir():
                    signature += (("confirmations", directory.stat().st_mtime_ns),)
                if signature != self.signature:
                    rows = {
                        name: read_rows(paths[name], fields, allow_legacy=name == "audit") if name in stats else []
                        for name, (_, fields) in FILES.items()
                    }
                    roles = roles_data(rows["roles"], rows["applications"], rows["linkedin_prep"],
                                       rows["eligibility"], rows["handoffs"])
                    contacts, missing = contact_data(rows["people"], rows["outreach"])
                    outreach_rows = []
                    for row in rows["outreach"]:
                        related = [part.strip() for part in row.get("related_role", "").split(";") if part.strip()]
                        if len(related) <= 1:
                            outreach_rows.append(row)
                        else:
                            outreach_rows.extend({**row, "related_role": title} for title in related)
                    role_outreach(roles, contacts, outreach_rows)
                    application_proof(roles, rows["proof"], directory)
                    submitted_answers(roles, rows["submitted_answers"])
                    self.payload = {
                        "roles": roles, "contacts": contacts, "missing_profiles": missing,
                        "audit_log": application_audit(roles, rows["audit"], directory),
                        "linkedin_acceptances": linkedin_acceptance_rows(rows["linkedin_acceptances"]),
                        "contact_emails": contact_email_rows(rows["contact_emails"]),
                        "application_responses": application_responses(roles, rows["responses"], []),
                        "workspace": approved_workspace_content(rows["community"], rows["voice"]),
                        "source_synced_at": datetime.fromtimestamp(
                            max(stat.st_mtime for stat in stats.values()), timezone.utc
                        ).isoformat(),
                    }
                    self.signature = signature
            except (OSError, ValueError, csv.Error):
                if self.payload is None:
                    raise
                return {**self.payload, "stale": True}
            return self.payload

    def proof_image(self, path):
        filename = path.removeprefix(PROOF_PREFIX)
        if not PROOF_FILENAME.fullmatch(filename) or sensitive_proof_name(filename):
            raise FileNotFoundError
        payload = self.read()
        if not (any(path in role["proof"] for role in payload["roles"])
                or any(path == event["proof"] for event in payload["audit_log"])):
            raise FileNotFoundError
        directory = self.root / "uae-job-hunt" / "confirmations"
        image = directory / filename
        if directory.is_symlink() or image.is_symlink():
            raise FileNotFoundError
        with image.open("rb") as stream:
            body = stream.read(8 * 1024 * 1024 + 1)
        if len(body) > 8 * 1024 * 1024:
            raise ValueError
        kind = mimetypes.guess_type(filename)[0]
        if not (
            (kind == "image/png" and body.startswith(b"\x89PNG\r\n\x1a\n"))
            or (kind == "image/jpeg" and body.startswith(b"\xff\xd8\xff"))
            or (kind == "image/webp" and body.startswith(b"RIFF") and body[8:12] == b"WEBP")
        ):
            raise ValueError
        return kind, body

    def voice_media(self, path):
        filename = path.removeprefix(VOICE_PREFIX)
        if not self.voice_source or not VOICE_FILENAME.fullmatch(filename):
            raise FileNotFoundError
        if not any(path in (version.get("media_url"), version.get("poster_url"))
                   or any(path == image["url"] for image in version.get("images", ()))
                   for entry in self.read()["workspace"]["voice"]
                   for version in (entry, *entry.get("previous_versions", ()))):
            raise FileNotFoundError
        directory = self.voice_source.parent / "media"
        media = directory / filename
        if directory.is_symlink() or media.is_symlink() or not media.is_file():
            raise FileNotFoundError
        kind = mimetypes.guess_type(filename)[0]
        with media.open("rb") as stream:
            body = stream.read((50 if kind == "video/mp4" else 10) * 1024 * 1024 + 1)
        if len(body) > (50 if kind == "video/mp4" else 10) * 1024 * 1024 or not (
            (kind == "video/mp4" and body[4:8] == b"ftyp")
            or (kind == "image/png" and body.startswith(b"\x89PNG\r\n\x1a\n"))
            or (kind == "image/jpeg" and body.startswith(b"\xff\xd8\xff"))
            or (kind == "image/webp" and body.startswith(b"RIFF") and body[8:12] == b"WEBP")
        ):
            raise ValueError
        return kind, body


def video_range(request, length):
    match = re.fullmatch(r"bytes=(\d{0,18})-(\d{0,18})", request)
    if not match or not any(match.groups()):
        return None
    first, last = match.groups()
    if not first:
        count = int(last)
        return (max(0, length - count), length - 1) if count else None
    start = int(first)
    end = min(int(last), length - 1) if last else length - 1
    return (start, end) if start <= end else None


voice_source = os.environ.get("WORKSPACE_PRIVATE_VOICE_DATA")
store = Store(
    Path(os.environ.get("JOB_HUNTER_DATA", str(Path.home() / "memory/job_8771e2/files"))),
    Path(voice_source) if voice_source else None,
)
progress = Progress(Path(os.environ.get(
    "JOB_HUNTER_PROGRESS", str(Path.home() / ".local/share/job-hunter/progress.sqlite3")
)))
community = Community(os.environ.get("WORKSPACE_PRIVATE_COMMUNITY_DATA"), Path(os.environ.get(
    "WORKSPACE_COMMUNITY_PROGRESS", str(Path.home() / ".local/share/job-hunter/community.sqlite3")
)))
email_outreach = EmailOutreach(Path(os.environ.get(
    "WORKSPACE_EMAIL_OUTREACH_DB", str(Path.home() / ".local/share/job-hunter/email-outreach.sqlite3")
)))
screenshot_uploads = ScreenshotUploads(os.environ.get(
    "JOB_HUNTER_SCREENSHOT_UPLOADS", str(Path.home() / ".local/share/job-hunter/screenshot-uploads.sqlite3")
))


def is_workspace_write(environ):
    # Devin Apps preview/proxy traffic can be same-site rather than same-origin even
    # though the request is still made by the workspace page itself.
    site = environ.get("HTTP_SEC_FETCH_SITE", "same-origin")
    content_type = environ.get("CONTENT_TYPE", "").split(";")[0]
    allowed = content_type == "application/json" or (
        environ.get("PATH_INFO") == "/api/screenshot-uploads" and content_type == "multipart/form-data"
    )
    return allowed and site in {"same-origin", "same-site"}


def read_json_request(environ):
    length = int(environ.get("CONTENT_LENGTH") or "0")
    if not 0 < length <= 4096:
        raise ValueError
    return json.loads(environ["wsgi.input"].read(length))


class NoWebhookRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def wake_private_relay(setting, event):
    config = os.environ.get(setting)
    if not config:
        return
    try:
        path = Path(config)
        if path.is_symlink() or path.stat().st_mode & 0o077:
            raise ValueError
        value = json.loads(path.read_text(encoding="utf-8"))
        url, secret = value["url"], value["secret"]
        if not isinstance(url, str) or not isinstance(secret, str) or not secret.isascii() or not secret.isprintable() or not secret.strip():
            raise ValueError
        target = urlsplit(url)
        if (target.scheme != "https" or not target.hostname or not target.hostname.endswith(".devin.ai")
                or target.port not in (None, 443) or target.username or target.password or target.query or target.fragment):
            raise ValueError
        request = Request(url, data=json.dumps({"event": event}).encode(), headers={
            "Content-Type": "application/json", "X-Webhook-Secret": secret,
        })
        with build_opener(NoWebhookRedirect()).open(request, timeout=3):
            pass
    except (KeyError, OSError, TypeError, ValueError):
        logging.getLogger(__name__).warning("Request saved; private relay wake failed (%s).", event)


def wake_voice_relay():
    wake_private_relay("WORKSPACE_VOICE_RELAY_CONFIG", "voice_request_pending")


def unverified_outreach_addresses(rows, contacts):
    active = {(row["url"], row["company"].casefold()) for row in contacts if not row["inactive"]}
    entries = set()
    for row in rows:
        profile, company = profile_url(row["linkedin_url"]), row.get("company", "")
        verdict = token(row.get("email_verified", ""))
        if (profile, company.casefold()) not in active or not (
                verdict in {"no", "false", "unverified", "not_verified"} or verdict.startswith("unverified_")):
            continue
        try:
            entries.add((profile, company, work_email(row.get("email"))))
        except ValueError:
            continue
    return [{"linkedin_url": profile, "company": company, "email": address}
            for profile, company, address in sorted(entries)]


def read_data_sync_request(environ):
    length = int(environ.get("CONTENT_LENGTH") or "0")
    if not 0 < length <= MAX_SYNC_REQUEST:
        raise ValueError
    data = json.loads(environ["wsgi.input"].read(length))
    if not isinstance(data, dict) or set(data) != {"files"} or not isinstance(data["files"], dict):
        raise ValueError
    return data["files"]


def valid_csv_field(field):
    return isinstance(field, str) and 0 < len(field) <= 160 and "\x00" not in field and "\r" not in field and "\n" not in field


def validated_sync_rows(relative, item):
    required = SYNC_FILES.get(relative)
    if required is None or not isinstance(item, dict) or set(item) != {"fields", "rows"}:
        raise ValueError
    fields, rows = item["fields"], item["rows"]
    if (not isinstance(fields, list) or not 0 < len(fields) <= 60 or len(set(fields)) != len(fields)
            or not all(valid_csv_field(field) for field in fields) or not required.issubset(fields)
            or not isinstance(rows, list) or len(rows) > 10000):
        raise ValueError
    clean = []
    for row in rows:
        if not isinstance(row, dict) or any(key not in fields for key in row):
            raise ValueError
        clean_row = {}
        for field in fields:
            value = row.get(field, "")
            if value is None:
                value = ""
            if not isinstance(value, str) or len(value) > 20000 or "\x00" in value:
                raise ValueError
            clean_row[field] = value
        clean.append(clean_row)
    return fields, clean


def write_data_sync(environ):
    if not is_workspace_write(environ):
        return "403 Forbidden", b'{"error":"Data can only be synced from the workspace."}'
    temporary = []
    try:
        files = read_data_sync_request(environ)
        if not files or len(files) > len(SYNC_FILES):
            raise ValueError
        prepared = []
        for relative, item in files.items():
            fields, rows = validated_sync_rows(relative, item)
            path = store.root / relative
            path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            fd, name = tempfile.mkstemp(prefix=path.name + ".", dir=path.parent)
            temporary.append(name)
            with os.fdopen(fd, "w", encoding="utf-8", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore", lineterminator="\n")
                writer.writeheader()
                writer.writerows(rows)
            prepared.append((name, path, relative, len(rows)))
        for name, path, _, _ in prepared:
            os.replace(name, path)
            temporary.remove(name)
        store.signature = None
        result = {relative: count for _, _, relative, count in prepared}
        body = json.dumps({"synced": result}, ensure_ascii=False).encode()
    except (ValueError, UnicodeDecodeError):
        return "400 Bad Request", b'{"error":"This data sync is not valid for the tracker."}'
    except (OSError, csv.Error, sqlite3.Error):
        return "503 Service Unavailable", b'{"error":"Tracker data could not be synced."}'
    finally:
        for name in temporary:
            try:
                os.unlink(name)
            except OSError:
                pass
    return "200 OK", body


def write_progress(environ):
    if not is_workspace_write(environ):
        return "403 Forbidden", b'{"error":"Progress can only be updated from the tracker."}'
    try:
        data = read_json_request(environ)
        event = validate_event(data, store.read(), progress, post_url, audit_text)
        client_id = data.get("client_id")
        if client_id is not None:
            if not isinstance(client_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{8,80}", client_id):
                raise ValueError
            event["client_id"] = client_id
        progress.record(event)
        if event["step"] == "voice_review" and event["decision"] == "changes_requested":
            wake_voice_relay()
        body = json.dumps(progress.read(), ensure_ascii=False).encode()
    except ValueError:
        return "400 Bad Request", b'{"error":"This entry is not valid for the tracker."}'
    except (OSError, sqlite3.Error, csv.Error):
        return "503 Service Unavailable", b'{"error":"Progress could not be saved."}'
    return "200 OK", body


def community_response(environ, method):
    if community.source is None:
        return "404 Not Found", b'{"error":"Community planning is not available in this workspace."}'
    if method == "POST" and not is_workspace_write(environ):
        return "403 Forbidden", b'{"error":"Plans can only be updated from the workspace."}'
    try:
        plan = community.plan()
    except (OSError, ValueError, KeyError, TypeError):
        return "503 Service Unavailable", b'{"error":"Could not load Community planning."}'
    try:
        snapshot = community.update(plan, read_json_request(environ)) if method == "POST" else community.snapshot(plan)
        return "200 OK", json.dumps(snapshot, ensure_ascii=False).encode()
    except ValueError:
        return "400 Bad Request", b'{"error":"That planning choice could not be saved."}'
    except (OSError, sqlite3.Error):
        return "503 Service Unavailable", b'{"error":"Community planning is temporarily unavailable."}'


def screenshot_uploads_response(environ, method):
    if method == "POST":
        if not is_workspace_write(environ):
            return "403 Forbidden", b'{"error":"Screenshots can only be uploaded from the workspace."}'
        try:
            note, files = multipart_upload(environ)
            result = screenshot_uploads.save(note, files)
        except UploadInputError as error:
            return "400 Bad Request", response_json({"error": str(error)})
        except (OSError, sqlite3.Error):
            return "503 Service Unavailable", b'{"error":"The screenshots could not be saved."}'
        return "200 OK", response_json(result)
    if method == "DELETE":
        if not is_workspace_write(environ):
            return "403 Forbidden", b'{"error":"Screenshots can only be removed from the workspace."}'
        try:
            data = read_json_request(environ)
            if not isinstance(data, dict) or set(data) != {"id"} or not isinstance(data["id"], str):
                raise UploadInputError("That upload is not valid.")
            removed = screenshot_uploads.delete(data["id"])
        except UploadInputError as error:
            return "400 Bad Request", response_json({"error": str(error)})
        except (ValueError, json.JSONDecodeError):
            return "400 Bad Request", b'{"error":"That upload is not valid."}'
        except (OSError, sqlite3.Error):
            return "503 Service Unavailable", b'{"error":"The upload could not be removed."}'
        if not removed:
            return "404 Not Found", b'{"error":"Upload not found."}'
        return "200 OK", b'{"removed":true}'
    try:
        return "200 OK", response_json(screenshot_uploads.list())
    except (OSError, sqlite3.Error):
        return "503 Service Unavailable", b'{"error":"Uploaded screenshots are temporarily unavailable."}'


def email_outreach_response(environ, method):
    if method == "POST":
        if not is_workspace_write(environ):
            return "403 Forbidden", b'{"error":"Requests can only be saved from the workspace."}'
        try:
            data = read_json_request(environ)
            if not isinstance(data, dict):
                raise ValueError
            preference = set(data) == {"linkedin_url", "company", "reach_by_email"}
            if not preference and set(data) != {"email", "linkedin_url", "company", "role_id"}:
                raise ValueError
            if not all(isinstance(value, bool if key == "reach_by_email" else str)
                       for key, value in data.items()):
                raise ValueError
            snapshot = store.read()
            profile = profile_url(data["linkedin_url"])
            company = data["company"].casefold()
            contact = next((row for row in snapshot["contacts"] if not row["inactive"]
                            and row["url"] == profile and row["company"].casefold() == company), None)
            if not contact:
                raise ValueError
            if preference:
                email_outreach.set_preference(contact, data["reach_by_email"])
                result = {"reach_by_email": data["reach_by_email"]}
            else:
                role = {"id": "", "title": "", "listing_url": ""}
                if data["role_id"]:
                    role = next((row for row in snapshot["roles"] if row["id"] == data["role_id"]
                                 and row["company"].casefold() == company
                                 and any(draft["url"] == profile for draft in row["outreach_drafts"])), None)
                    if not role:
                        raise ValueError
                queue = bool(os.environ.get("WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG"))
                request_id = email_outreach.save(contact, role, work_email(data["email"]), queue=queue)
                result = {"id": request_id, "queued": queue}
                if queue and email_outreach.draft_relay(request_id)[request_id]["state"] == "queued":
                    wake_private_relay("WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG", "email_draft_pending")
        except ValueError:
            return "400 Bad Request", b'{"error":"Enter one valid email address for the selected contact and role."}'
        except (OSError, sqlite3.Error, csv.Error):
            return "503 Service Unavailable", b'{"error":"The email request could not be saved."}'
    else:
        try:
            try:
                rows = read_rows(store.root / EMAIL_OUTREACH_FILE, EMAIL_EVENT_FIELDS)
            except FileNotFoundError:
                rows = []
            try:
                contacts = read_rows(store.root / EMAIL_CONTACTS_FILE, set(EMAIL_CONTACT_FIELDS))
            except FileNotFoundError:
                contacts = []
            snapshot = store.read()
            roles = snapshot["roles"]
            if contacts:
                contacts = contact_records(contacts, roles, evidence_role_lookup(roles), safe_url, profile_url)
            for row in rows:
                row["role_url"] = safe_url(row["role_url"])
                row["linkedin_url"] = profile_url(row["linkedin_url"])
            result = email_snapshot([*email_outreach.read(), *contacts], rows)
            marked = email_outreach.preferences()
            preferences = {
                (contact["url"], contact["company"].casefold()): {
                    "linkedin_url": contact["url"], "company": contact["company"], "drafts": []
                }
                for contact in snapshot["contacts"] if not contact["inactive"]
                and (contact["url"], contact["company"].casefold()) in marked
            }
            for role in roles:
                for draft in role["outreach_drafts"]:
                    selected = preferences.get((draft["url"], role["company"].casefold()))
                    if selected and draft.get("email_subject") and draft.get("email_body"):
                        selected["drafts"].append({
                            "role_title": role["title"], "subject": draft["email_subject"], "body": draft["email_body"],
                        })
            result["preferences"] = list(preferences.values())
            result["draft_relay_enabled"] = bool(os.environ.get("WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG"))
            result["unverified_addresses"] = unverified_outreach_addresses(
                read_rows(store.root / FILES["outreach"][0], FILES["outreach"][1]), snapshot["contacts"])
            relay = email_outreach.draft_relay()
            for request in result["requests"]:
                if request["source"] == "portal" and (entry := relay.get(request["id"])):
                    request["relay_state"] = entry["state"]
                    events = []
                    if entry["handed_off_at"]:
                        events.append({"id": request["id"] + "-handoff", "kind": "handed_off", "at": entry["handed_off_at"]})
                    if entry["state"] == "draft_ready":
                        events.append({"id": request["id"] + "-draft", "kind": "draft_ready", "at": entry["updated_at"],
                                       "subject": entry["subject"], "body": entry["body"]})
                    request["history"] = sorted([*request["history"], *events], key=lambda item: item["at"])
        except (OSError, ValueError, sqlite3.Error, csv.Error):
            return "503 Service Unavailable", b'{"error":"Email history is temporarily unavailable."}'
    return "200 OK", json.dumps(result, ensure_ascii=False).encode()


def application(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    method = environ["REQUEST_METHOD"]
    headers = [
        ("X-Content-Type-Options", "nosniff"), ("Referrer-Policy", "no-referrer"),
        ("Content-Security-Policy", "default-src 'self'; img-src 'self' https://app.devin.ai; object-src 'none'; base-uri 'none'; form-action 'none'"),
        ("Cache-Control", "no-store"),
    ]
    status, kind, body = "404 Not Found", "text/plain; charset=utf-8", b"Not found"
    if path == "/api/screenshot-uploads":
        kind = "application/json; charset=utf-8"
        if method in {"GET", "HEAD", "POST", "DELETE"}:
            status, body = screenshot_uploads_response(environ, method)
        else:
            status, body = "405 Method Not Allowed", b'{"error":"Method not allowed."}'
            headers.append(("Allow", "GET, HEAD, POST, DELETE"))
    elif path == "/api/email-outreach":
        if os.environ.get("WORKSPACE_PRIVATE_EMAIL_OUTREACH") == "1":
            kind = "application/json; charset=utf-8"
            if method in {"GET", "HEAD", "POST"}:
                status, body = email_outreach_response(environ, method)
            else:
                status, body = "405 Method Not Allowed", b'{"error":"Method not allowed."}'
                headers.append(("Allow", "GET, HEAD, POST"))
    elif path == "/api/community-planning":
        kind = "application/json; charset=utf-8"
        if method in {"GET", "HEAD", "POST"}:
            status, body = community_response(environ, method)
        else:
            status, body = "405 Method Not Allowed", b'{"error":"Method not allowed."}'
            headers.append(("Allow", "GET, HEAD, POST"))
    elif path == "/api/data-sync":
        kind = "application/json; charset=utf-8"
        if method == "POST":
            status, body = write_data_sync(environ)
        else:
            status, body = "405 Method Not Allowed", b'{"error":"Method not allowed."}'
            headers.append(("Allow", "POST"))
    elif path == "/api/progress":
        kind = "application/json; charset=utf-8"
        if method == "POST":
            status, body = write_progress(environ)
        elif method in {"GET", "HEAD"}:
            try:
                status, body = "200 OK", json.dumps(progress.read(), ensure_ascii=False).encode()
            except (OSError, sqlite3.Error):
                status, body = "503 Service Unavailable", b'{"error":"Progress is temporarily unavailable."}'
        else:
            status, body = "405 Method Not Allowed", b'{"error":"Method not allowed."}'
            headers.append(("Allow", "GET, HEAD, POST"))
    elif method not in {"GET", "HEAD"}:
        status, body = "405 Method Not Allowed", b"Read-only tracker"
        headers.append(("Allow", "GET, HEAD"))
    elif path in {"/api/responses", "/api/response-statuses"}:
        kind = "application/json; charset=utf-8"
        statuses_only = path == "/api/response-statuses"
        if statuses_only or os.environ.get("WORKSPACE_PRIVATE_RESPONSES") == "1":
            try:
                source = store.root / RESPONSES_FILE
                rows = read_rows(source, RESPONSE_FIELDS)
                data = application_responses(store.read()["roles"], rows, progress.read())
                if statuses_only:
                    data = response_statuses(data)
                status, body = "200 OK", json.dumps(data, ensure_ascii=False).encode()
            except FileNotFoundError:
                status, body = "200 OK", b'{"state":"pending"}'
            except (OSError, ValueError, csv.Error, sqlite3.Error):
                status, body = "503 Service Unavailable", b'{"error":"Email updates are temporarily unavailable."}'
    elif path == "/api/tracker":
        kind = "application/json; charset=utf-8"
        try:
            snapshot = store.read()
            workspace = {**snapshot["workspace"],
                         "voice_relay_enabled": bool(os.environ.get("WORKSPACE_VOICE_RELAY_CONFIG"))}
            for setting, key in [("WORKSPACE_VOICE_CHAT_URL", "voice_chat_url"),
                                 ("WORKSPACE_COMMUNITY_CHAT_URL", "community_chat_url"),
                                 ("WORKSPACE_OUTREACH_CHAT_URL", "outreach_chat_url")]:
                chat_url = os.environ.get(setting, "")
                if re.fullmatch(r"https://app\.devin\.ai/sessions/[0-9a-f]{32}", chat_url):
                    workspace[key] = chat_url
            sprint_start = os.environ.get("WORKSPACE_SPRINT_START", "")
            if re.fullmatch(r"\d{4}-\d{2}-\d{2}", sprint_start):
                try:
                    workspace["sprint_start"] = date.fromisoformat(sprint_start).isoformat()
                except ValueError:
                    pass
            roles = [{**role, "outreach_drafts": [
                {key: value for key, value in draft.items() if not key.startswith("email_")}
                for draft in role["outreach_drafts"]
            ]} for role in snapshot["roles"]]
            snapshot = {**snapshot, "workspace": workspace, "roles": roles}
            status, body = "200 OK", json.dumps(snapshot, ensure_ascii=False).encode()
        except (OSError, ValueError, csv.Error):
            status, body = "503 Service Unavailable", b'{"error":"Tracker data is temporarily unavailable."}'
    elif path.startswith(PROOF_PREFIX):
        try:
            kind, body = store.proof_image(path)
            status = "200 OK"
        except (OSError, ValueError, csv.Error):
            pass
    elif path.startswith("/screenshot-upload/"):
        try:
            kind, body = screenshot_uploads.image(path.removeprefix("/screenshot-upload/"))
            status = "200 OK"
        except (OSError, sqlite3.Error):
            pass
    elif path.startswith(VOICE_PREFIX):
        try:
            kind, body = store.voice_media(path)
            status = "200 OK"
            if kind == "video/mp4":
                headers.append(("Accept-Ranges", "bytes"))
                if method == "GET" and "HTTP_RANGE" in environ:
                    length = len(body)
                    bounds = video_range(environ["HTTP_RANGE"], length)
                    if bounds:
                        start, end = bounds
                        headers.append(("Content-Range", f"bytes {start}-{end}/{length}"))
                        status, body = "206 Partial Content", body[start:end + 1]
                    else:
                        headers.append(("Content-Range", f"bytes */{length}"))
                        status, body = "416 Range Not Satisfiable", b""
        except (OSError, ValueError, csv.Error):
            pass
    elif (path == "/api/design-log" or path.startswith(DESIGN_PREFIX)) and method in {"GET", "HEAD"}:
        item = "change-log.json" if path == "/api/design-log" else path.removeprefix(DESIGN_PREFIX)
        try:
            manifest = json.loads((DESIGN_LOG / "SHA256SUMS.json").read_bytes())
            if item in manifest and (path == "/api/design-log" or DESIGN_FILE.fullmatch(item)):
                artifact = (DESIGN_LOG / item).read_bytes()
                if sha256(artifact).hexdigest() != manifest[item]:
                    raise ValueError
                kind = "application/json; charset=utf-8" if item == "change-log.json" else "image/png"
                status, body = "200 OK", artifact
        except (OSError, ValueError):
            status, body = "503 Service Unavailable", b"Design evidence is temporarily unavailable"
    elif path in ASSETS:
        asset = ROOT / "public" / ASSETS[path]
        kind = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
        if asset.suffix == ".webmanifest":
            kind = "application/manifest+json"
        if asset.suffix in {".html", ".css", ".js"}:
            kind += "; charset=utf-8"
        status, body = "200 OK", asset.read_bytes()
    start_response(status, [*headers, ("Content-Type", kind), ("Content-Length", str(len(body)))])
    return [b"" if method == "HEAD" else body]
