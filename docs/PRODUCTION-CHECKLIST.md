# Production setup checklist

One ordered list for switching the new platform on at https://anlytics.pl.
Details and background are in `docs/CLOUDFLARE.md`, `docs/SETUP.md`,
`docs/GOOGLE-CALENDAR.md` and `docs/GOOGLE-DRIVE.md`; this page is the order
to do things in and how to check each one.

**Status (December 2026):** none of the steps below has been done. The live
site still runs the previous version from `main`. The new platform is on the
branch `feature/custom-admin-platform`.

Ground rules:

- Nothing here changes the nameservers, the website's DNS records, the domain
  or the existing Worker `anlytics-pl`. The Vercel fallback stays.
- Steps marked **Approval** need an explicit yes first: they add a payment
  method or DNS records.
- Secret values go only into `npx wrangler secret put` (it asks for the
  value). Never into Git, `wrangler.jsonc`, chat or email.
- Run commands from the repository folder on the Mac, on the branch
  `feature/custom-admin-platform`.

---

## A. Decisions and approvals (before anything else)

- [ ] **Data location:** D1 and R2 in Cloudflare's EU jurisdiction
      (`--jurisdiction eu`). Permanent once created. To use the default
      location instead, leave out `--jurisdiction eu` below and remove the
      `"jurisdiction": "eu"` lines from `wrangler.jsonc`.
- [ ] **Approval: R2.** Enabling R2 asks for a payment method. Usage within
      the free allowance (10 GB stored, 1 million writes and 10 million reads
      a month) is not charged. Needed only for uploading images and private
      videos; Google Drive and YouTube lessons work without it.
- [ ] **Approval: Resend DNS records.** Verifying `anlytics.pl` in Resend
      means adding its email authentication records in Cloudflare DNS. They
      do not touch the website's records.
- [ ] The owner's email address (Alish) and the inbox for enquiry
      notifications.
- [ ] The sender, for example `ANLYTICS <hello@anlytics.pl>`.
- [ ] Plans stay free: Workers Free, D1 free, Resend free (3,000 emails a
      month, 100 a day). Nothing in this list needs a paid plan.

## B. Cloudflare login

```bash
npx wrangler login      # choose the account that owns anlytics.pl
npx wrangler whoami     # check the account name
```

## C. D1 database

```bash
npx wrangler d1 create anlytics --jurisdiction eu
```

- [ ] Copy the printed `database_id` into `wrangler.jsonc`, replacing
      `SET-ME-wrangler-d1-create-anlytics`. IDs are not secrets.
- [ ] **Before committing the id**, decide about branch builds (section H):
      once the id is in, any uploaded branch version runs against the
      production database.
- [ ] Commit and push the id on `feature/custom-admin-platform`.
      Local development files its own database under this id too, so the
      next `pnpm dev` (and any running `wrangler dev`) starts with an empty
      local database. Rebuild it with `pnpm db:migrate:local`, `pnpm db:seed`
      and `pnpm admin:create-owner <address> --name "<name>"`. Without
      `--remote` these only touch `.wrangler/state` on your Mac.
- [ ] Create the tables (both migrations):

```bash
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 migrations list DB --remote     # expect: no migrations to apply
```

  `0001_initial.sql` creates the schema; `0002_applications_video_providers_drive.sql`
  adds course applications, lesson video sources and Drive sharing records.
  Both only add; nothing is deleted.

- [ ] Copy the current website text and courses into D1:

```bash
pnpm db:seed --remote --dry-run     # shows what would be inserted
pnpm db:seed --remote               # INSERT OR IGNORE: safe to repeat
```

## D. R2 buckets (**Approval**)

- [ ] Dashboard: R2 Object Storage > enable (asks for the payment method).

```bash
npx wrangler r2 bucket create anlytics-media --jurisdiction eu
npx wrangler r2 bucket create anlytics-private --jurisdiction eu
npx wrangler r2 bucket list --jurisdiction eu    # both listed
```

- [ ] Leave both private: no public bucket URL, no r2.dev access. The Worker
      serves images at `/media/...` and course files only after an access
      check.

## E. Resend (email)

- [ ] Create the account (ideally with the enquiry inbox). API Keys > Create,
      permission **Sending access**. Copy it straight into step F.
- [ ] Domains > Add domain `anlytics.pl`, region **EU (Ireland)**.
- [ ] **Approval:** in Cloudflare > anlytics.pl > DNS > Records, add exactly
      the records Resend lists (DKIM and SPF as TXT, an MX for bounces),
      proxy **off** (grey cloud). Add DMARC: name `_dmarc`, type TXT, value
      `v=DMARC1; p=none;`. Do not edit or delete existing records.
- [ ] Wait until Resend shows **Verified**.

## F. Secrets (Worker `anlytics-pl`)

