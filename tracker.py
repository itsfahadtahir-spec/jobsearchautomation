import csv
import json
import mimetypes
import os
import re
import unicodedata
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit, urlunsplit


ROOT = Path(__file__).resolve().parent
FILES = {
    "roles": ("uae-job-hunt/roles-seen.csv", {"title", "company", "url"}),
    "people": ("uae-job-hunt/people.csv", {"person", "linkedin_url"}),
    "outreach": ("outreach/outreach_tracker.csv", {"person", "linkedin_url"}),
    "applications": ("uae-job-hunt/applications.csv", {"apply_channel", "status"}),
    "linkedin_prep": ("uae-job-hunt/linkedin-prep.csv", {"role_url", "question"}),
}
OPTIONAL_FILES = {"applications", "linkedin_prep"}
ASSETS = {"/": "index.html", **{
    f"/{name}": name for name in (
        "app.css", "app.js", "icon.svg", "icon-192.png", "icon-512.png", "manifest.webmanifest"
    )
}}
CHANNELS = {"linkedin_easy_apply": "linkedin", "linkedin_redirect": "external", "external": "external"}
CONTACT_TYPES = {
    "hiring_mgr": "Hiring manager", "cfo_mentor": "CFO / mentor", "recruiter": "Recruiter"
}
UNNAMED = {"", "not found", "unknown", "not disclosed", "n/a"}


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


def read_rows(path, fields):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        if not fields.issubset(reader.fieldnames or ()):
            raise ValueError(f"Unexpected headers in {path.name}")
        rows = []
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Unexpected field count in {path.name}:{reader.line_num}")
            rows.append({key: value.strip() for key, value in row.items()})
        return rows


def token(value):
    return re.sub(r"[^a-z0-9]+", "_", value.casefold()).strip("_")


def roles_data(rows, applications, linkedin_prep=()):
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
            prep.setdefault(key, {})[question.casefold()] = {
                "question": question,
                "answer": row.get("suggested_answer", ""),
                "confirmed": token(row.get("question_status", "")) == "confirmed",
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
        results[key] = {
            "id": key, "title": row["title"], "company": row.get("company", ""),
            "location": row.get("location", ""), "posted": row.get("posted", ""),
            "source": source, "fit": row.get("seniority_fit", "").lower(),
            "route": route, "status": status, "submitted_at": outcome.get("submitted_at", ""),
            "url": action_url, "listing_url": url, "action_label": action_label,
            "employer_url": employer_url, "result_summary": outcome.get("result_summary", ""),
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
        contact = contacts.setdefault((url.casefold(), company.casefold()), {
            "name": name, "company": company, "title": row.get("title", ""), "url": url,
            "type": CONTACT_TYPES.get(row.get("type") or row.get("type(hiring_mgr/cfo_mentor/recruiter)"), "Contact"),
            "inactive": False, "roles": {},
        })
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
    return sorted(contacts.values(), key=lambda c: (c["inactive"], c["company"].casefold(), c["name"].casefold())), len(missing)


def label_key(value):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", value).casefold()))


def role_outreach(roles, contacts, outreach):
    by_id = {role["id"]: role for role in roles}
    by_label = defaultdict(list)
    for role in roles:
        role["outreach_drafts"] = []
        by_label[(label_key(role["company"]), label_key(role["title"]))].append(role)
    profiles = defaultdict(set)
    for contact in contacts:
        if not contact["inactive"]:
            profiles[(label_key(contact["company"]), label_key(contact["name"]))].add(contact["url"])

    for row in outreach:
        if token(row.get("status(drafted/sent/replied/call/no_reply)") or row.get("status", "")) == "not_pursuing":
            continue
        if row.get("title", "").casefold().startswith("former "):
            continue
        fields = {key: row.get(key, "") for key in ("linkedin_note", "email_subject", "email_body")}
        if not any(fields.values()):
            continue
        company = label_key(row.get("company", ""))
        candidates = by_label.get((company, label_key(row.get("related_role", ""))), [])
        role = by_id.get(role_key(row.get("role_url")))
        if role is None and len(candidates) == 1:
            role = candidates[0]
        if role is None:
            continue
        named = row["person"].casefold() not in UNNAMED
        url = profile_url(row["linkedin_url"])
        if named and not url:
            matches = profiles.get((company, label_key(row["person"])), ())
            if len(matches) == 1:
                url = next(iter(matches))
        if named and not url:
            continue
        role["outreach_drafts"].append({
            **fields,
            "name": row["person"] if named else "",
            "title": row.get("title", "") if named else "",
            "url": url if named else "",
        })
    for role in roles:
        role["outreach_drafts"].sort(key=lambda draft: not draft["name"])


class Store:
    def __init__(self, root):
        self.root = root
        self.signature = None
        self.payload = None
        self.lock = Lock()

    def read(self):
        with self.lock:
            try:
                stats = {}
                for name, (relative, _) in FILES.items():
                    try:
                        stats[name] = (self.root / relative).stat()
                    except FileNotFoundError:
                        if name not in OPTIONAL_FILES:
                            raise
                signature = tuple(
                    (key, stat.st_ino, stat.st_mtime_ns, stat.st_size) for key, stat in stats.items()
                )
                if signature != self.signature:
                    rows = {
                        name: read_rows(self.root / relative, fields) if name in stats else []
                        for name, (relative, fields) in FILES.items()
                    }
                    roles = roles_data(rows["roles"], rows["applications"], rows["linkedin_prep"])
                    contacts, missing = contact_data(rows["people"], rows["outreach"])
                    role_outreach(roles, contacts, rows["outreach"])
                    self.payload = {
                        "roles": roles, "contacts": contacts, "missing_profiles": missing,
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


store = Store(Path(os.environ.get(
    "JOB_HUNTER_DATA", str(Path.home() / "memory/job_8771e2/files")
)))


def application(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    method = environ["REQUEST_METHOD"]
    headers = [
        ("X-Content-Type-Options", "nosniff"), ("Referrer-Policy", "no-referrer"),
        ("Content-Security-Policy", "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"),
        ("Cache-Control", "no-store"),
    ]
    status, kind, body = "404 Not Found", "text/plain; charset=utf-8", b"Not found"
    if method not in {"GET", "HEAD"}:
        status, body = "405 Method Not Allowed", b"Read-only tracker"
        headers.append(("Allow", "GET, HEAD"))
    elif path == "/api/tracker":
        kind = "application/json; charset=utf-8"
        try:
            status, body = "200 OK", json.dumps(store.read(), ensure_ascii=False).encode()
        except (OSError, ValueError, csv.Error):
            status, body = "503 Service Unavailable", b'{"error":"Tracker data is temporarily unavailable."}'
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
