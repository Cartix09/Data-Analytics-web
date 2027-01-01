# ANLYTICS website

An analytics consultancy led by Alish Niftaliyev: business intelligence, reporting automation, financial, commercial and supply chain analytics, BI advisory and corporate training for companies, plus professional courses for individual analysts.

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, deployed as a Cloudflare Worker with OpenNext at **https://anlytics.pl**. Data lives in Cloudflare D1 (database) and R2 (files); email goes through Resend.

- **Public website**: English by default, Azerbaijani complete across every page, form, error message and metadata. Business first: `/consulting` is the main conversion page, `/corporate-training` the B2B training offer, `/courses` serves individual professionals.
- **Admin panel** at `/admin`: website content (draft, preview, publish, history), translations, media library, enquiries, courses with modules and lessons, students, enrollments and module access, manual payments, team roles and an activity log. Invitation-only, passwordless sign-in.
- **Learning portal** at `/learn`: students sign in with an emailed link and see the modules they have access to; videos and files stream from private storage only after an access check; progress is saved to their account.
- **Enquiries** from every form are stored in D1 before the visitor sees "sent", then emailed to the team. **Course applications** have their own list with stages, CSV export and one-step conversion into a student.
- **WhatsApp** buttons with a message per page and language (contact, courses, consulting, corporate training, footer, mobile menu, portal), managed in the admin panel. **Booking** buttons open Alish's Google Calendar booking page once its link is set, and fall back to WhatsApp and the enquiry form until then.
- **Lesson videos** from Google Drive (shared per student as Viewer, by hand or through the Drive API), YouTube, a private upload or another player. Third-party players load only when the student presses play.

Documentation:

