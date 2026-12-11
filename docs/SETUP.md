# ANLYTICS: setup and operations

This is the checklist for switching on everything that needs an account,
a secret or a domain. Nothing here costs money unless marked, and nothing
in the code needs to change: each step is an environment variable in Vercel
or a setting in Sanity, Resend or Google.

**Golden rules**

- Secrets go only into Vercel (Project > Settings > Environment Variables)
  and your own `.env.local`. Never into Git, Sanity, chat or email.
- After changing environment variables in Vercel, redeploy (Deployments >
  latest > Redeploy) so the site picks them up.
- The site never pretends: if a feature is not configured, it hides the
  feature and offers a channel that works instead.

## 0. What works today, and what each step unlocks

| Area | Without setup | After setup |
| --- | --- | --- |
| Enquiry and contact forms | Hidden. Visitors see a "Contact us directly" panel with LinkedIn (and email, once a public address is set). | Forms appear and deliver to Alish's inbox (step 1), optionally also to a private Google Sheet (step 2). |
| Confirmation email to the visitor | Not sent | Sent once a domain is verified in Resend (step 1B) |
| Rate limits | Per server instance | Shared and persistent (step 3) |
| CMS content | The site shows the built-in content | Editors change content in `/studio` (step 4) |
| Live preview in the Studio | Unavailable | Available (step 4D) |
| Booking buttons | Open the contact page with consulting preselected | Open the Cal.com or Calendly page (step 6) |
| Canonical address, sitemap, social cards | `https://data-analytics-web-woad.vercel.app` | Follow the custom domain automatically (step 5) |
| Learning portal | Closed: "opening soon" page, no accounts | Opens only when every portal requirement is met (step 7) |

## 1. Email delivery (Resend)

### 1A. Now, without a domain (free)

Resend's shared test sender (`onboarding@resend.dev`) can deliver **only to the
email address of the Resend account itself**. So create the account with the
inbox where Alish wants to receive enquiries.

1. Sign up at resend.com with the address that should receive enquiries.
2. API Keys > Create API key. Permission: **Sending access**. Copy it once.
3. In Vercel, add for Production (and Preview if wanted):
   - `RESEND_API_KEY` = the key
   - `CONTACT_TO_EMAIL` = the same address as the Resend account
   - leave `RESEND_FROM` empty for now
4. Redeploy. The forms now appear on the site.
5. Test once yourself: send a project enquiry from `/consulting` with your own
   address. You should receive "[ANLYTICS] New project enquiry: ..." with the
   company, contact, service, timeline and problem laid out, and **Reply**
   addressed to the person who wrote. The visitor sees a reference number
   such as `ANL-261211-AB12`, which is also in the subject line.

What this does not do yet: confirmation emails to visitors and portal
sign-in emails. Both need a verified domain.

### 1B. Once a domain is confirmed

1. Resend > Domains > Add domain. Use a subdomain such as `mail.anlytics.com`
   or the domain itself. Region: EU (Ireland) is closest to Baku.
2. Add the DNS records Resend lists (SPF and DKIM as TXT, plus an MX record for
   bounces) at the domain's DNS provider (currently GoDaddy). Add a DMARC TXT
   record too: `_dmarc` with `v=DMARC1; p=none;` is a safe start.
3. When Resend shows the domain as Verified, set in Vercel:
   `RESEND_FROM` = `ANLYTICS <hello@your-domain>`. Redeploy.
4. Visitors now get a branded confirmation in their language with their
   reference number. `CONTACT_TO_EMAIL` can now be any inbox.

Resend sends mail; it does not host a mailbox. To show a public address such
as `hello@your-domain` on the site, first make it receive mail (Google
Workspace, Zoho Mail, or free forwarding such as Cloudflare Email Routing or
ImprovMX), test it, then set `NEXT_PUBLIC_CONTACT_EMAIL` and redeploy.
Until then the site offers LinkedIn, which always works.