| Name | Needed for | Value |
| --- | --- | --- |
| `AUTH_SECRET` | sign-in, sessions, encrypting the Drive connection | 48 random bytes, generated below |
| `RESEND_API_KEY` | all email | the key from step E |
| `RESEND_FROM` | sender; sign-in stays off without a verified sender | `ANLYTICS <hello@anlytics.pl>` |
| `CONTACT_TO_EMAIL` | enquiry and application notifications | the team inbox |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | optional Google Sheet copy | `docs/SETUP.md` section 2 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_PICKER_API_KEY`, `GOOGLE_PROJECT_NUMBER` | optional automatic Drive sharing | section K |

```bash
openssl rand -base64 48 | npx wrangler secret put AUTH_SECRET    # the value is never shown
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put RESEND_FROM
npx wrangler secret put CONTACT_TO_EMAIL
npx wrangler secret list                                         # names only
```

Sign-in (admin and student portal) switches on only when `AUTH_SECRET`,
`RESEND_API_KEY` and `RESEND_FROM` are set **and** the domain is verified.
Changing `AUTH_SECRET` later signs everyone out.

Never set in production: `RESEND_API_BASE`, `GOOGLE_TEST_BASE`, `LEARN_DEMO`
(test-only; the first two are ignored unless they point at localhost).

## G. Plain variables

- [ ] `SITE_URL=https://anlytics.pl` is already in `wrangler.jsonc` `vars`.
      Nothing else is needed.
- [ ] Do not set `NEXT_PUBLIC_BOOKING_URL` or `NEXT_PUBLIC_CONTACT_EMAIL` in
      production: the booking link, WhatsApp number and public email are
      edited in the admin panel.
- [ ] Build variable in Workers Builds: `PNPM_VERSION=10.11.1`.

## H. Workers Builds (Workers & Pages > `anlytics-pl` > Settings > Build)

| Setting | Value |
| --- | --- |
| Build command | `pnpm run build:worker` |
| Deploy command | `pnpm run deploy` |
| Non-production branch deploy command | `pnpm run upload` |
| Root directory | `/` |

- [ ] Remove the old temporary build command that renamed the package.
- [ ] Give the build token D1 access: Settings > Build > API token shows the
      token; My Profile > API Tokens > edit it > add **Account > D1 > Edit**.
      Without it, `pnpm run deploy` stops at the migration step.
- [ ] Branch builds: a version uploaded from a branch uses the production
      database and buckets. Either turn "Builds for non-production branches"
      off, or treat branch version URLs as production.

`pnpm run deploy` checks the D1 id and refuses secrets in local `.env` files,
applies new migrations, then deploys. Deploy through Workers Builds (merge to
`main`), not from the Mac: the Mac's `.env.local` holds keys and the check
refuses it.

## I. First owner

```bash
pnpm admin:create-owner <alish's address> --name "Alish Niftaliyev" --remote
```

Works only while no owner exists. No password or token is created. Others
are invited later from Admin > Team.

## J. Optional: the preview Worker

A separate `anlytics-pl-preview` with its own database and buckets, to try
the new version without touching production data: `docs/CLOUDFLARE.md`
section 2. Recommended before the first merge, but not required.

## K. Google, WhatsApp and booking

- [ ] **WhatsApp:** the number defaults to +48 502 909 557. Check it in
      Admin > Website content > Contact details and links (WhatsApp) after
      the first deploy.
- [ ] **Booking (Alish):** create the Google Calendar appointment schedule
      and paste its link in Admin > Website content > Contact details and
      links > Google Calendar booking page (`docs/GOOGLE-CALENDAR.md`). Until
      then booking buttons offer WhatsApp and the enquiry form.
- [ ] **Course videos in Google Drive:** manual sharing works with no setup
      (Admin > Video sharing lists what to share and remove).
- [ ] **Optional automatic sharing:** Google Cloud project, OAuth client
      (origin `https://anlytics.pl`, redirect
      `https://anlytics.pl/api/admin/google/callback`), scopes `drive.file`,
      `openid`, `userinfo.email`, app published **In production**, Picker API
      key restricted to `https://anlytics.pl/*`; the four `GOOGLE_*` secrets
      (step F); then Admin > Video sharing > Connect Google Drive. Steps:
      `docs/GOOGLE-DRIVE.md` section 3. Tested only against a stand-in so
      far: do the first real test (section 6 there) before telling students.

## L. Merge and deploy (only after review and sections A to I)

- [ ] Local review of the branch done and approved.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm run build:worker`,
      `pnpm test:worker` pass on the branch.
- [ ] Open a pull request `feature/custom-admin-platform` > `main`, review,
      merge. Workers Builds builds and runs `pnpm run deploy`.
- [ ] Watch the build log: migrations applied (or "No migrations to apply"),
      then the deploy.

## M. Checks after the first deploy

- [ ] https://anlytics.pl in English and Azerbaijani; WhatsApp button opens
      with the page's message.
- [ ] https://anlytics.pl/admin/login with the owner's address: the link
      arrives and signs in.
- [ ] Admin > Settings: every check green; **Send a test email** arrives.
- [ ] A test enquiry and a course application with your own address: both in
      the admin, the team notification at `CONTACT_TO_EMAIL`, the
      confirmation in your inbox.
- [ ] A test student (your second address) with one module granted: the
      invitation arrives, `/learn` shows only that module.
- [ ] If R2 is on: upload a small image in Admin > Media.
- [ ] A Drive lesson: the first real test in `docs/GOOGLE-DRIVE.md` section 6.
- [ ] Booking buttons open the calendar page (once the link is set).
- [ ] First backup: `pnpm db:backup --remote` (written to `backups/`,
      git-ignored).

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
