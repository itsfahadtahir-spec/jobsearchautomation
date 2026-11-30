# Job Hunter

Hosted dashboard for the UAE accounting and finance search. The 25-day sprint links to open work, applied roles, role-linked outreach, and published LinkedIn posts. It never submits an application, sends outreach, or publishes a post.

The paper, navy and champagne palette, typography, and component styles follow [Fahad Tahir’s portfolio](https://fahadtahir.vercel.app/). Geist font files are bundled under the [SIL Open Font License](public/geist-OFL.txt).

## Run

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
JOB_HUNTER_DATA=/path/to/files .venv/bin/waitress-serve --listen=127.0.0.1:8765 tracker:application
python -m unittest discover -s tests -v
```

The application defaults to the bot's shared memory `files` directory. It does not expose raw CSVs, private notes, contact-email columns, or applicant-answer files. Anyone with app access can read the supported tracker fields and update this shared workspace's checkoffs and post log. Publish only screenshots and website excerpts that have been reviewed for private information. Use placeholders for sensitive personal answers.

Set `JOB_HUNTER_PROGRESS` to override the SQLite file (default: `~/.local/share/job-hunter/progress.sqlite3`). Keep it outside the checkout and use the same path across deployments; for testing, use a separate file and port. The database stores explicit checkoffs and corrections as append-only events. Opening links or marking screening prep reviewed doesn't mark any task done. Prep reviewed is browser-local.

## Refresh

The server detects updated files on the next request. The page checks every minute while visible, or immediately with **Refresh data**. The app's managing session needs to sync shared memory after the weekday run writes its results; no code change or redeploy is needed. On a failed parse the app serves its last valid snapshot with a warning.

| Source within `JOB_HUNTER_DATA` | Purpose |
| --- | --- |
| `uae-job-hunt/roles-seen.csv` | Role, employer, source, fit, posting link |
| `uae-job-hunt/people.csv` | LinkedIn profiles and related roles |
| `outreach/outreach_tracker.csv` | Outreach status and optional `connection_note,linkedin_note,linkedin_message,email_subject,email_body`; drafts join by `role_url` or a unique company and related role. Named recipients need a direct LinkedIn profile. The request note is limited to 200 characters. |
| `uae-job-hunt/applications.csv` (optional) | `role_url,apply_channel,status,submitted_at,notes`; optional `employer_url` for a verified posting, `apply_url` for another known destination, `route_verified` (yes/no), shareable `result_summary`, and `screening_questions` (prompts only, separated by semicolons). |
| `uae-job-hunt/linkedin-prep.csv` (optional) | `role_url,question,suggested_answer,question_status`; one row per question, `likely` or `confirmed` |
| `uae-job-hunt/audit-log.csv` (optional) | Append `role_url,company,step,at,site_said` with an ISO timestamp and actual shareable site text, and optionally `screenshot_url` for reviewed evidence. A company-only portal event can omit `role_url`. For a known role, `question,answer_given,answer_visibility=reviewed_shareable` may record an exact non-sensitive answer actually given. Never use suggested/draft answers or include credentials, personal details or private links. |
| `uae-job-hunt/application-proof.csv` (optional) | `role_url,screenshot_url` for an authenticated Devin image attachment; optionally use `screenshot_path` for a reviewed image in `uae-job-hunt/confirmations/`. An attachment with a matching local filename is served inline from that directory. Files are only served if mapped to a known role. |
| `uae-job-hunt/eligibility.csv` (optional) | `role_url,reason` for hard eligibility exclusions. This removes the role from the action queue while preserving its record. |
| `uae-job-hunt/application-handoffs.csv` (optional) | `role_url,reason,next_step` for unresolved applications with a specific next step. Optional: `next_actor` (`fahad` by default or `job_hunter` for bot follow-up), `completed_work` for verified, shareable work, and `form_url` for a public form on the verified employer site (Fahad handoffs only; no query or private session links). Submitted and ineligible roles do not show an outstanding handoff. |
| `uae-job-hunt/submitted-answers.csv` (optional) | `role_url,question,answer_entered,recovered_from`. Log exact, reviewed, shareable answers actually entered, or `not recoverable`; never infer from drafts or upload private form data. Rows join only to submitted roles. Provenance stays off the public projection. |

For application status, the last row for a role URL wins. Channels: `linkedin_easy_apply`, `linkedin_redirect`, and `external`. A LinkedIn listing alone is not proof of Easy Apply. Unsupported routes stay unverified until the source changes or Fahad explicitly reports completing Easy Apply.

Company marks are site icons from [Amazon Jobs](https://www.amazon.jobs/), [Chalhoub Group](https://www.chalhoubgroup.com/), [Damen](https://www.damen.com/) and [Transguard Group](https://transguardgroup.com/). Other employers use initials; marks supplement, never replace, the company name.
