# ANLYTICS website

An analytics consultancy led by Alish Niftaliyev: business intelligence, reporting automation, financial, commercial and supply chain analytics, BI advisory and corporate training for companies, plus professional courses for individual analysts.
Next.js 15 (App Router), React 19, Tailwind CSS 3, Sanity 3, deployed on Vercel.

- English is the default language; Azerbaijani is complete across every page, form, error message and metadata.
- Content comes from Sanity when documents exist and falls back to the typed files in `content/data/`.
- The site is business first: `/consulting` is the main conversion page, `/corporate-training` is the B2B training offer, and `/courses` with the learning portal serves individual professionals.
- Project enquiries (`/contact`, `/consulting#enquiry`, `/corporate-training#enquiry`) go to `/api/enquiry`; general questions use `/contact?intent=course` and `/api/contact`. Each submission is emailed to Alish (reply goes straight to the visitor) and can also be logged to a private Google Sheet. When no delivery channel is configured, the forms are replaced by a direct-contact panel instead of pretending to send.
- The learning portal (`/learn`) uses passwordless sign-in links and per-module enrollment that you manage in Sanity.

---

## Quick start

```bash
pnpm install
cp .env.example .env.local      # fill in what you have; everything is optional locally
pnpm dev                        # http://localhost:3000
```

Checks:

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e                   # see "Testing" below
```

### Preview on an iPhone or iPad (same Wi-Fi)

```bash
ipconfig getifaddr en0                     # your Mac's LAN address, e.g. 192.168.1.20
pnpm dev -H 0.0.0.0 -p 3000                # then open http://192.168.1.20:3000 on the phone
# or, closer to production:
pnpm build && pnpm start -H 0.0.0.0 -p 3000
```

This is a real-device check over plain http. Automated WebKit tests are useful, but they don't replace it.

**Setting up email, the enquiry tracker, Sanity, the domain and booking: see [`docs/SETUP.md`](docs/SETUP.md).**

---

## Environment variables

Every name is listed with an explanation in `.env.example`. Only `NEXT_PUBLIC_*` values are sent to the browser.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs outside Vercel | ignored on Vercel, where the production domain is used automatically |
| `NEXT_PUBLIC_CONTACT_EMAIL` | public email shown on the site | only an address that receives mail; empty → LinkedIn is offered |
| `NEXT_PUBLIC_BOOKING_URL` | "Book a consultation" buttons | empty or unreachable → contact page with "consulting" preselected |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION` | CMS | public by design |
| `SANITY_API_READ_TOKEN` | Studio live preview, learning portal | Viewer token, server only |
| `SANITY_REVALIDATE_SECRET` | instant refresh after publishing | shared with the Sanity webhook |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL` | form notifications to Alish | without a verified domain, `CONTACT_TO_EMAIL` must be the Resend account's address |
| `RESEND_FROM` | confirmations to visitors, portal sign-in | sender on a domain verified in Resend |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | private Google Sheet enquiry tracker | optional, see `docs/enquiry-sheet.gs` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_*`) | shared rate limits, single-use sign-in links | Upstash free tier; required for the portal |
| `AUTH_SECRET` | learning portal | 32+ random characters: `openssl rand -base64 48` |
| `LEARN_DEMO` | local development only | `1` = demo courses, sign-in link printed to the console |

A form shows success only after the email or the tracker actually accepted the submission. If delivery fails, the visitor is told the message was not sent and offered a direct channel.

---

## Deploying (Vercel)

- **Framework preset:** Next.js. **Build command:** `pnpm build`. **Output directory:** leave it at the default (`.next`). It is not `dist`.
- Set the environment variables above for **Production** and **Preview**.
- Security headers (HSTS, `nosniff`, frame and referrer policy, a minimal CSP) are set in `next.config.ts`.
  Portal pages are additionally sent with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`.
- Every branch gets a Vercel preview URL. Production changes only when a branch is merged into `main`.

---

## Content and Sanity

Project `ytrbxf0q`, dataset `production`. The Studio is embedded at `/studio` (and `/admin` redirects to it).

### One-time setup

1. **CORS:** in sanity.io/manage, go to API, then CORS origins, and add each origin that will open the Studio, with **Allow credentials** ticked:
   - `http://localhost:3000`
   - `https://data-analytics-web-woad.vercel.app`
   - your custom domain, once you have one

   Without this, `/studio` cannot sign in on that domain.