**Cost:** free plan 3,000 emails a month, 100 a day. Paid plans start at
about $20 a month for 50,000. Enquiry volume will stay well inside the free plan.

**How each form is handled**

| Form | Subject to Alish | Confirmation to visitor |
| --- | --- | --- |
| Project enquiry | `New project enquiry: <company> (<service>)` | Yes |
| Corporate training enquiry | `New corporate training enquiry: <company> (...)` | Yes |
| Contact form | `New message (<topic>) from <name>` | Yes |
| Course application | `Course application: <course> (<name>)` | Yes |
| Course waiting list | `Course waitlist: <course> (<name>)` | Yes |
| Student availability | `Student availability: <name>` | No |
| Newsletter | `Newsletter sign-up: <email>` | No |
| Portal sign-in | not sent to Alish | Sign-in link (portal only) |

Every form validates input on the server, limits each visitor to 5 submissions
a minute, silently drops bots that fill a hidden field, escapes everything
the visitor typed, and shows success only after delivery actually succeeded.

## 2. Private enquiry tracker (Google Sheet, optional, free)

Every submission also becomes a row in a private Google Sheet, with a status
column: New, Contacted, Qualified, Proposal sent, Accepted, Closed, plus
"Next step" and "Notes" columns for Alish. Nothing is stored in Sanity or on
the website. If email fails but the sheet works (or the other way round),
the enquiry still counts as received.

1. Create a Google Sheet (for example "ANLYTICS enquiries").
2. Extensions > Apps Script. Replace the code with `docs/enquiry-sheet.gs`. Save.
3. Generate a secret in Terminal: `openssl rand -hex 32`.
4. Apps Script > Project Settings > Script properties > Add:
   `ENQUIRY_WEBHOOK_SECRET` = that secret.
5. Select the function `setup` and click Run. Approve the permission prompt
   (it asks to manage this spreadsheet).
6. Deploy > New deployment > type **Web app**. Execute as: **Me**. Who has
   access: **Anyone**. Deploy and copy the Web app URL.
   "Anyone" only means the address accepts requests; without the secret
   every request is refused, and the sheet stays private.
7. In Vercel: `ENQUIRY_WEBHOOK_URL` = the Web app URL,
   `ENQUIRY_WEBHOOK_SECRET` = the same secret. Redeploy.
8. Send a test enquiry. A row appears within seconds.

If you edit the script later, use Deploy > Manage deployments > Edit >
New version, so the URL stays the same.

## 3. Shared store for rate limits and sign-in links (Upstash, free)

Needed before the portal can open; recommended for the forms.

1. Vercel > Project > Storage > Create > **Upstash for Redis** (Marketplace),
   free plan, region closest to the Vercel functions (Frankfurt if available).
   Connect it to this project. Vercel adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN` automatically; the site reads either those or
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
2. Redeploy.

**Cost:** free tier 500,000 commands a month and 256 MB. The site uses two
commands per form submission. Keys are hashed, so no email address or IP
address is stored.

## 4. Sanity CMS

Project `ytrbxf0q`, dataset `production`. Studio: `/studio` (also `/admin`).

### 4A. Allow the live site to use the Studio (required)

Checked on 11 December 2026: Sanity allows `http://localhost:3000` and
`http://localhost:3333`, but **not** the production address, so `/studio` on
the live site cannot sign in. To fix:

1. sanity.io/manage > project **ytrbxf0q** > API > CORS origins > Add CORS origin.
2. Origin: `https://data-analytics-web-woad.vercel.app`
3. Tick **Allow credentials**. Save.
4. Later, add the custom domain the same way (for example `https://anlytics.com`
   and `https://www.anlytics.com`).

### 4B. Editors

sanity.io/manage > Members > Invite: give Alish the **Administrator** role
(or Editor for other people). The free plan includes 20 seats.

### 4C. Start from the current content (one-off)

