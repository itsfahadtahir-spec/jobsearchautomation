# Fahad’s Workspace

Internal portal for Careers, Community and LinkedIn Voice. Careers keeps the 30-day sprint, application evidence and role-linked outreach. The portal never submits an application, sends outreach, or publishes a post.

The mist, navy and champagne palette, typography, and component styles follow [Fahad Tahir’s portfolio](https://fahadtahir.me/). Geist font files are bundled under the [SIL Open Font License](public/geist-OFL.txt).

## Run

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
JOB_HUNTER_DATA=/path/to/files .venv/bin/waitress-serve --listen=127.0.0.1:8765 tracker:application
python -m unittest discover -s tests -v
```

The application defaults to the bot's shared memory `files` directory. It does not expose raw CSVs, private notes, contact-email columns, or applicant-answer files. Anyone with app access can read the supported tracker fields and update this shared workspace's checkoffs and post log. Publish only screenshots and website excerpts that have been reviewed for private information. Use placeholders for sensitive personal answers.

Set `JOB_HUNTER_PROGRESS` to override the SQLite file (default: `~/.local/share/job-hunter/progress.sqlite3`). Keep it outside the checkout and use the same path across deployments; for testing, use a separate file and port. The database stores explicit progress as append-only events. Outreach shows one status per LinkedIn profile; until a status is explicitly set, the latest still-checked request/message, no response or reply supplies the status. Older checks remain in Outreach history. Opening links or marking screening prep reviewed doesn't mark any task done. Prep reviewed is browser-local.

Set `WORKSPACE_SPRINT_START` to the agreed start date in UAE time (`YYYY-MM-DD`). With this setting, historical audit activity does not move Day 1. If unset, Overview uses the earliest known activity date.

## Durable hosting

Deploy the Dockerfile from committed source only. Use one instance, an HTTPS
domain, a persistent volume at `/data`, and `/healthz` for health checks.
Set `WORKSPACE_PUBLIC_ORIGIN` to the exact HTTPS origin (no trailing slash),
`WORKSPACE_AUTH_USER` to the owner's username, and set a randomly generated
password of at least 24 printable characters in the hosting provider's secret
store as `WORKSPACE_AUTH_PASSWORD`. Do not run the ungated local Waitress
command on this host. The container refuses to start without the volume and
authentication config. Only the process health check is public.

Before copying records, check that signed-out requests to the home page, APIs,
and evidence routes get a sign-in challenge, then verify authenticated access
using a synthetic fixture. With [Railway SSH](https://docs.railway.com/cli/ssh),
copy only the reviewed tracker sources and referenced redacted proof images to
a private staging directory on the volume. Promote the validated snapshot to
`/data/files` and keep the SQLite databases in `/data/state` across deployments.
For initial database migration, use the SQLite backup API and stop writes on
the old endpoint before taking the final copy. Later source refreshes only
replace the tracker snapshot, never the live SQLite databases. Verify that an
authenticated read and a known test checkoff survive a redeploy. No source
data, app credentials, relay config, or SQLite backups go in Git or the image.

Keep raw email response evidence, private planning, and draft/Voice relays off
unless their separate release conditions are met. When sharing a hosted URL,
share credentials separately through the approved private secret exchange.

Outreach screenshot intake is off by default. Use
`WORKSPACE_PRIVATE_SCREENSHOT_UPLOADS=1` only on a restricted workspace and
keep `JOB_HUNTER_SCREENSHOT_UPLOADS` on private storage outside the checkout.
The hosted image defaults to `/data/state/screenshot-uploads.sqlite3`; images
are stored in the sibling `screenshot-uploads` directory on the same volume.

## Refresh

The server detects updated files on the next request. The page checks every minute while visible, or immediately with **Refresh data**. The app's managing session needs to sync shared memory after the weekday run writes its results; no code change or redeploy is needed. On a failed parse the app serves its last valid snapshot with a warning.

| Source within `JOB_HUNTER_DATA` | Purpose |
| --- | --- |
| `uae-job-hunt/roles-seen.csv` | Role, employer, source, fit, posting link |
| `uae-job-hunt/people.csv` | LinkedIn profiles and related roles |
| `outreach/outreach_tracker.csv` | Outreach status and optional `connection_note,linkedin_note,linkedin_message,email_subject,email_body`; drafts join by `role_url` or a unique company and related role. Named recipients need a direct LinkedIn profile. The request note is limited to 200 characters. |
| `uae-job-hunt/applications.csv` (optional) | `role_url,apply_channel,status,submitted_at,notes`; optional `employer_url` for a verified posting, `apply_url` for another known destination, `route_verified` (yes/no), shareable `result_summary`, and `screening_questions` (prompts only, separated by semicolons). |
| `uae-job-hunt/linkedin-prep.csv` (optional) | `role_url,question,suggested_answer,question_status`; one row per question, `likely` or `confirmed`. Put owner-only instructions in the optional `prep_note` field, not in the answer. Incomplete answers are review-only. |
| `uae-job-hunt/audit-log.csv` (optional) | Append `role_url,company,step,at,site_said` with an ISO timestamp and actual shareable site text, and optionally `screenshot_url` for reviewed evidence. A company-only portal event can omit `role_url`. For a known role, `question,answer_given,answer_visibility=reviewed_shareable` may record an exact non-sensitive answer actually given. Never use suggested/draft answers or include credentials, personal details or private links. |
| `uae-job-hunt/application-proof.csv` (optional) | `role_url,screenshot_url` for an authenticated Devin image attachment; optionally use `screenshot_path` for a reviewed image in `uae-job-hunt/confirmations/`. An attachment with a matching local filename is served inline from that directory. Files are only served if mapped to a known role. |
| `uae-job-hunt/eligibility.csv` (optional) | `role_url,reason` for hard eligibility exclusions. This removes the role from the action queue while preserving its record. |
| `uae-job-hunt/application-handoffs.csv` (optional) | `role_url,reason,next_step` for unresolved applications with a specific next step. Optional: `next_actor` (`fahad` by default or `job_hunter` for bot follow-up), `completed_work` for verified, shareable work, and `form_url` for a public form on the verified employer site (Fahad handoffs only; no query or private session links). Submitted and ineligible roles do not show an outstanding handoff. |
| `uae-job-hunt/submitted-answers.csv` (optional) | `role_url,question,answer_entered,recovered_from`. Log exact, reviewed, shareable answers actually entered, or `not recoverable`; never infer from drafts or upload private form data. Rows join only to submitted roles. Provenance stays off the public projection. |
| `workspace/community.csv` (optional) | `title,stage,city,review_status`; optional `date,summary`. Use `stage=upcoming` or `idea`. |

Only add Community Host or LinkedIn Voice material cleared by Chief of Staff for the internal workspace, with `review_status=approved`. These files are outside the checkout and raw rows are not served; unapproved rows are omitted from the portal API.

## Private application responses

The separate Gmail check writes `uae-job-hunt/responses.csv`. The app reads it without Gmail access and joins only roles recorded as submitted or marked applied. Use canonical `role_url`, `response_status`, and `checked_at`; confirmed updates also need `email_date` and a Gmail link or a subject and shareable excerpt. Never include credentials or private interview/assessment links in excerpts or summaries. Unconfirmed emails are not shown.

`/api/response-statuses` returns only the applied role, controlled status and dates. It never returns source email details. The separate read-only email evidence endpoint is off unless `WORKSPACE_PRIVATE_RESPONSES=1`. Enable it on the hosted App only after verifying **Sharing → General access → Only people with access** and the allowed users. For browser review, use a loopback listener with copied synthetic Careers and response fixtures (including an assessment deadline), disposable databases, and Voice relay unset.

### Private email outreach handoff

Enable `WORKSPACE_PRIVATE_EMAIL_OUTREACH=1` only after verifying restricted App sharing and its allowed users. The portal saves a work address against an existing person and, when selected, a matched role. It does not look up addresses, access Gmail, approve templates, or send messages. A saved request is not a handoff or a send.

On a contact card, open **Outreach options** to find and confirm the address manually in Apollo. With private email enabled, **Reach by email** saves the channel choice and shows any existing outreach-tracker draft for that contact and role, even before an address is added. Drafts never appear in the general tracker response. `WORKSPACE_OUTREACH_CHAT_URL` optionally links to the Job Hunter Devin session, including when the private form and drafts are gated. The link never includes the address or sends a message. Job Hunter hands off to Email Drafter; a returned draft appears on the card when private email outreach is enabled.

Export a selected request with `python email_outreach.py --db PATH --id REQUEST_ID`. The database is configurable with `WORKSPACE_EMAIL_OUTREACH_DB` and defaults to `~/.local/share/job-hunter/email-outreach.sqlite3`. Share only the selected request through a private channel, preserving its request ID. The Gmail intake worker verifies Bisma's sender and recruiter subject, treats screenshots as data, and uses a stable ID per verified recruiter/role from the source message and attachment. It omits unverified details and never invents a LinkedIn profile. Job Hunter coordinates handoff and writes worker-confirmed events to `outreach/email-outreach-events.csv` in the data directory. This source is separate from the applications Responses CSV.

With restricted sharing verified and private email enabled, setting `WORKSPACE_EMAIL_DRAFT_RELAY_CONFIG` to a mode-0600 webhook config outside Git makes future saves queue draft-only work. The signed webhook sends just `{"event":"email_draft_pending"}` to the managing session; it contains no recipient or address. The managing session claims the saved requests with `python email_outreach.py --db PATH --claim-drafts`, sends each claimed request privately to Email Drafter with its request ID and an explicit no-send instruction, and records delivery with `--handed-off REQUEST_ID`. A private reply from Email Drafter with that request ID is imported with `--accept-draft REQUEST_ID` and a JSON object with `subject` and `body` on stdin. The returned draft is shown on that contact’s card, not sent or approved. Claims are atomic. If delivery is uncertain, reconcile the claimed request instead of dispatching it again. Without relay config the existing manual route is available. Source addresses marked unverified are displayed with that label under the same private gate and are never prefilled or queued.

CSV headers:

```text
request_id,event_id,event_type,at,email,name,company,role_title,role_url,linkedin_url,subject,body,evidence_ref
```

- For a screenshot lead, add a `lead_added` event with name, company, role title and work email; use a direct profile and listing only if verified. Set `evidence_ref` to a stable source reference, not attachment bytes or an inbox link. Portal requests are already registered and do not need a `lead_added` event.
- Append `handed_off`, `draft_ready`, `sent`, `reply_received`, `follow_up_draft`, `follow_up_sent`, or `bounced` with the original request ID and address, a distinct event ID, and an ISO timestamp with offset. Include the drafted subject and body only for draft events. Send, reply, bounce and follow-up sent events require a confirmed provider reference; do not publish inbox bodies, tokens or screenshot material.
- Keep this CSV out of Git and publish it atomically. Private portal screenshots use synthetic data. Do not enable a sender in the app; Email Drafter applies its own Gmail connection and approval rules.

For Email Drafter's existing tracker, run `python email_outreach.py --import-tracker PATH --output "$JOB_HUNTER_DATA/outreach/email-outreach-contacts.csv"`. The importer excludes non-outreach rows and Gmail draft IDs, matches roles by employer and title or a unique Workday requisition, and retains historical dates without inferring a submission. A verified address needs a private `verification_ref` supplied with the source row; a guessed address or an address merely recorded on a draft is not verified. Missing profiles stay unlinked.

To record later status changes, preserve a contact's `contact_id` and append an event to `email-outreach-events.csv` with that ID as `request_id`, the same recipient address, a new `event_id`, and the fields above. Update an address or its verification in the contact snapshot, not in the event log. Do not import raw Gmail replies, subjects unrelated to outreach, or links to private inbox evidence.

## Private Finance Nights and LinkedIn Voice

Do not set `WORKSPACE_PRIVATE_COMMUNITY_DATA` for the hosted App until its Devin App **Sharing → General access** is **Only people with access** and the allowed users are verified. Organization administrators retain access under Devin’s sharing model. Without the variable the planning endpoint returns 404. Set it to the path of the reviewed JSON seed in a restricted directory outside the repository. The original artifact and its link are not served. Votes, assignments, venue picks, partner status and LinkedIn handoffs are saved in a separate SQLite file `WORKSPACE_COMMUNITY_PROGRESS` (default `~/.local/share/job-hunter/community.sqlite3`); use a separate file and loopback listener for tests. Keep financial planning and unpublished drafts out of public channels, app thumbnails and source control.

`WORKSPACE_PRIVATE_VOICE_DATA` points to the Chief of Staff-reviewed CSV (required headers: `title,format,review_status`). Set `review_status=approved` only to permit internal display; each version of a draft starts **Awaiting Fahad’s approval**. Approval is saved in the progress database and never publishes. Use `format=post`, `image`, `reel`, or `slot` (a dated planning placeholder, never copyable). While Finance Nights is gated, use only the separately cleared release CSV without its slots. For inline media, put the referenced PNG/JPEG/WebP or MP4 files in a sibling `media/` directory and set `media_file` to the basename. For two or three images on one post, use `media_files` with basenames in order separated by `|`, and optionally `media_alts` with matching descriptions separated by `|`. Existing `media_file`, `media_alt`, `media_url` (authenticated Devin attachment fallback), `caption`, `caveat`, and reel `poster_file` are still supported. Bump optional `revision` if media changes without a new filename or caption. The separate Published posts log is manual and has no publication integration.

Group an incoming set titled `Post title · slide N of M` into one `image` row with its base title, the identical caption, and the local slide basenames and descriptions in numerical order. Check completeness, order, and local assets before admitting Chief of Staff-reviewed content. Keep an approved earlier version with its original title and format and mark it `superseded=yes` when adding the new reviewed version. Archive rows in oldest-to-newest order beside the new version. A new version has its own review state.

Only posts, images and reels with a non-empty caption can be approved by Fahad. Planning slots and drafts without a caption can still receive feedback. Saving feedback is not delivery: the portal only marks the handoff as forwarded after the private relay records an acknowledgement for that request.

Set `WORKSPACE_VOICE_CHAT_URL` to Chief of Staff's existing `https://app.devin.ai/sessions/<id>` URL to offer a manual chat handoff from a post. The copy action puts only the post title and its portal link on the clipboard. The user pastes it and starts voice mode in Devin; the portal does not send the message or access the microphone. This is independent of the relay gate.

Voice change requests save choices, an optional note, the server-verified post title, and a unique request ID before any handoff. Configure `WORKSPACE_VOICE_RELAY_CONFIG` only after verifying restricted sharing and approving the private [Devin webhook](https://docs.devin.ai/product-guides/automations#webhook-triggers). Set it to a mode-0600 JSON file outside the checkout with `url` and `secret`. The webhook only wakes the managing session; it carries no feedback or titles. The session runs `python progress.py --db <production-db>` to read the pending queue, then hands each request privately to Job Hunter for Chief of Staff to relay as `CHANGE REQUEST` followed by `post:`, `change:`, `how:`, and `note:` fields. Include the request ID separately. After the private handoff succeeds, it runs `python progress.py --db <production-db> --forwarded <request-id>`. Never relay through public channels or use a production webhook when testing. If a wake fails, the request remains pending and the next wake includes it.

For Community browser checks, use an empty synthetic Careers data directory and two loopback listeners on unused ports. Give each its own disposable `JOB_HUNTER_PROGRESS` and `WORKSPACE_COMMUNITY_PROGRESS` files. Use the private review seed on one listener only; the other must return 404 for both GET and POST to `/api/community-planning`. Leave the Voice relay unset on both.

For application status, the last row for a role URL wins. Channels: `linkedin_easy_apply`, `linkedin_redirect`, and `external`. A LinkedIn listing alone is not proof of Easy Apply. Unsupported routes stay unverified until the source changes or Fahad explicitly reports completing Easy Apply.

Company marks are local images from [official employers and their career sites](company-logo-sources.md). When no verified mark is available, show initials alongside the company name.