| File | For |
| --- | --- |
| [`docs/ADMIN-GUIDE.md`](docs/ADMIN-GUIDE.md) | Alish and the team: using the admin panel |
| [`docs/PRODUCTION-CHECKLIST.md`](docs/PRODUCTION-CHECKLIST.md) | the ordered production setup checklist, with approvals and checks |
| [`docs/SETUP.md`](docs/SETUP.md) | the setup checklist and decisions still needed |
| [`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md) | D1, R2, secrets, Workers Builds, deploying, costs and limits |
| [`docs/OPERATIONS.md`](docs/OPERATIONS.md) | backups, restores, incidents, personal data |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | how it is built, data model, auth, access, security, Sanity removal |
| [`docs/LEARNING-PLATFORM.md`](docs/LEARNING-PLATFORM.md) | the learning portal: player, quizzes, exercises, access rules, video hosting and costs, analytics, what to set up |
| [`docs/GOOGLE-DRIVE.md`](docs/GOOGLE-DRIVE.md) | course videos in Google Drive: sharing, the optional Drive API setup, limits, hosting options |
| [`docs/GOOGLE-CALENDAR.md`](docs/GOOGLE-CALENDAR.md) | Alish's steps for the Google Calendar booking page |

---

## Quick start

```bash
pnpm install
pnpm db:migrate:local                                   # local D1 in .wrangler/state
pnpm db:seed                                            # current website text and courses
pnpm admin:create-owner you@example.com --name "You"    # first admin (local)
pnpm dev                                                # http://localhost:3000
```

In `pnpm dev`, sign-in links are printed in the terminal (development only, while email is not configured). Open `/admin`, enter the owner address, and use the printed link.

In `pnpm dev`, a sign-in link returns to the address you requested it from (`localhost`, `127.0.0.1`, the Mac's LAN address or its `.local` name), whatever `SITE_URL` says. A browser keeps one sign-in per address, so to be signed in as a student and as an admin in the same browser, use `http://localhost:3000` for one and `http://127.0.0.1:3000` for the other.

Checks:

```bash
pnpm typecheck
pnpm lint
pnpm build                 # Next.js build
pnpm run build:worker      # OpenNext bundle for Cloudflare (.open-next/)
pnpm test:worker           # end-to-end tests against the built Worker (see Testing)
```

### Preview on an iPhone or iPad (same Wi-Fi)

```bash
ipconfig getifaddr en0                     # your Mac's LAN address, e.g. 192.168.1.20
pnpm dev -H 0.0.0.0 -p 3000                # then open http://192.168.1.20:3000 on the phone
# or, closer to production:
pnpm build && pnpm start -H 0.0.0.0 -p 3000
```

This is a real-device check over plain http. Automated WebKit tests are useful, but they don't replace it.

---

## Environment variables

Names and explanations are in `.env.example`. In production, secrets are Worker secrets (`npx wrangler secret put NAME`); the public `SITE_URL` is in `wrangler.jsonc`. Locally, put values in `.dev.vars` (for `pnpm preview`) or `.env.local` (for `pnpm dev`).

| Variable | Needed for | Notes |
| --- | --- | --- |
| `SITE_URL` | canonical URLs, sitemap, emailed links | `https://anlytics.pl` in `wrangler.jsonc`; `http://localhost:3000` by default locally |
| `AUTH_SECRET` | admin and portal sign-in | 32+ random characters (`openssl rand -base64 48`), secret |
| `RESEND_API_KEY` | all email | secret |
| `RESEND_FROM` | sign-in links, invitations, confirmations | sender on a domain verified in Resend; sign-in stays off until it is set |
| `CONTACT_TO_EMAIL` | enquiry notifications | the team inbox |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | optional Google Sheet copy | see `docs/enquiry-sheet.gs` |
| `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_BOOKING_URL` | fallbacks only | edited in Admin > Website content > Contact details and links |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional automatic Drive sharing | OAuth client in Google Cloud, secret; see `docs/GOOGLE-DRIVE.md` |
| `GOOGLE_PICKER_API_KEY`, `GOOGLE_PROJECT_NUMBER` | optional: choosing videos from Drive in the lesson editor | public by design; restrict the key to anlytics.pl |

OpenNext copies `.env*` files from the build machine into the Worker bundle, so `pnpm run deploy` refuses to run while `.env`, `.env.local` or `.env.production` hold secret values (`scripts/check-deploy-env.mjs`, which prints names only). Keep local secrets in `.dev.vars`.

---

## Deploying (Cloudflare)

Workers Builds deploys `main`: build command `pnpm run build:worker`, deploy command `pnpm run deploy` (applies new D1 migrations, then deploys). Full instructions, including the one-time creation of D1 and R2 and the secrets: [`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md).

- Security headers (HSTS, `nosniff`, frame and referrer policy, a minimal CSP) are set in `next.config.ts`. Admin, portal and signed-in responses are `Cache-Control: private, no-store`.
- The old Vercel deployment (https://data-analytics-web-woad.vercel.app) is kept as a fallback copy; its canonical URLs point at anlytics.pl.

---

## Language (English / Azerbaijani)

- The choice is stored in the `anlytics_locale` cookie and switched in place, without leaving the page.
- `?lang=az` or `?lang=en` on any URL sets the language and redirects to the clean URL. Use this for links shared on social media.
- `<html lang>`, titles, descriptions, Open Graph locale, aria labels, form errors and emails all follow the language.
- Interface strings live in `content/i18n/en.ts` and `az.ts` (type-checked against each other). Editorial content is edited in the admin panel; `content/data/` holds the built-in fallback.
- Because both languages share one URL, search engines index the English version. Separate `/az/...` URLs would be a routing migration; it is not done.

---

---

## Testing

**Platform tests (the main suite)**, against the real Workers runtime:

```bash
pnpm run build:worker      # after any code change
pnpm test:worker           # all devices; about 45 minutes, WebKit is the slow part
pnpm test:worker -- --project=chromium-desktop -g "enquiry"
KEEP=1 pnpm test:worker    # leave the test server on http://localhost:8799 for manual checks
```

`scripts/e2e-worker.mjs` builds a throwaway database in `.wrangler/e2e-state` (migrations, seed, a synthetic owner), starts a mock of the Resend API on port 4010 and the built Worker in `workerd` on port 8799, and runs `e2e/worker/` in Chromium and WebKit at desktop, iPhone, Android and iPad sizes. Nothing is sent and no Cloudflare account is used. It covers: owner sign-in by emailed link, refused and rate-limited sign-in without account enumeration, a student kept out of `/admin`, building a course with five modules and lessons of every type (video upload in 10 MiB parts, PDF, text, reuse from the library), publishing and seeing it on the public site, editing English and Azerbaijani text, inviting a student, granting three of five modules, locked modules and direct URLs refused, video byte ranges and private files only with access, granting and revoking access, progress across devices, session expiry and idle timeout, single-use links, enquiries stored once despite retries and worked in the admin, CSV exports, every admin page rendering. `e2e/worker/business.spec.ts` covers the client feedback features: WhatsApp links and messages per page and language (and the floating button, the mobile menu, the admin switch and number), the booking fallback, course applications and the waiting list (EN and AZ) stored before success, stages, filters and CSV export, conversion into a student without duplicates, Drive links checked in the lesson editor, Drive sharing tasks, a student's Google account request and approval, access another enrollment still needs never removed, and automatic sharing against a local stand-in for Google's OAuth and Drive endpoints (connect, share without email, remove, folder access and unknown files left for the team, disconnect; tokens never in the browser). It shows the website's side only; it does not prove a real Google account accepts it. Then a restart of the Worker (data still there) and a backup restored into a separate database. Screenshots are saved per device in `screenshots/worker/<device>/` and attached to the HTML report in `playwright-report/worker` (the restart phase reports to `playwright-report/worker-restart`).

**Public site tests** (layout, interactions, SEO, forms), against `pnpm dev` or `pnpm start`:

```bash
pnpm dev -p 3100
pnpm test:e2e                          # Chromium + WebKit, 7 viewports each
E2E_BASE_URL=http://localhost:3200 pnpm test:e2e --project=webkit-390x844
```

Its HTML report is written to `playwright-report/site`.

They run at 1440×900, 1280×800, 1920×1080, 768×1024, 390×844, 428×926 and 375×667, in English and Azerbaijani, and check every page for horizontal overflow, hidden content, em and en dashes, misaligned card rows, clipped text, untranslated English on AZ pages and console errors, plus the dashboard filters, the mobile menu, language switching and forms. `e2e/delivery.spec.ts` checks email delivery against the mock (`node e2e/mock-services.mjs`, with the app started against it); `e2e/no-delivery.spec.ts` checks that forms are replaced by direct contact when nothing is configured.

Never point the delivery or flow tests at the live site. Playwright's WebKit is close to Safari, but it is not an iPhone.

---

## Project structure

```
app/(marketing)/       public pages and the learning portal (/learn)
app/admin/             admin sign-in, the signed-in admin pages, server actions
app/api/               form endpoints, admin uploads and exports, portal media
app/media/             public images from R2
components/            ui, layout, sections, dashboard, charts, forms, learn, admin
content/i18n/          interface strings (en, az)
content/data/          built-in editorial content (fallback and seed source)
lib/server/            database, auth, rate limits, audit, media, access, admin queries
lib/cms/               section schemas, validation, content store, seed
migrations/            D1 schema
scripts/               db.ts (seed, owner, backup, restore), deploy guard, test harness
e2e/                   Playwright tests (e2e/worker: platform tests)
docs/                  setup, Cloudflare, operations, architecture, admin guide
```

## Content rules

- No invented clients, testimonials, logos, revenue, statistics or case studies. Case study, testimonial, photo and qualification areas stay hidden until real, approved content is entered in the admin panel (the case study and testimonial editors require an explicit "Approved for publication" tick). Every dashboard is labelled **Illustrative data** and the automation example is labelled as illustrative.
- Procter & Gamble is Alish's employer, never a client or endorser of ANLYTICS.
- Alish Niftaliyev is credited as **Expert Data Analyst** at Procter & Gamble and PL-300 instructor.
- No em or en dashes in visible copy (the tests check this).
