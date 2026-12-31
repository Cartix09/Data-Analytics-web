# Operations: backups, restores, incidents and personal data

For first-time setup see `docs/CLOUDFLARE.md`. For day-to-day use of the
admin panel see `docs/ADMIN-GUIDE.md`.

---

## 1. Backups

### What holds data

| Where | What | Backed up by |
| --- | --- | --- |
| D1 `anlytics` | website text, courses, lessons, users, enrollments, payments, enquiries, audit log | Time Travel (automatic) and `pnpm db:backup` (manual) |
| R2 `anlytics-media` | website images and public PDFs | not automatically; see below |
| R2 `anlytics-private` | course videos and lesson files | not automatically; keep the original files |
| Resend | sent email log | not needed |

### Automatic: D1 Time Travel

Cloudflare keeps the database's history and can restore it to any minute in
the last 7 days (Free plan) or 30 days (Workers Paid). Nothing to set up.

### Manual: a full SQL copy (do this weekly, and before big changes)

```bash
npx wrangler login              # once per computer
pnpm db:backup --remote         # writes backups/anlytics-remote-<time>.sql
```

The file contains personal data (students, enquiries). Keep it on an
encrypted disk or in a private, access-controlled folder, and delete copies
older than you need. `backups/` is git-ignored, so it is never committed.

Check that a backup is usable, without touching production:

```bash
pnpm db:restore backups/anlytics-remote-<time>.sql
```

This loads it into a new local database under `.wrangler/restore-<time>`,
prints the number of rows in every table and checks foreign keys.

Owners can also download a JSON export of all business data from
Admin > Settings > Backup. It excludes sessions, sign-in links and rate-limit
counters.

### Files in R2

R2 stores every object redundantly, and the admin panel refuses to delete a
file that is still used by the website or a lesson. It does not protect
against deleting an unused file by mistake. Keep the original videos and
course files on your own computer or drive. To copy the buckets, an R2 API
token and a tool such as `rclone` are needed; that is optional.

## 2. Restoring

Restoring production is deliberately not a one-command action.

**A mistake in the last few days (most common):** use Time Travel.

```bash
npx wrangler d1 time-travel info anlytics                     # shows the current bookmark; note it down first
npx wrangler d1 time-travel restore anlytics --timestamp 2026-12-14T09:30:00Z
```

Everything written after that time is lost, including new enquiries. Note the
current bookmark first so the restore itself can be undone.

**From a SQL backup:** restore into a *new* database, check it, then switch.

```bash
npx wrangler d1 create anlytics-restored --jurisdiction eu
npx wrangler d1 execute anlytics-restored --remote --file backups/<file>.sql
# check it, e.g.:
npx wrangler d1 execute anlytics-restored --remote --command "SELECT COUNT(*) FROM users"
```

Then put the new `database_id` (and name) in `wrangler.jsonc`, commit and
deploy. The old database stays as it was until you delete it yourself.

## 3. When something goes wrong

| Symptom | First check | Fix |
| --- | --- | --- |
| Site down or erroring after a deploy | Workers & Pages > `anlytics-pl` > Deployments | Roll back to the previous version, then investigate |
| Sign-in emails not arriving | Admin > Settings: email, sender, sign-in rows; Resend dashboard > Logs | Verify the domain in Resend; check `RESEND_FROM` uses it |
| "Sign-in is not available yet" | Admin > Settings | One of `AUTH_SECRET`, `RESEND_API_KEY`, `RESEND_FROM` is missing |
| Enquiry notification failed | Admin > Enquiries > the enquiry: notification status | "Send notification again". The enquiry itself is always saved first |
| Uploads fail | Admin > Settings: storage rows | R2 not enabled or bucket names differ from `wrangler.jsonc` |
| Published changes not showing; site shows older text | Admin > Settings: "Website content" row; Workers logs | If D1 cannot be read, the site keeps serving the last loaded (or built-in) text so visitors never see an empty page, logs the error, and Settings reports it. Admin and portal pages show an error instead of guessing |

