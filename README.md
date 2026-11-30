# Job Hunter

Read-only dashboard for the UAE accounting and finance search. The LinkedIn apply view separates confirmed Easy Apply from unchecked LinkedIn listings, and offers screening-question drafts and a prep checklist. Marking prep reviewed is stored in that browser only; it doesn't mark an application submitted. External roles show exact employer listings when logged and the latest recorded outcome. All visible contacts have direct LinkedIn profiles.

## Run

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
JOB_HUNTER_DATA=/path/to/files .venv/bin/waitress-serve --listen=127.0.0.1:8765 tracker:application
python -m unittest discover -s tests -v
```

The application defaults to the bot's shared memory `files` directory. It never exposes the CSVs themselves, contact email addresses, private notes, or applicant form answers. People with app access can read the explicitly supported outreach drafts, outcome summaries and LinkedIn prep. Use placeholders for sensitive personal answers.

## Refresh

The server detects updated files on the next request. The page checks every minute while visible, or immediately with **Refresh data**. The app's managing session needs to sync shared memory after the weekday run writes its results; no code change or redeploy is needed. On a failed parse the app serves its last valid snapshot with a warning.

| Source within `JOB_HUNTER_DATA` | Purpose |
| --- | --- |
| `uae-job-hunt/roles-seen.csv` | Role, employer, source, fit, posting link |
| `uae-job-hunt/people.csv` | LinkedIn profiles and related roles |
| `outreach/outreach_tracker.csv` | Outreach status and optional `linkedin_note,email_subject,email_body`; drafts join by `role_url` or a unique company and related role. Named recipients need a direct LinkedIn profile. |
| `uae-job-hunt/applications.csv` (optional) | `role_url,apply_channel,status,submitted_at,notes`; optional `employer_url` for a verified employer posting, `apply_url` for another known destination, `route_verified` (yes/no), and shareable `result_summary` |
| `uae-job-hunt/linkedin-prep.csv` (optional) | `role_url,question,suggested_answer,question_status`; one row per question, `likely` or `confirmed` |

The last row for a role URL wins. Channels: `linkedin_easy_apply`, `linkedin_redirect`, and `external`. A LinkedIn listing alone is not proof of Easy Apply.