2. **Webhook (optional, recommended):** in API, then Webhooks, create one with:
   - URL: `https://<your-domain>/api/revalidate`
   - Method: POST
   - Trigger on: create, update and delete
   - Projection: `{_type}`
   - Secret: the same value as `SANITY_REVALIDATE_SECRET`

   Published changes then appear immediately. Without the webhook they appear within 60 seconds.
3. **Portal token:** in API, then Tokens, add a **Viewer** token. Put it in `SANITY_API_READ_TOKEN` in Vercel and never in code.

### Starting from the current content

`pnpm cms:seed` checks that a seed of 32 documents reproduces the current site exactly (English and Azerbaijani) and lists them, without writing. With `--write` and an Editor token in `SANITY_WRITE_TOKEN` it creates only the documents that do not exist yet; it never changes an existing one. Details in `docs/SETUP.md`, section 4C.

### Live preview

With `SANITY_API_READ_TOKEN` set, the Studio's **Live preview** tool shows the site beside the form with unpublished changes, and clicking any text opens its field. Draft mode can only be switched on from the Studio (`/api/draft-mode/enable` validates Sanity's one-time secret).

### What editors can change

Every text field has an **English** and an **Azerbaijani** box. English is required. If Azerbaijani is empty, the site shows the English text and the Studio shows a warning.

| Document | Controls |
| --- | --- |
| Contact details and links | public email, booking URL, LinkedIn and social links |
| Homepage | hero kicker, headline, subheadline, trust line |
| Founder | name, roles, photo, bio, credentials, qualifications, beliefs, quote, LinkedIn |
| Courses | card text, course page, curriculum weeks, FAQ, status, order, featured flag |
| Consulting services | the six service rows and homepage cards: typical situations, business value, deliverables, picture |
| Solutions by department | the department explorer on /consulting and the homepage band (one document per department; the illustrative dashboard follows the department) |
| Consulting page | page header, the "problems we solve" list (also on the homepage) and the engagement models |
| Corporate training page | page header, why companies train, topics, formats and steps |
| Case studies | client work on /consulting and /corporate-training: industry, problem, reporting before, solution, technologies, deliverables, screenshots, outcomes. **Shown only when "Approved for publication" is ticked; client named only when marked Named; outcomes only when marked as confirmed by the client.** |
| Testimonials | quotes on /consulting. **Shown only when "Approved for publication" is ticked.** |
| FAQ groups | the home, consulting and corporate training FAQs |
| Resource posts | Analytics Journal entries |
| Student hub | Teams sessions, availability slots, materials |
| Learning portal: catalog / enrollments | private, see below |

**Collections:** if a collection (for example Courses) has at least one published document, Sanity becomes the source for that collection. Otherwise the site uses `content/data/en.ts` and `az.ts`. Create every course before publishing the first one, so the site never switches to a half-filled list.

**Testing an edit safely:** create a *new* document (for example a test FAQ group or resource post), publish it, check the preview deployment, then delete it. Don't experiment on documents that are already live.

The live Studio has not been exercised end to end on the deployed site yet, because CORS is not configured for that domain (checked 11 December 2026). Run the safe test above once CORS is set.

---

## Learning portal (`/learn`)

Manual payment, manual enrollment, no Stripe.

### Enrolling a student

1. Payment is confirmed (bank transfer or invoice).
2. In the Studio, open **Learning portal: enrollments**, add the student's email, choose the course, and either list the modules they may open or leave the list empty for the whole course. Set status to **active** and optionally an access end date.
3. Publish. Tell the student to go to `/learn` and request a sign-in link.

Set status to **paused** or **revoked**, or remove a module, and the change takes effect on the student's next page load. Access is checked on every request.

### How sign-in works

- The student enters an email and always sees the same response, whether or not that email is enrolled, so nobody can probe for students.
- Enrolled emails receive a link that is signed (HMAC-SHA256), expires in 15 minutes and works once.
- Opening the link shows a **Sign in** button. Only that button press consumes the link, so email scanners that pre-open links can't burn it.
- The session is an httpOnly, `Secure`, `SameSite=Lax` cookie that lasts 14 days. It only proves who the student is. Each page re-reads the enrollment.
- Locked modules render no lesson data at all, and lesson URLs inside them redirect away.
- Sign-in requests are rate limited per IP and per email.

The portal is **off** in production until `AUTH_SECRET`, `SANITY_API_READ_TOKEN`, `RESEND_API_KEY` with `RESEND_FROM` on a verified domain, and the shared store (Upstash) are all set. It never falls back to demo data in production.

Locally, `LEARN_DEMO=1 pnpm dev` gives you three demo modules:

