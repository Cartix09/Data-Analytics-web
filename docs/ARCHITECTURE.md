# Architecture

ANLYTICS is one Next.js 15 application (App Router, React 19, TypeScript),
deployed as a single Cloudflare Worker through OpenNext. It contains:

- the public website (`app/(marketing)`), unchanged in design;
- the admin panel at `/admin` (website CMS, courses, students, access,
  payments, enquiries, media, team, audit log);
- the learning portal at `/learn`.

There is no external CMS. Sanity has been removed; its role is taken by D1
tables edited through the admin panel (see "Sanity removal" below).

## Directory map

```
app/(marketing)/          public pages and /learn (portal)
app/admin/login, verify   admin sign-in (outside the signed-in shell)
app/admin/(app)/          signed-in admin pages
app/admin/actions/        server actions, one file per area
app/admin/preview/        draft preview on/off
app/api/contact|enquiry…  public form endpoints
app/api/admin/            uploads, media, CSV and JSON exports (staff only)
app/api/learn/            progress, private video and file streaming (students)
app/media/[...key]        public images from R2
components/admin/         admin UI (shell, tables, editors, uploader, toasts)
lib/server/               server-only modules: db, auth, crypto, rate limit,
                          audit, media, learning access, admin queries, CSV
lib/cms/                  section schemas, validation, content store, seed
content/                  built-in content (fallback and seed source), i18n
migrations/               D1 schema, applied in order by wrangler
scripts/                  db.ts (seed, owner, backup, restore), deploy guard,
                          e2e harness
e2e/worker/               platform tests run against the built Worker
```

## Request flow

1. Cloudflare routes `anlytics.pl` to the Worker. Static files come from
   Workers Static Assets without running Next.js.
2. `middleware.ts` only handles `?lang=` links (sets the language cookie and
   redirects to the clean URL; it returns immediately for every other request,
   which is the redirect-loop fix from commit 661fb4b).
3. Pages render per request. Bindings (`DB`, `MEDIA`, `PRIVATE_MEDIA`) are
   read with `getCloudflareContext()` in `lib/server/db.ts` and
   `lib/server/media.ts`.
4. Signed-in and admin responses carry `Cache-Control: private, no-store`, so
   no shared cache ever holds personal pages.

## Data model (D1, `migrations/`)

| Table | Holds |
| --- | --- |
| `users` | everyone who can sign in: role (owner, admin, editor, instructor, student), status (invited, active, suspended) |
| `sessions` | hashed session ids, absolute and idle expiry, revocation, user agent |
| `auth_tokens` | hashed single-use sign-in and invitation links |
| `rate_limits` | fixed-window counters keyed by hashes |
| `audit_log` | every significant admin action |
| `user_notes` | internal notes on students |
| `content_entries` | one row per website section: published JSON, draft JSON, who and when |
| `content_revisions` | every published version of a section |
| `app_meta` | `content_version`, bumped on every publish |
| `media` | files in R2: bucket, key, type, size, alt text (EN/AZ), status of multipart uploads |
| `courses`, `course_modules`, `lessons`, `lesson_resources` | the course catalogue; titles and texts as `{en, az}` JSON |
| `enrollments`, `enrollment_modules`, `enrollment_events` | who has access to what, until when, and the history of changes |
| `payments` | manually recorded payments (never decide access) |
| `lesson_progress` | completion and video position per student and lesson |
| `enquiries`, `enquiry_activity` | form submissions, status, assignment, notes, notification state |
| `course_applications` (0002) | what only course applications have: course, phone, experience, format, stage, and the student and enrollment it became |
| `drive_grants` (0002) | per student, Drive file and Google account: pending, granted or to be removed; manual or API; the Drive permission id and the last error |

