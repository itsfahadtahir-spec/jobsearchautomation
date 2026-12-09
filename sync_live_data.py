#!/usr/bin/env python3
"""Sync Job Hunter's memory CSV data to the live private portal."""
import argparse
import csv
import json
import os
import sys
from base64 import b64encode
from pathlib import Path
from urllib.request import Request, urlopen

FILES = [
    "uae-job-hunt/roles-seen.csv",
    "uae-job-hunt/applications.csv",
    "uae-job-hunt/people.csv",
    "outreach/outreach_tracker.csv",
    "uae-job-hunt/linkedin-prep.csv",
    "uae-job-hunt/audit-log.csv",
    "uae-job-hunt/application-proof.csv",
    "uae-job-hunt/eligibility.csv",
    "uae-job-hunt/application-handoffs.csv",
    "uae-job-hunt/submitted-answers.csv",
    "uae-job-hunt/linkedin-acceptances.csv",
    "uae-job-hunt/contact-emails.csv",
    "uae-job-hunt/responses.csv",
]


def read_file(root, relative):
    path = root / relative
    if not path.exists():
        return None
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        fields = list(reader.fieldnames or [])
        rows = []
        for row in reader:
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"Unexpected field count in {relative}:{reader.line_num}")
            rows.append({key: value or "" for key, value in row.items()})
    return {"fields": fields, "rows": rows}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="https://fahad-portal-production.up.railway.app")
    parser.add_argument("--data-root", default=str(Path.home() / "memory/job_8771e2/files"))
    parser.add_argument("--user", default=os.environ.get("PORTAL_AUTH_USER", "fahad"))
    args = parser.parse_args()
    password = os.environ.get("PORTAL_AUTH_PASSWORD")
    if not password:
        raise SystemExit("Set PORTAL_AUTH_PASSWORD in the environment; never write it in this script.")
    root = Path(args.data_root).expanduser()
    files = {}
    for relative in FILES:
        item = read_file(root, relative)
        if item is not None:
            files[relative] = item
    missing = [relative for relative in FILES if relative not in files]
    if missing:
        raise SystemExit("Missing required data files: " + ", ".join(missing))
    body = json.dumps({"files": files}, ensure_ascii=False).encode()
    request = Request(args.url.rstrip("/") + "/api/data-sync", data=body, headers={
        "Authorization": "Basic " + b64encode(f"{args.user}:{password}".encode()).decode(),
        "Content-Type": "application/json",
        "Origin": args.url.rstrip("/"),
        "Sec-Fetch-Site": "same-origin",
    })
    with urlopen(request, timeout=30) as response:
        result = json.loads(response.read())
    print(json.dumps({"synced": result.get("synced", {}), "rows": sum(item["rows"].__len__() for item in files.values())}, sort_keys=True))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Data sync failed: {error}", file=sys.stderr)
        raise SystemExit(1)
