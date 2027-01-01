# Production setup checklist

One ordered list for switching the new platform on at https://anlytics.pl.
Details and background are in `docs/CLOUDFLARE.md`, `docs/SETUP.md`,
`docs/GOOGLE-CALENDAR.md` and `docs/GOOGLE-DRIVE.md`; this page is the order
to do things in and how to check each one.

The live site still runs the previous version from `main`. The new platform
is on the branch `feature/custom-admin-platform`.

Ground rules:

- Nothing here changes the nameservers, the website's DNS records, the domain
  or the existing Worker `anlytics-pl`. The Vercel fallback stays.
- Steps marked **Approval** need an explicit yes first: they add a payment
  method, DNS records or a paid plan.
- Secret values go only into `npx wrangler secret put` (it asks for the
  value). Never into Git, `wrangler.jsonc`, chat or email.
- Run commands from the repository folder on the Mac, on the branch
  `feature/custom-admin-platform`.

---

## Learning platform (January 2027, branch `feature/integrated-lms`)

Not merged or deployed yet: needs an explicit approval. Deploying through
Workers Builds applies `migrations/0004_learning_platform.sql` (additive:
new columns and tables only) before the new version goes live. What to set up
afterwards (Google Cloud for Drive videos in the website's player, approval
for R2 beyond 10 GB, a first real test on phones):
[`LEARNING-PLATFORM.md`](LEARNING-PLATFORM.md), section 7.

---

## Status at a glance (checked 23 December 2026, read-only)

### Done

| Step | What was checked |
| --- | --- |
| D1 database `anlytics` | Real id in `wrangler.jsonc` (pushed). Both migrations applied (`migrations list` reports nothing to apply); all 23 tables exist. |
| Website content in D1 | 11 website sections, 5 courses and 8 modules, identical to what the current code seeds. No users, lessons, media or enquiries yet. |
| R2 buckets | `anlytics-media` and `anlytics-private` in the EU jurisdiction (location EEUR), empty, r2.dev access off, no custom domain. No duplicates outside the EU. |
| Resend DNS | DKIM (`resend._domainkey`), the `send` MX and SPF records resolve publicly. |
| Secret `RESEND_API_KEY` | Set on `anlytics-pl` (names checked only). |
| Build token | `anlytics-deployment` has D1 Edit, Workers Scripts Edit and Workers R2 Storage Edit, so `pnpm run deploy` can apply migrations. |
| Preview branch builds | "Builds for Preview branches" is off, so branch pushes never build against the production database. |
| Worker size | 1.67 MiB compressed (`wrangler deploy --dry-run`, January 2027; 2.69 MiB before the bundle was minified and the social images became static files), under the 3 MiB Workers Free limit. Check the size before merging a large new dependency. |
| DMARC | `_dmarc` TXT `v=DMARC1; p=none;` added on 1 January 2027 (monitoring only: delivery is unchanged). No other email record was changed. |

### Remaining before launch (required)

1. **Resend:** domain shows **Verified** in Resend (section E). The DMARC
   record is in place.
2. **Secrets:** `AUTH_SECRET` and `RESEND_FROM` (section F). Without them
   the admin and student sign-in stay off in production.
3. **Workers Builds commands:** replace the old build and deploy commands
   (section H). With the current ones a merge would not build the new site.
4. **Owner account** for Alish (section I).
5. **Review, merge and deploy** (section L), then the checks in section M.

This branch (`feature/new-year-bootcamp-platform`) also carries the bootcamp
campaign (`docs/bootcamp-campaign.md`). It adds migration
`0003_bootcamp_campaign.sql` (one new table, two new columns, no data
changed), which `pnpm run deploy` applies before the new code goes live. The
campaign starts hidden. With it the Worker is 2.61 MiB compressed
(`wrangler deploy --dry-run`, 31 December 2026), still under the 3 MiB
Workers Free limit.

`CONTACT_TO_EMAIL` waits for the business mailbox. The site can launch
without it (rehearsed locally on the built Worker): enquiries and
applications are stored and listed in the admin, no team email is sent, and
confirmations to customers do not invite a reply (there is no inbox to
receive one). Until it is set, check Admin > Enquiries and Applications
daily. Setting it later needs no deploy.

### Optional integrations

- Google Calendar booking link (section K). Until set, booking buttons offer
  WhatsApp and the enquiry form.
- Automatic Google Drive sharing (section K). Manual sharing works without it.
- Copy of enquiries to a Google Sheet (`ENQUIRY_WEBHOOK_URL`, section F).
- A separate preview Worker (section J).

---

## A. Decisions and approvals

- [x] **Data location:** D1 and R2 in Cloudflare's EU jurisdiction. Done.
- [x] **Approval: R2.** Enabled. Usage within the free allowance (10 GB
      stored, 1 million writes and 10 million reads a month) is not charged.
- [x] **Approval: Resend DNS records.** The DKIM, SPF and MX records are in
      place, and DMARC since 1 January 2027 (section E).
- [ ] The owner's email address (Alish) and the inbox for enquiry
      notifications (waiting for the business mailbox).