Migration 0002 also adds `lessons.video_provider` and `video_ref` (where a
lesson's video plays from) and `users.google_email` and
`google_email_requested`. The Drive API connection is one row in `app_meta`
(`google_drive_connection`, with the refresh token encrypted by AES-GCM under
a key derived from `AUTH_SECRET`).

All queries are parameterised (`lib/server/db.ts`: `first`, `all`, `run`,
`batch`, `stmt`). Changes that belong together (a change and its audit entry)
run in one D1 batch, which is atomic.

Migrations: add a new numbered file in `migrations/`; `pnpm run deploy`
applies it before deploying. Write migrations that only add (tables, columns
with defaults), so a rollback of the Worker keeps working.

## Website content

- `lib/cms/schema.ts` describes each editable section (home, consulting,
  services, departments, training, case studies, testimonials, founder,
  resources, student hub, contact details) as typed fields with EN/AZ values.
  `ui` holds overrides of interface text (`content/i18n`).
- Editors save drafts; **Publish** copies the draft to `published`, stores a
  revision and bumps `content_version`.
- `lib/cms/store.ts` loads published content once per version per Worker
  isolate; `lib/cms/assemble.ts` merges it over the built-in content, so a
  section that was never edited shows the built-in text, and a field left
  empty falls back to it.
- If D1 cannot be read, the last loaded content (or the built-in content) is
  served, the error is logged, and Admin > Settings shows it.
- Preview: an editor's preview cookie makes their own requests render drafts.
- Validation refuses long dashes in public copy, broken placeholders, unsafe
  links and missing required fields before publishing.

Courses work the same way but live in their own tables: the public course
pages and `/learn` read published courses, modules and lessons from D1.

## Authentication and roles

- No passwords. A sign-in link is emailed; the token is 256 random bits, stored
  only as a keyed hash, valid 15 minutes (invitations 7 days), and consumed
  atomically (`UPDATE … RETURNING`), so it works once. Opening the link shows
  a confirmation button; the POST consumes it (link scanners in mail clients
  cannot use it up).
- Sessions: random id in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie
  (`__Host-` prefixed on HTTPS); only its hash is stored. Staff sessions last
  7 days with a 24-hour idle limit; student sessions 30 days with a 14-day idle
  limit. Suspending a user revokes their sessions and unused links; changing
  their email cancels unused links.
- Unknown addresses get the same response as known ones, and no email
  (no account enumeration). Persistent rate limits: 10 sign-in requests per
  15 minutes per IP and 5 per address.
- Sign-in stays disabled unless `AUTH_SECRET`, `RESEND_API_KEY` and a verified
  `RESEND_FROM` are configured. In `next dev` only, links are printed to the
  terminal.
- The first owner is created from the command line
  (`pnpm admin:create-owner`), only while no owner exists.

| Role | Can |
| --- | --- |
| Owner | everything, including team roles, owners, full backup |
| Administrator | everything except managing owners and the full backup |
| Content editor | website content, translations, website media |
| Instructor | their own courses (edit, not publish), their students' access, course media |
| Student | the portal only |

Permissions are checked on the server in every page, action and API route
(`lib/auth/roles.ts`, `lib/server/actions.ts`, `lib/server/api.ts`); the UI
only hides what the server would refuse anyway. Server actions are protected
by Next.js's origin check; export routes additionally refuse cross-site
requests (`Sec-Fetch-Site`).

## Course access

`lib/server/learning.ts` decides access per request:

- an enrollment must be active and not past its end date;
- it grants either the full course or selected modules; a module marked
  `free` is open to every enrolled student;
- a module with `release_on` in the future stays closed (titles only);
- a lesson marked `preview` opens to every enrolled student;
- only published courses, modules and lessons count;
- payments are recorded separately and never grant or remove access.

Locked modules show their title and a short explanation, never their lessons'
content. Video, caption and file routes (`/api/learn/video/<lesson>`,
`/api/learn/captions/<caption>`, `/api/learn/file/<resource>`) and the
progress, notes, quiz and solution APIs repeat the same check (through
`lessonAccess()`) and answer 404 without access; video supports HTTP Range
requests (206) for seeking and iOS playback. Quizzes are stored in
`lessons.activity_data` and marked on the server (`lib/quiz.ts`); the browser
gets the questions without the answers. Exercise solutions, and resources
flagged `solution`, are served only after the student asks for them
(recorded in `lesson_progress.revealed_at`; schema in
`migrations/0004_learning_platform.sql`).
Owners, administrators and a course's instructor can preview everything.

Lesson videos come from one provider per lesson: `r2` (the private bucket,
streamed by the route above), `gdrive`, `youtube` or `external`. A `gdrive`
lesson with `video_delivery = 'stream'` is streamed by the same route from the
Drive API (`streamDriveFile()`, with the connected account's token, Range
passed through) into the website's player (`components/learn/player/`);
with `'embed'` it uses Google's player and per-student sharing (below). Third-party
players are rendered only on the lesson page, after the access check, and
load only when the student presses play (`components/learn/EmbedPlayer.tsx`).

Google Drive access (`lib/server/drive.ts`) is reconciled, not event-driven:
`syncDriveAccess()` computes who should be able to open which Drive file
(the same rules as above, through each student's Google account) and
compares it with `drive_grants`. New needs become `pending`; ended ones
become `revoke_pending`, unless another user with the same Google account
still needs the file. It runs after every change that can affect access
(enrollments, modules, statuses, lesson videos, Google accounts) and, for
expiry dates, from admin pages at most every 10 minutes. With the Drive API
connected (`lib/server/drive-api.ts`, scope `drive.file`), pending work is
then carried out one call at a time; otherwise it is listed on the Video
sharing page for the team. See `docs/GOOGLE-DRIVE.md`.

## Media

- Public bucket (`MEDIA`): website images and public PDFs, served at
  `/media/<key>` with long cache lifetimes (keys are unique per upload).
- Private bucket (`PRIVATE_MEDIA`): videos and lesson files, never served
  directly.
- Uploads go from the browser to `/api/admin/uploads` in 10 MiB parts (R2
  multipart), three at a time, with progress and resume. The server checks
  the role, the file type by content (magic bytes) and the size.
- A file in use (website section, course image, lesson) cannot be deleted.

## Enquiries

The form endpoints validate input, then store the enquiry in D1 **before**
answering. Only a stored enquiry gets a success message with its reference.
The submission id sent by the browser is unique in the table, so a retry
returns the original reference instead of a duplicate. The team notification
email is sent afterwards in the background (`waitUntil`), with an idempotency
key; its status is shown in the admin panel and can be retried.

Course applications (`/api/applications`) are enquiries of kind
`application` or `waitlist` (the server decides which from the course's
"taking applications" setting) with a `course_applications` row written in
the same batch. They are listed under Course applications, not Enquiries.

## Security summary

- Secrets exist only as Worker secrets (`wrangler secret put`); nothing secret
  is sent to the browser. `scripts/check-deploy-env.mjs` blocks a deploy that
  would bundle secret values from `.env` files.
- SQL is parameterised; user text is rendered by React (escaped); lesson text
  uses a small Markdown renderer that builds React elements, never HTML
  strings; links must be http(s), site-relative or mailto.
- Response headers: HSTS, `X-Frame-Options: SAMEORIGIN`,
  `frame-ancestors 'self'`, `form-action 'self'`, `object-src 'none'`,
  `nosniff`, a strict referrer policy.
- IDs in URLs are random UUIDs, and every lookup is also scoped by the
  signed-in user's permissions (no access by guessing IDs).

## Sanity removal

Removed: the Studio (`/studio`, now redirecting to `/admin/login`), all
`sanity`, `next-sanity` and `@sanity/*` packages, schemas, queries, the draft
mode routes and the revalidation webhook, the Upstash rate limiter and KV
store, and the old Sanity-based portal. The public dataset of project
`ytrbxf0q` held no documents when checked, so there was nothing to import;
the private dataset could not be checked without a token. The site's content
before this change came from the typed files in `content/data`, which
`pnpm db:seed` copies into D1, after verifying the copy reproduces the site
exactly. The Sanity project itself was not touched; delete it from
sanity.io/manage once you are sure nothing is needed from it.

Leftover settings to remove by hand: the `NEXT_PUBLIC_SANITY_*`,
`SANITY_API_READ_TOKEN` and `SANITY_REVALIDATE_SECRET` variables in Vercel
and in local `.env.local` files, and the webhook in the Sanity project.