The dataset is empty, so the Studio forms are empty while the site shows
its built-in content. The seed script copies the current site into Sanity
so editors start from what visitors see.

```bash
pnpm cms:seed                      # check only: verifies and lists, writes nothing
```

It confirms that the 32 documents reproduce the current site exactly in
English and Azerbaijani. To write them:

1. sanity.io/manage > API > Tokens > Add API token, permission **Editor**.
2. In your own terminal (not in chat):
   `SANITY_WRITE_TOKEN=<token> pnpm cms:seed --write`
3. Delete the token in Sanity afterwards.

It only ever creates documents that do not exist yet (createIfNotExists). An
existing document, published or draft, is never changed. It does not create
case studies, testimonials or portal records.

### 4D. Live preview and click-to-edit (recommended)

1. sanity.io/manage > API > Tokens > Add API token, permission **Viewer**.
2. Vercel: `SANITY_API_READ_TOKEN` = that token. Redeploy.
3. In the Studio, open **Live preview** (top bar). The site appears beside the
   form, shows unpublished changes, and clicking a text opens its field. A
   small bar at the bottom of the page says "Preview of unpublished changes";
   visitors never see it. Preview can only be switched on from the Studio by a
   signed-in editor.

### 4E. Instant updates after Publish (recommended)

Without this, published changes appear within 60 seconds.

1. Generate a secret: `openssl rand -hex 32`. Vercel: `SANITY_REVALIDATE_SECRET`.
2. sanity.io/manage > API > Webhooks > Create webhook:
   - URL: `https://data-analytics-web-woad.vercel.app/api/revalidate`
   - Dataset: production. Trigger on: Create, Update, Delete
   - Projection: `{_type}`. HTTP method: POST. Secret: the same value.
3. Redeploy, publish any small change, and reload the page.

### 4F. What editors can change

| Studio sidebar | On the website |
| --- | --- |
| Homepage | Homepage headline, introduction and trust line |
| Consulting > Consulting page | Consulting page header, problems we solve, engagement models |
| Consulting > Services | The six services, their problems, outcomes, deliverables |
| Consulting > Solutions by department | The department explorer (finance, sales, supply chain...) |
| Corporate training page | Header, benefits, topics, formats, steps |
| Courses | Course cards, course pages, curriculum, FAQ, availability |
| Portfolio and client feedback | Case studies and testimonials (see 4G) |
| About Alish | Biography, credentials, qualifications, photo, principles |
| Frequently asked questions | FAQ on the homepage, consulting and training pages |
| Journal articles | The Resources page |
| Students | Student hub links; private portal enrollments and lessons |
| Contact details and links | Public email, booking link, LinkedIn and social links |

Every text field has English and Azerbaijani side by side. English is
required; an empty Azerbaijani field shows the English text and a warning in
the Studio. A collection that has no published documents keeps showing the
built-in content, so nothing disappears while editing.

The interactive dashboards on the site are illustrative and labelled as such
in the code; they are not CMS data.

### 4G. Case studies and testimonials

Both are hidden until there is real, approved material: the site never shows
placeholders.

- **Approved for publication** must be ticked, and only with the client's
  written permission. Unticked items never appear.
- **How the client is named**: Anonymised (default) shows only the industry
  and "Client details withheld at the client's request". Named shows the client
  name exactly as approved.
- **Verified business outcomes** appear only when "The client confirmed these
  outcomes" is ticked. Leave numbers out unless the client confirmed them.
- Screenshots: upload real dashboards with confidential data removed. The
  first image is shown large, the rest as a gallery.

Do not describe Procter & Gamble work as ANLYTICS client work. Alish's role at
P&G is his employment, shown in his biography only.

### 4H. Privacy of the dataset

On the free plan the dataset is public: anything published can be read
through the Sanity API. Documents with a dot in their id (the portal's
`portal.enrollments` and `portal.catalog`) are the exception and need a
token. Never put enquiries, customer emails or other personal data into
ordinary Sanity documents. Enquiries go to email and the Google Sheet only.