- [ ] The sender, for example `ANLYTICS <hello@anlytics.pl>`. Replies to it
      go nowhere until anlytics.pl has a mailbox; the site never asks people
      to reply to it.
- [ ] Plans stay free: Workers Free, D1 free, Resend free (3,000 emails a
      month, 100 a day). Nothing in this list needs a paid plan. On Workers
      Free each request may use 10 ms of CPU: check for "exceeded CPU" errors
      after the deploy (section M). If they appear, Workers Paid ($5 a month)
      raises the limit: **Approval**.

## B. Cloudflare login

```bash
npx wrangler login      # choose the account that owns anlytics.pl
npx wrangler whoami     # check the account name
```

## C. D1 database (done)

- [x] `npx wrangler d1 create anlytics --jurisdiction eu`; id committed in
      `wrangler.jsonc`.
- [x] Branch builds decided: preview branch builds are off (section H).
- [x] Tables created:

```bash
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 migrations list DB --remote     # expect: no migrations to apply
```

- [x] Website text and courses copied in:

```bash
pnpm db:seed --remote --dry-run     # shows what would be inserted
pnpm db:seed --remote               # INSERT OR IGNORE: safe to repeat
```

Local development files its own database under the database id, so after
the id changed, `pnpm dev` (and any running `wrangler dev`) starts with an
empty local database. Rebuild it with `pnpm db:migrate:local`, `pnpm db:seed`
and `pnpm admin:create-owner <address> --name "<name>"`. Without `--remote`
these only touch `.wrangler/state` on your Mac.

## D. R2 buckets (done)

- [x] R2 enabled; buckets created:

```bash
npx wrangler r2 bucket list --jurisdiction eu    # both listed
npx wrangler r2 bucket dev-url get anlytics-media --jurisdiction eu    # "disabled"
```

- [x] Both private: no public bucket URL, no r2.dev access. The Worker
      serves images at `/media/...` and course files only after an access
      check.

## E. Resend (email)

- [x] Account and API key (permission **Sending access**); key stored as
      `RESEND_API_KEY`.
- [x] Domain `anlytics.pl` added; its DKIM, SPF and MX records are published.
- [ ] Resend shows the domain as **Verified**.
- [x] DMARC in Cloudflare > anlytics.pl > DNS > Records: name `_dmarc`,
      type TXT, value `v=DMARC1; p=none;`, DNS only. Added 1 January 2027;
      existing records unchanged.

## F. Secrets (Worker `anlytics-pl`)

| Name | Status | Needed for | Value |
| --- | --- | --- | --- |
| `RESEND_API_KEY` | set | all email | the key from step E |
| `AUTH_SECRET` | **to set** | sign-in, sessions, encrypting the Drive connection | 48 random bytes, generated below |
| `RESEND_FROM` | **to set** | sender; sign-in stays off without a verified sender | `ANLYTICS <hello@anlytics.pl>` |
| `CONTACT_TO_EMAIL` | waiting for the mailbox | team notifications and the reply-to of confirmations | the team inbox |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | optional | Google Sheet copy | `docs/SETUP.md` section 2 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_PICKER_API_KEY`, `GOOGLE_PROJECT_NUMBER` | optional | automatic Drive sharing | section K |

```bash
openssl rand -base64 48 | npx wrangler secret put AUTH_SECRET    # the value is never shown
npx wrangler secret put RESEND_FROM
npx wrangler secret put CONTACT_TO_EMAIL                         # once the mailbox exists
npx wrangler secret list                                         # names only
```

Each `secret put` saves a new version of the Worker that is live at once.
Before the merge that is still the old site, which ignores these values, so
setting them early is harmless.

Sign-in (admin and student portal) switches on only when `AUTH_SECRET`,
`RESEND_API_KEY` and `RESEND_FROM` are set **and** the domain is verified.
Changing `AUTH_SECRET` later signs everyone out.

Never set in production: `RESEND_API_BASE`, `GOOGLE_TEST_BASE`, `LEARN_DEMO`
(test-only; the first two are ignored unless they point at localhost).

## G. Plain variables

- [x] `SITE_URL=https://anlytics.pl` is in `wrangler.jsonc` `vars`.
- [x] Build variable in Workers Builds: `PNPM_VERSION=10.11.1` (set).
- [ ] Do not set `NEXT_PUBLIC_BOOKING_URL` or `NEXT_PUBLIC_CONTACT_EMAIL` in
      production: the booking link, WhatsApp number and public email are
      edited in the admin panel.

## H. Workers Builds (Workers & Pages > `anlytics-pl` > Settings > Builds)

Current settings (23 December 2026) and what they must become:

| Setting | Now | Change to |
| --- | --- | --- |
| Git repository, production branch | `Cartix09/Data-Analytics-web`, `main` | keep |
| Build command | `node -e '...'` (renames the package) `&& pnpm run build` | `pnpm run build:worker` |
| Deploy command | `npx wrangler deploy` | `pnpm run deploy` |
| Root directory | `/` | keep |
| API token | `anlytics-deployment` (D1 Edit included) | keep |
| Build variable | `PNPM_VERSION=10.11.1` | keep |
| Builds for Preview branches | off | keep off |