- `student@example.com` can open modules 1 and 2.
- `revoked@example.com` has been revoked.
- The sign-in link is printed to the terminal.

**Limits to know:**

- Single-use links and rate limits are tracked in server memory. On serverless they apply per instance; the 15-minute expiry bounds the window.
- Lesson progress is stored on the student's device.

### Video hosting

The portal stores a video URL per lesson and embeds it. YouTube, Vimeo, Google Drive, Bunny Stream and Mux URLs are recognised. The portal hides lessons from students who aren't enrolled, but **anyone who obtains a raw video URL can watch it unless the host restricts it**:

| Host | Protection | Notes |
| --- | --- | --- |
| Google Drive | link sharing only | free; fine as a stopgap, but a leaked link stays open |
| YouTube (unlisted) | none beyond obscurity | free; avoid for paid content |
| Vimeo (paid plan) | embed only on your domain, hidden from vimeo.com | simplest real protection |
| Bunny Stream | domain allowlist, plus expiring signed URLs | low usage-based cost; strongest per-student option |
| Mux | signed playback (JWT) | developer-oriented, usage-based |

Recommendation: Vimeo with domain-restricted embeds to start, or Bunny Stream if per-student expiring links are wanted (signing would need a small server change). None of these has been activated. Check current pricing before choosing.

---

## Language (English / Azerbaijani)

- The choice is stored in the `anlytics_locale` cookie and switched in place, without leaving the page.
- `?lang=az` or `?lang=en` on any URL sets the language and redirects to the clean URL. Use this for links shared on social media.
- `<html lang>`, titles, descriptions, Open Graph locale, aria labels, form errors and emails all follow the language.
- Interface strings live in `content/i18n/en.ts` and `az.ts` (type-checked against each other). Editorial content comes from Sanity or `content/data/`.
- Because both languages share one URL, search engines index the English version. Separate `/az/...` URLs would be a routing migration; it is not done.

---

## Testing

```bash
pnpm dev -p 3100                       # or: pnpm build && pnpm start -p 3100
pnpm test:e2e                          # Chromium + WebKit, 7 viewports each
E2E_BASE_URL=http://localhost:3200 pnpm test:e2e --project=webkit-390x844
LEARN_DEMO=1 pnpm dev -p 3100          # needed for the portal tests (they skip otherwise)
```

The tests run at 1440×900, 1280×800, 1920×1080, 768×1024, 390×844, 428×926 and 375×667, in both English and Azerbaijani. They check:

- every page for horizontal overflow, hidden content, em and en dashes, card rows out of alignment, clipped text, untranslated English on AZ pages, and console errors
- the dashboard filters, and pointer, touch and keyboard read-outs
- the mobile menu
- switching and persisting the language
- forms
- the full portal flow
- email delivery end to end against a local mock of Resend, the Google Sheet webhook and Upstash (`e2e/delivery.spec.ts`; start `node e2e/mock-services.mjs` and the app with the variables listed at the top of that file): subjects, reply-to, HTML escaping, confirmations in both languages, the tracker row, the shared rate limit, the honeypot, and that a failed delivery is never reported as sent
- a production build with nothing configured (`E2E_EXPECT_NO_DELIVERY=1`, `e2e/no-delivery.spec.ts`): forms replaced by direct contact, no setup wording visible to visitors

Never point the delivery or portal tests at the live site. Playwright's WebKit is close to Safari, but it is not an iPhone.

---

## Project structure

```
app/(marketing)/       pages (home, consulting, corporate-training, courses, about, resources, contact, login, legal, learn)
app/api/               form endpoints and the Sanity revalidation webhook
app/actions/           server actions (language, portal sign-in)
components/            ui, layout, sections, dashboard, charts, forms, learn, motion
content/i18n/          interface strings (en, az)
content/data/          fallback editorial content (en, az)
lib/                   content loading, SEO, email, rate limit, auth, portal
studio/                Sanity schemas and desk structure
e2e/                   Playwright tests
```

## Content rules

- No invented clients, testimonials, logos, revenue, statistics or case studies. Case study, testimonial, photo and qualification areas stay hidden until real, approved content is entered in Sanity. Every dashboard is labelled **Illustrative data** and the automation example is labelled as illustrative.
- Procter & Gamble is Alish's employer, never a client or endorser of ANLYTICS.
- Alish Niftaliyev is credited as **Expert Data Analyst** at Procter & Gamble and PL-300 instructor.
- No em or en dashes in visible copy (the tests check this).