## 5. Domain

The site uses `https://data-analytics-web-woad.vercel.app` until a domain is
confirmed as owned. Nothing has been bought or connected.

**Now:** Vercel currently has `NEXT_PUBLIC_SITE_URL=https://anlytics.com`.
The site no longer uses it on Vercel (it follows Vercel's production domain),
but delete it to avoid confusion: Settings > Environment Variables >
`NEXT_PUBLIC_SITE_URL` > Delete.

**When the domain is confirmed** (in the same Vercel project, no new project):

1. Vercel > Project > Settings > Domains > Add: `anlytics.com`, and
   `www.anlytics.com` redirecting to it (or the other way round).
2. At the DNS provider, add exactly the records Vercel shows (an A record for
   the root domain and a CNAME for `www`). Wait for "Valid Configuration".
3. Redeploy. Canonical links, the sitemap, robots.txt, social cards and email
   links switch to the new domain automatically.
4. Add the new origins to Sanity CORS (4A) and the webhook URL (4E).
5. Verify the domain in Resend (1B) and set up a mailbox if wanted.
6. The vercel.app address keeps working; search engines follow the canonical.

## 6. Booking

**Recommendation: Cal.com, free plan** (unlimited event types, Google or
Outlook calendar sync, time zones, reminders). Calendly's free plan allows one
event type, which also works.

1. Create the account, connect the calendar, set the time zone to Asia/Baku.
2. Create an event "30-minute consultation" (video: Google Meet or Teams).
   Add booking questions: company, role, what you want to discuss.
3. Copy the public link, then either Studio > Contact details and links >
   Booking link, or Vercel `NEXT_PUBLIC_BOOKING_URL`.
4. Every "Book a consultation" button switches to it. If the link ever stops
   working (404), the site falls back to the contact page by itself.

## 7. Learning portal

The portal stays **closed** in production. It opens only when all of these
are set: `AUTH_SECRET`, `SANITY_API_READ_TOKEN`, a verified `RESEND_FROM`
(1B) and the shared store (3).

**Implemented and tested**

- Sign-in by emailed link: signed, valid 15 minutes, single use (persistent
  with the shared store), confirmed with a button so email scanners cannot
  use it up. Rate limited per email and per IP.
- Sessions: signed cookie, HttpOnly, Secure, 14 days.
- Enrollments read fresh on every request: pausing or revoking a student in
  the Studio takes effect on their next click.
- Module access checked on the server for every page; lesson links live in
  a private Sanity document that the public API cannot read.
- Manual enrollment: Studio > Students > Portal enrollments.

**Not yet implemented**

- Progress is saved per device (browser storage), not across devices.
  Cross-device progress needs a small database table (Supabase free tier, or
  the Upstash store) and about a day of work.
- "Sign out everywhere" for a single student: revoking the enrollment works
  immediately; ending other sessions early would need a session version per
  student.
- Video protection: lessons embed whatever link is stored. Anyone who
  obtains an unlisted YouTube or Drive link can share it.

**Video hosting comparison** (prices from public pricing pages, December 2026; confirm before buying)

| Option | Monthly cost | Protection | Setup |
| --- | --- | --- | --- |
| Google Drive / unlisted YouTube | Free | Weak: anyone with the link can watch and share | Easiest |
| Vimeo Starter / Standard | about $12 to $26 | Good: embed allowed only on your domain, hidden from vimeo.com | Easy |
| Bunny Stream | about $1 to $5 at this scale (storage about $0.01/GB, delivery from $0.005/GB, $1 minimum) | Strong: signed, expiring URLs and domain allowlist | Moderate (signed URLs need a small code change) |
| Mux | Free for up to 10 videos; usage-based after | Strong: signed playback | Moderate |

**Recommendation:** Bunny Stream with token authentication for paid courses
(lowest cost, real protection), or Vimeo with domain privacy if simplicity
matters more than cost. Not Google Drive.

## 8. Monthly costs

| Service | Plan | Cost |
| --- | --- | --- |
| Vercel | Hobby (current) | $0, but see the note below |
| Sanity | Free (20 seats, public dataset) | $0 |
| Resend | Free (3,000 emails a month) | $0 |
| Upstash Redis | Free (500,000 commands a month) | $0 |
| Google Sheet tracker | Google account | $0 |
| Cal.com | Free | $0 |
| Domain | if bought | about $10 to $20 a year |
| Mailbox at the domain | Forwarding free; Google Workspace about $7 a user | $0 to $7 |
| Video (portal only) | Bunny Stream or Vimeo | about $1 to $26 |

**Vercel Hobby is for personal, non-commercial use** under Vercel's terms. A
consultancy website is commercial use, so plan to move this project to Vercel
Pro (about $20 a month per member) before actively selling through it. This
needs Alish's decision; nothing has been changed.

## 9. Environment variables (names only)

| Name | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION` | Vercel (set) | Sanity project |
| `SANITY_API_READ_TOKEN` | Vercel | Live preview, portal documents |
| `SANITY_REVALIDATE_SECRET` | Vercel | Publish webhook |
| `RESEND_API_KEY` | Vercel | Sending email |
| `CONTACT_TO_EMAIL` | Vercel | Inbox for every form |
| `RESEND_FROM` | Vercel | Verified sender (confirmations, portal) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Vercel | Public address shown on the site (optional) |
| `NEXT_PUBLIC_BOOKING_URL` | Vercel | Booking page (or set it in the Studio) |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | Vercel | Google Sheet tracker |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) | Vercel | Shared store |
| `AUTH_SECRET` | Vercel | Portal sign-in (only when opening the portal) |
| `SANITY_WRITE_TOKEN` | Your terminal, once | Seeding only. Never in Vercel |
| `NEXT_PUBLIC_SITE_URL` | Not on Vercel | Only for builds outside Vercel |
| `LEARN_DEMO` | Local only | Demo portal for development |

## 10. Security notes

- Git history checked on 11 December 2026: no API keys, tokens, private keys
  or `.env` files were ever committed. `.env.local` is ignored. No rotation
  is needed.
- Create tokens with the least permission (Viewer for the site; Editor only
  for a one-off seed, then delete it).
- If a secret is ever pasted somewhere public, rotate it where it was
  created (Resend, Sanity, Upstash, Google script properties), update Vercel,
  redeploy.

## 11. Testing

```bash
pnpm typecheck && pnpm lint && pnpm build
pnpm exec playwright test                       # layout and interactions, all browsers

# Email delivery without sending anything: local mock of Resend, the
# Google Sheet webhook and Upstash.
node e2e/mock-services.mjs &
# start the app with the variables listed at the top of e2e/mock-services.mjs, then
E2E_BASE_URL=http://localhost:3000 pnpm exec playwright test e2e/delivery.spec.ts

# Production build with nothing configured: forms must be replaced by direct contact.
E2E_EXPECT_NO_DELIVERY=1 E2E_BASE_URL=http://localhost:3000 pnpm exec playwright test e2e/no-delivery.spec.ts
```

Never run the delivery or portal flow tests against the live site.

## 12. Information needed from Alish

1. Which inbox should receive enquiries (and create the Resend account with it).
2. Whether he owns `anlytics.com` (the GoDaddy account), or which domain to use.
3. Whether he wants a public email address on the site, and which mailbox.
4. A booking account (Cal.com recommended) and his consultation availability.
5. A professional photo, certifications and degrees for the About page.
6. Any client work that may be published: client approval in writing, named or
   anonymised, real screenshots with data removed, confirmed outcomes.
7. Testimonials with written permission.
8. Decision on Vercel Pro for commercial use.
9. For the portal: video hosting choice and the first course's lesson list.