- [ ] Change the build and deploy commands just before the merge (they only
      run when `main` changes). `pnpm run build` is only `next build`: it does
      not produce the Worker bundle, and `npx wrangler deploy` would skip the
      pre-deploy check and the migrations.
- [x] The build token can edit D1.
- [x] Preview branch builds are off. The "Previews Base" tab keeps its own
      commands, variables and bindings; before ever turning previews on,
      check which database and buckets they would use, and assume production
      data unless it shows otherwise.

`pnpm run deploy` checks the D1 id and refuses secrets in local `.env` files,
applies new migrations, then deploys. Deploy through Workers Builds (merge to
`main`), not from the Mac: the Mac's `.env.local` holds keys and the check
refuses it.

The first deploy replaces the Worker's settings with those in
`wrangler.jsonc`: the D1 and R2 bindings appear, the unused `IMAGES` binding
of the old site goes away (the new site serves images as they are), and
secrets stay.

## I. First owner

```bash
pnpm admin:create-owner <alish's address> --name "Alish Niftaliyev" --remote
```

Works only while no owner exists. No password or token is created. Others
are invited later from Admin > Team. Sign-in links arrive once section F is
complete and the deploy is live.

## J. Optional: the preview Worker

A separate `anlytics-pl-preview` with its own database and buckets, to try
the new version without touching production data: `docs/CLOUDFLARE.md`
section 2. Not required.

## K. Google, WhatsApp and booking

- [ ] **WhatsApp:** the number defaults to +48 502 909 557. Check it in
      Admin > Website content > Contact details and links (WhatsApp) after
      the first deploy.
- [ ] Optional, **Booking (Alish):** create the Google Calendar appointment
      schedule and paste its link in Admin > Website content > Contact
      details and links > Google Calendar booking page
      (`docs/GOOGLE-CALENDAR.md`). Until then booking buttons offer WhatsApp
      and the enquiry form.
- [x] **Course videos in Google Drive:** manual sharing works with no setup
      (Admin > Video sharing lists what to share and remove).
- [ ] Optional, **automatic sharing:** Google Cloud project, OAuth client
      (origin `https://anlytics.pl`, redirect
      `https://anlytics.pl/api/admin/google/callback`), scopes `drive.file`,
      `openid`, `userinfo.email`, app published **In production**, Picker API
      key restricted to `https://anlytics.pl/*`; the four `GOOGLE_*` secrets
      (step F); then Admin > Video sharing > Connect Google Drive. Steps:
      `docs/GOOGLE-DRIVE.md` section 3. Tested only against a stand-in so
      far: do the first real test (section 6 there) before telling students.

## L. Merge and deploy (only after review and sections E, F, H and I)

- [ ] Local review of the branch done and approved.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm run build:worker`,
      `pnpm test:worker` pass on the branch.
- [ ] Workers Builds commands changed (section H).
- [ ] Open a pull request `feature/custom-admin-platform` > `main`, review,
      merge. Workers Builds builds and runs `pnpm run deploy`.
- [ ] Watch the build log: `0003_bootcamp_campaign.sql` applied (0001 and
      0002 are already in), then the deploy. If the migration fails, the
      deploy stops and the running site is unchanged.

## M. Checks after the first deploy

- [ ] https://anlytics.pl in English and Azerbaijani; WhatsApp button opens
      with the page's message.
- [ ] https://anlytics.pl/admin/login with the owner's address: the link
      arrives and signs in.
- [ ] Admin > Settings: every check green except the ones you chose to leave
      for later; **Send a test email** arrives.
- [ ] A test enquiry and a course application with your own address: both in
      the admin, the confirmation in your inbox, and (once
      `CONTACT_TO_EMAIL` is set) the team notification.
- [ ] A test student (your second address) with one module granted: the
      invitation arrives, `/learn` shows only that module.
- [ ] Upload a small image in Admin > Media.
- [ ] Workers & Pages > `anlytics-pl` > Observability: no "exceeded CPU" or
      other errors over the first day.
- [ ] A Drive lesson: the first real test in `docs/GOOGLE-DRIVE.md` section 6.
- [ ] Booking buttons open the calendar page (once the link is set).
- [ ] First backup: `pnpm db:backup --remote` (written to `backups/`,
      git-ignored).
- [ ] Admin > Bootcamp 2027 shows **Hidden**, and https://anlytics.pl/bootcamp
      answers 404 until Alish publishes the offer and goes live
      (`docs/bootcamp-campaign.md`, "Launch with the admin platform").

## N. If something goes wrong

- Workers & Pages > `anlytics-pl` > Deployments > previous version >
  **Rollback**. Migrations only add tables and columns, so the previous
  version keeps working.
- The Vercel copy remains as a fallback.
- Database history: `npx wrangler d1 time-travel restore anlytics --timestamp <ISO time>`
  (7 days on the Free plan).

## O. Content still needed from Alish

About page photo, bio, experience and qualifications; consulting content;
written permission for any client work, results or testimonials before they
are published.
