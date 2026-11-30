# Job Hunter

Read-only dashboard for the UAE accounting and finance search. It shows confirmed LinkedIn Easy Apply roles in the owner's queue, external applications in Job Hunter's queue, and LinkedIn postings whose application route has not been confirmed. All visible contacts have direct LinkedIn profiles. Application completion comes from the tracker log, not from clicks in the app.

## Run

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
JOB_HUNTER_DATA=/path/to/files .venv/bin/waitress-serve --listen=127.0.0.1:8765 tracker:application
python -m unittest discover -s tests -v
```

The application defaults to the bot's shared memory `files` directory. It never exposes the CSVs themselves, contact email addresses, or application/outreach notes.

## Refresh

The server detects updated files on the next request. The page checks every minute while visible, or immediately with **Refresh data**. The app's managing session needs to sync shared memory after the weekday run writes its results; no code change or redeploy is needed. On a failed parse the app serves its last valid snapshot with a warning.

| Source within `JOB_HUNTER_DATA` | Purpose |
| --- | --- |
| `uae-job-hunt/roles-seen.csv` | Role, employer, source, fit, posting link |
| `uae-job-hunt/people.csv` | LinkedIn profiles and related roles |
| `outreach/outreach_tracker.csv` | Outreach status |
| `uae-job-hunt/applications.csv` (optional) | `role_url,apply_channel,status,submitted_at,notes`; optional `apply_url` for the direct external destination |

The last row for a role URL wins. Channels: `linkedin_easy_apply`, `linkedin_redirect`, and `external`. A LinkedIn listing alone is not proof of Easy Apply.