Logs: Workers & Pages > `anlytics-pl` > Logs (observability is enabled in
`wrangler.jsonc`). Logs never contain sign-in tokens, session values or
secrets.

## 4. Personal data: what is stored and the decisions made

This section records decisions so they can be reviewed. It is not legal
advice, and the platform does not claim GDPR compliance by itself:
compliance also depends on the privacy notice, contracts with processors and
how the team handles data.

### What is stored

| Who | Data | Why |
| --- | --- | --- |
| Enquirers | name, email, company (optional), message, chosen topic, page, language, time; team notes and status | to answer the enquiry and track the conversation |
| Course applicants | as enquirers, plus the course, optional WhatsApp or phone number, experience level, preferred format and the application stage | to answer the application and enroll them |
| Students | email, name, optional company and phone, language; enrollments and module access; lesson progress; internal notes; payments recorded by the team | to provide the course they bought |
| Students with Drive videos | the Google account their videos are shared with (and any account they asked to switch to), and per video whether it is shared or to be removed | to share course videos in Google Drive with the right person, and remove the access when it ends |
| Team | email, name, role | access control |
| Everyone signed in | session: hashed token, times, browser user agent (no IP address) | keep people signed in, let them sign out other devices |
| Audit log | who changed what and when | accountability for access and payment changes |
| Rate limits | keyed hashes of IP address or email, deleted after 2 days | stop sign-in and form abuse |

Not stored: passwords (there are none), payment card data (payments are
recorded manually), IP addresses in sessions or enquiries, analytics or
tracking cookies. Cookies: the language choice and, for signed-in users, the
session cookie (both strictly necessary).

### Who can see it

Owners and administrators see everything. Content editors see no personal
data. Instructors see only students enrolled in their own courses. Students see
only their own data. Every export and deletion is written to the audit log.

### Access requests (a person asks for their data)

Admin > Students > the student > **Export data** downloads everything held
about them as JSON. For an enquirer, the enquiry page shows all fields; the
enquiries CSV export can be filtered.

### Erasure (a person asks to be deleted)

Admin > Students > the student > **Delete personal data** (owner or
administrator, typing the email to confirm):

- deletes the account, sessions, unused sign-in links, enrollments, module
  access, progress and internal notes;
- anonymises audit log entries about them;
- **keeps payment records** (amount, date, payer name as typed, reference),
  unlinked from the deleted account, because accounting records must be kept
  by law. Decision: the payer label is the minimum needed for bookkeeping. If
  the accountant agrees it is not needed, edit the payment's payer label.

Enquiries are deleted from the enquiry's page (Delete), course applications from the application's page.

If the student had Google Drive videos, deleting the account leaves a task under **Video sharing > To remove in Drive** with their Google account email: remove the access in Drive (or let automatic sharing do it), then **Mark as removed**, which deletes the record.

### Retention (decision needed from Alish)

Nothing is deleted automatically except expired sessions, used or expired
sign-in links and rate-limit counters. Suggested policy, to be confirmed:

- enquiries that did not lead to work: delete 24 months after closing;
- former students: delete or anonymise 36 months after their last access ends,
  keeping payment records as long as accounting law requires;
- backups: keep the last 8 weekly SQL files.

### Processors and data location

- **Cloudflare** (hosting, D1, R2). Create the database and buckets with the
  EU jurisdiction (`--jurisdiction eu`, as in `docs/CLOUDFLARE.md`) so the
  data is stored and processed in the EU.
- **Resend** (email delivery): receives the recipient address and the email
  content.
- **Google** if the optional enquiry Sheet is enabled, and when course videos are in Google Drive: the video files, and the Google accounts they are shared with, are in Alish's Google account. With automatic sharing connected, the website sends Google the file id and the student's Google account email for each share or removal (`docs/GOOGLE-DRIVE.md`).
- **WhatsApp (Meta)** only when a visitor chooses to message on WhatsApp: the website opens WhatsApp with a message typed in; it sends nothing itself.

The privacy policy page should name these processors; review it with the
final setup.
