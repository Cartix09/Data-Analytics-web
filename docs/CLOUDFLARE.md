# Cloudflare: resources, secrets and deployment

The site runs as one Cloudflare Worker, `anlytics-pl`, built with OpenNext
(`@opennextjs/cloudflare`). Everything about it is version controlled in
`wrangler.jsonc` and `open-next.config.ts`; the dashboard only holds secrets
and the Git connection.

```
Browser ──> anlytics.pl (Cloudflare) ──> Worker anlytics-pl
                                           ├─ ASSETS          static files (.open-next/assets)
                                           ├─ DB              D1 "anlytics": content, courses, users, enquiries, audit log
                                           ├─ MEDIA           R2 "anlytics-media": public website images, served at /media/<key>
                                           ├─ PRIVATE_MEDIA   R2 "anlytics-private": course videos and files, served only
                                           │                  through /api/learn/* after an access check
                                           └─ WORKER_SELF_REFERENCE  the Worker itself (OpenNext)
Email: Resend HTTPS API (sign-in links, invitations, enquiry notifications)
```

Nothing below changes DNS, the domain, or the existing Worker's name.
Resource IDs are not secrets and may be committed. Secret values are never
committed and never placed in `wrangler.jsonc`.

---

## 0. What is already done in the repository

- `wrangler.jsonc`: Worker name `anlytics-pl`, compatibility date
  `2026-12-01`, `nodejs_compat`, `global_fetch_strictly_public`, static
  assets, `WORKER_SELF_REFERENCE`, observability, `SITE_URL`, and the D1 and
  R2 bindings. A separate `preview` environment (`anlytics-pl-preview`) with
  its own database and buckets.
- `open-next.config.ts`: the read-only static-assets cache. Pages render per
  request (language cookie, signed-in users) and website content carries its
  own version check in D1, so no KV or R2 cache bucket is needed. This
  removes the "incomplete cache config" warning.
- `worker/index.ts`: the Worker entry (`main` in `wrangler.jsonc`). It puts
  the edge cache for public pages (`worker/edge-cache.ts`, section 7) in front
  of the OpenNext worker. The bundle is minified (`"minify": true`).
- `package.json`: pinned `next`, `@opennextjs/cloudflare` and `wrangler`
  versions that satisfy each other's peer ranges; `"name": "anlytics-pl"`;
  `"packageManager": "pnpm@10.11.1"`.
- `migrations/0001_initial.sql`: the whole schema (see `docs/ARCHITECTURE.md`).
- `migrations/0002_applications_video_providers_drive.sql`: course applications,
  the video source of each lesson (Google Drive, YouTube, private upload, other
  player) and Google Drive sharing records. It only adds tables and columns and
  copies existing data into them (applications from earlier course enquiries,
  the video source of existing lessons); nothing is deleted or changed.
  `pnpm run deploy` applies it with the first deploy that includes it.

## 1. One-time setup (about 20 minutes)

Run these from the repository folder on your Mac.

```bash
npx wrangler login                     # opens the browser; choose the account that owns anlytics.pl
npx wrangler whoami                    # confirm the account
```

**Decide first: data location.** The commands below create the database and
buckets in Cloudflare's **EU jurisdiction** (`--jurisdiction eu`), so student
and enquiry data is stored and processed in the EU. This cannot be changed
after a bucket or database is created. Cloudflare's pricing lists no surcharge
for it, but does not say so explicitly; check the R2 pricing page if in doubt.
To use the default location instead, leave out `--jurisdiction eu` and delete
the `"jurisdiction": "eu"` lines in `wrangler.jsonc`.

### 1A. D1 database (free plan: 5 GB, 5 million reads a day)

```bash
npx wrangler d1 create anlytics --jurisdiction eu
```

Copy the `database_id` it prints into `wrangler.jsonc`, replacing the
placeholder `SET-ME-wrangler-d1-create-anlytics`:

```jsonc
{ "binding": "DB", "database_name": "anlytics", "database_id": "<paste here>", "migrations_dir": "migrations" }
```

Commit that change. The placeholder is deliberate: a Worker deployed with a
D1 binding that has no id makes Cloudflare create a new, empty database
automatically (also when the deploy is started from GitHub). With the
placeholder, any deploy stops with a clear error until the real id is in. Then create the tables and the starting content:

```bash
npx wrangler d1 migrations apply DB --remote     # creates the tables
pnpm db:seed --remote --dry-run                  # shows what would be inserted
pnpm db:seed --remote                            # copies the current website text and courses into D1
```

The seed uses `INSERT OR IGNORE`, so running it again never changes anything
already there. Before writing, it checks that the seeded content reproduces
the current website exactly.

### 1B. R2 buckets (needs approval: see "Costs")

R2 must be enabled once in the dashboard (R2 Object Storage > Purchase R2 /
Enable). Cloudflare asks for a payment method even though usage within the
free allowance (10 GB stored, 1 million writes and 10 million reads a month)
is not charged. **Do this only after you have approved it.**

```bash
npx wrangler r2 bucket create anlytics-media --jurisdiction eu
npx wrangler r2 bucket create anlytics-private --jurisdiction eu
```

Leave both buckets **private** (no public bucket URL, no r2.dev access). The
Worker serves website images itself at `/media/...` and course files only to
students with access.

Until R2 exists, the website, sign-in, courses, students and enquiries all
work; uploading images and lesson videos does not, and the admin panel says so
in Settings.

### 1C. Secrets

```bash
openssl rand -base64 48 | npx wrangler secret put AUTH_SECRET     # piped: the value is never shown
npx wrangler secret put RESEND_API_KEY        # paste the key when asked
npx wrangler secret put RESEND_FROM           # e.g. ANLYTICS <hello@anlytics.pl>  (domain verified in Resend)
npx wrangler secret put CONTACT_TO_EMAIL      # where enquiry notifications go
# optional, Google Sheet copy of enquiries:
npx wrangler secret put ENQUIRY_WEBHOOK_URL
npx wrangler secret put ENQUIRY_WEBHOOK_SECRET
# optional, automatic Google Drive sharing of course videos (docs/GOOGLE-DRIVE.md):
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put GOOGLE_PICKER_API_KEY
npx wrangler secret put GOOGLE_PROJECT_NUMBER
```

Sign-in (admin and student portal) stays switched off until `AUTH_SECRET`,
`RESEND_API_KEY` and `RESEND_FROM` are all set **and** the sender's domain is
verified in Resend. This is deliberate: without working email nobody could
receive a sign-in link, and there is no password fallback to abuse.

Changing `AUTH_SECRET` later signs everyone out and invalidates unused links.

### 1D. The first owner account

```bash
pnpm admin:create-owner alish@example.com --name "Alish Niftaliyev" --remote
```

(Use Alish's real address.) This only works while no owner exists. No password
or token is created: the owner opens https://anlytics.pl/admin/login, enters
the address, and clicks the emailed link. Further team members are invited
from Admin > Team.

### 1E. Workers Builds (the GitHub connection)

Workers & Pages > `anlytics-pl` > Settings > Builds (the current values and
what is still to change are in `docs/PRODUCTION-CHECKLIST.md` section H):

| Setting | Value |
| --- | --- |
| Build command | `pnpm run build:worker` |
| Deploy command | `pnpm run deploy` |
| Builds for Preview branches ("Previews Base" tab) | off (recommended). The tab keeps its own build commands, variables and bindings: before turning it on, set its build command to `pnpm run build:worker` and check which database and buckets previews would use; assume production data unless it shows otherwise |
| Root directory | `/` |
| Build variables | `PNPM_VERSION=10.11.1` (keep; harmless and explicit) |

Remove the old temporary build command that renamed the package: the
repository now names it `anlytics-pl` itself.

**Branch versions use production data.** A version uploaded from a branch
runs with this Worker's bindings: the production database and buckets.
Anything done on its version URL (signing in, editing, uploading) changes
real data. That is why `pnpm run upload` applies no migrations: a branch
must never change the production schema before it is merged. If a branch
adds a migration, its version URL errors on the new tables until the merge,
which is expected. Test larger changes in the preview environment
(section 2), or keep "Builds for Preview branches" off (its state on
23 December 2026).

**Order matters.** Change these settings and finish steps 1A to 1D *before*
merging this branch into `main`. Until then, keep `main` as it is: the
current site keeps running unchanged. If "Builds for non-production
branches" is on, pushing the branch may start a build; with the placeholder
database id that build fails at its upload step rather than creating a
database. A failed branch build does not affect the live site.

`pnpm run deploy` (not `pnpm deploy`, which is a different, built-in pnpm
command) does three things in order:

1. `scripts/check-deploy-env.mjs` stops if the D1 id in `wrangler.jsonc` is
   still the placeholder, or if `.env`, `.env.local` or `.env.production` on
   the build machine contain secret-looking values, because OpenNext would
   copy them into the Worker bundle. It prints names only.
2. `wrangler d1 migrations apply DB --remote` applies any new migration.
   Applied migrations are recorded in D1 and never run twice.
3. `opennextjs-cloudflare deploy` uploads and activates the Worker.

**The build token needs D1 access.** The token this account's builds use,
`anlytics-deployment`, already has **D1 Edit** (checked 23 December 2026). A
token Workers Builds creates by default may have Workers Scripts, KV and R2
permissions but not D1, and step 2 would fail with it. In that case, once: Settings > Build > API token shows which token the
builds use; open My Profile > API Tokens, edit that token, and add
**Account > D1 > Edit** for this account. (Alternatively, keep the deploy
command as `npx opennextjs-cloudflare deploy` and apply migrations yourself
with `npx wrangler d1 migrations apply DB --remote` before merging a change
that adds one.)

## 2. Preview environment (optional, recommended before big changes)

A second Worker, `anlytics-pl-preview`, with its own database and buckets,
so testing never touches production data. First replace `SET-ME` in the
preview `SITE_URL` in `wrangler.jsonc` with the account's workers.dev
subdomain (shown under Workers & Pages > Overview); the deploy stops until
you do. Then:

```bash
npx wrangler d1 create anlytics-preview --jurisdiction eu    # replace SET-ME-wrangler-d1-create-anlytics-preview in wrangler.jsonc
npx wrangler r2 bucket create anlytics-media-preview --jurisdiction eu
npx wrangler r2 bucket create anlytics-private-preview --jurisdiction eu
openssl rand -base64 48 | npx wrangler secret put AUTH_SECRET --env preview
npx wrangler secret put RESEND_API_KEY --env preview   # and RESEND_FROM, CONTACT_TO_EMAIL
pnpm run build:worker && pnpm run deploy:preview
pnpm db:seed --remote --env preview
pnpm admin:create-owner you@example.com --name "Your name" --remote --env preview
```

It runs at `https://anlytics-pl-preview.<subdomain>.workers.dev` and tells
search engines not to index it.

## 3. Working locally

| Command | What runs | Data |
| --- | --- | --- |
| `pnpm dev` | Next.js dev server, port 3000 | local D1 and R2 emulated by Wrangler in `.wrangler/state` |
| `pnpm preview` | the real Worker bundle in `workerd`, port 8787 | same local state |
| `pnpm test:worker` | the built Worker on port 8799, a mock email API, and the Playwright platform tests | a throwaway database in `.wrangler/e2e-state`, recreated each run |

First time:

```bash
pnpm install
pnpm db:migrate:local
pnpm db:seed
pnpm admin:create-owner you@example.com --name "Your name"
pnpm dev
```

In `pnpm dev`, sign-in links are printed in the terminal instead of emailed
(only in development, and only while email is not configured). Secrets for
`pnpm preview` go in `.dev.vars` (copy `.dev.vars.example`); that file is
git-ignored and never bundled.

## 4. Deploying a change

1. Work on a branch; run `pnpm typecheck`, `pnpm lint`, `pnpm build`,
   `pnpm run build:worker` and `pnpm test:worker`.
2. Optionally `pnpm run deploy:preview` and check the preview Worker.
3. Merge to `main`. Workers Builds builds and runs `pnpm run deploy`.
4. If something is wrong: Workers & Pages > `anlytics-pl` > Deployments >
   choose the previous version > Rollback. A rollback does not undo database
   migrations; migrations in this project only ever add tables or columns, so
   the previous version keeps working.

## 5. Backups

See `docs/OPERATIONS.md`. In short: `pnpm db:backup --remote` writes a full
SQL file to `backups/` (git-ignored), and `pnpm db:restore <file>` restores it
into a new, isolated local database to check it. D1 also keeps point-in-time
history ("Time Travel": 7 days on the Free plan, 30 days on Workers Paid):
`npx wrangler d1 time-travel restore anlytics --timestamp <ISO time>`.

## 6. Costs and limits (as of December 2026; check Cloudflare's pricing page)

| Item | Free allowance | What we use | Paid only if |
| --- | --- | --- | --- |
| Workers (Free plan) | 100,000 requests a day, 10 ms CPU per request, 3 MiB compressed Worker | bundle is about 1.7 MiB compressed | traffic or CPU grows past the free plan; Workers Paid is USD 5/month |
| D1 | 5 GB, 5 M rows read and 100 k rows written a day | well under 1% at current traffic | far beyond current needs |
| R2 | 10 GB stored, 1 M writes and 10 M reads a month, free egress | images, PDFs and course videos | more than 10 GB of video (about USD 0.015 per GB-month beyond) |
| Resend | 3,000 emails a month, 100 a day | sign-in links and notifications | volume grows |

Two limits to know:

- **Upload size.** A single request to a Worker may carry at most 100 MB on
  the Free and Pro plans. Uploads therefore go in 10 MiB parts (R2 multipart),
  so lesson videos of several GB work.
- **CPU time.** The Free plan allows 10 ms of CPU per request. Rendering a
  page with Next.js takes far more (30 to 450 ms measured in January 2027,
  most of it on a Worker instance's first request), and Cloudflare answers
  "Worker exceeded CPU time limit" (503) when that happens too often. The
  edge cache (section 7) serves repeat views of public pages without
  rendering. Pages that cannot be cached (signed-in students, the admin
  panel) still render; if those errors come back there, Workers Paid raises
  the limit to 30 seconds. That is a billing decision for Alish.

No paid video service (Stream, Mux) is used. Videos stream from the private
R2 bucket with byte-range support; they can be downloaded by a student who
has access. There is no DRM.

## 7. Edge cache for public pages

`worker/edge-cache.ts` stores rendered public pages in Cloudflare's cache (the
free Cache API, one copy per Cloudflare data centre) and serves repeat views
without running Next.js. The response header `x-anl-cache` shows what
happened: `HIT` (from the cache), `MISS` (rendered, now stored) or `SKIP`
(rendered, not storable, such as a 404). No header: the request was not
eligible.

- **Cached:** the marketing pages (home, about, consulting, corporate
  training, courses and each course, resources, contact, legal, login), their
  link prefetches, `/bootcamp` and `/bootcamp/en`, `sitemap.xml`,
  `robots.txt`, and public website images (`/media/img/...`).
- **Never cached:** any request with a session cookie (signed-in students and
  staff) or the preview cookie, everything under `/admin`, `/learn` and
  `/api` (so course videos, files and progress), anything but GET, a
  response that sets a cookie, anything but status 200, and addresses with
  query parameters other than ad tags (`utm_*`, `fbclid`, `gclid` and
  similar, which are ignored) and the few the pages read.
- **Languages:** the cache key holds the language from the same cookie the
  pages use (English without one; the bootcamp by its address). Before a page
  is stored, its `<html lang>` is checked against the key, so an Azerbaijani
  page can never be stored as the English one.
- **Publishing:** every publish or change in the admin panel that shows on
  the website (website text, courses and modules, the bootcamp, website
  images, and enrolments, which set the bootcamp's places left) bumps
  `app_meta.content_version`. That number is part of the key, so the next
  view renders fresh everywhere. Nothing needs purging.
- **Deploys:** the key also holds the build and the deployed version, so a new
  deploy never serves pages from the previous one.
- **Expiry:** pages after an hour at most (the footer year), the bootcamp
  pages after a minute (their prices change on set dates).
- **Failures:** if the cache or the version check fails, the page renders as
  if there were no cache.

Tests: `e2e/worker/edge-cache.spec.ts` (`pnpm test:worker -- edge-cache.spec`).
To measure production carefully (read-only GET requests, a few per second):
`node scripts/perf/load-check.mjs https://anlytics.pl --label=<name>` while
`npx wrangler tail anlytics-pl --format json --header x-anl-bench:<name> | python3 scripts/perf/tail-cpu.py`
records the CPU time of those requests only; `node scripts/perf/page-weight.mjs`
measures page weight and paint timings on a throttled phone and a desktop.

Social preview images are static files in `public/og/` (drawn in
`scripts/og/*.tsx`; after changing a design run `pnpm og:render`), so the
Worker carries no image renderer.
