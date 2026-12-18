# ANLYTICS: setup checklist

What needs an account, a secret or a decision before everything is switched
on. The site runs on Cloudflare (Worker `anlytics-pl`, domain `anlytics.pl`).

- Cloudflare resources, secrets and deployment: **`docs/CLOUDFLARE.md`**
- Backups, incidents, personal data: **`docs/OPERATIONS.md`**
- Using the admin panel: **`docs/ADMIN-GUIDE.md`**
- How it is built: **`docs/ARCHITECTURE.md`**

**Golden rules**

- Secrets go only into Cloudflare (`npx wrangler secret put NAME`) and your
  own `.dev.vars`. Never into Git, `wrangler.jsonc`, chat or email.
- The site never pretends: a feature that is not configured is hidden or
  explained, and visitors are offered a channel that works.

## 0. What works with each step

| Area | Before setup | After |
| --- | --- | --- |
| Public website | Works (built-in content) | Unchanged; content editable in the admin panel once D1 exists |
| Enquiry and contact forms | Replaced by a "contact us directly" panel | Forms appear once an enquiry can be kept somewhere: stored in D1 (with sign-in configured, so the team can read it) or emailed (Resend with an inbox, step 1). With D1, every enquiry is stored in the admin panel first |
| Admin panel `/admin` | Shows "sign-in is not available yet" | Works after Cloudflare steps 1A, 1C and 1D, and a verified email domain (step 1B) |
| Learning portal `/learn` | Course pages visible, sign-in unavailable | Students sign in with emailed links |
| Image and video uploads | Unavailable | After R2 is enabled (Cloudflare step 1B, needs approval) |
| Booking buttons | Offer WhatsApp and the enquiry form | Open the Google Calendar booking page (step 3) |

## 1. Email (Resend)

Resend sends sign-in links, invitations, enquiry notifications and visitor
confirmations. Free plan: 3,000 emails a month, 100 a day.

### 1A. Account and key

1. Sign up at resend.com, ideally with the inbox that should receive
   enquiries.
2. API Keys > Create API key, permission **Sending access**. Copy it once and
   store it straight into Cloudflare:
   `npx wrangler secret put RESEND_API_KEY`.
3. `npx wrangler secret put CONTACT_TO_EMAIL` with the inbox for enquiry
   notifications.

### 1B. Verify anlytics.pl (required for sign-in)

1. Resend > Domains > Add domain: `anlytics.pl` (or a subdomain such as
   `mail.anlytics.pl`). Region: EU (Ireland).
2. Resend lists DNS records (SPF and DKIM as TXT, an MX record for bounces).
   The DNS for anlytics.pl is managed in **Cloudflare** (DNS > Records), not at
   Hostinger. Add them there with the proxy **off** (grey cloud). Add a DMARC
   record too: name `_dmarc`, TXT `v=DMARC1; p=none;`.
   These records only add email authentication; they do not change the
   website's records.
3. When Resend shows Verified:
   `npx wrangler secret put RESEND_FROM` with `ANLYTICS <hello@anlytics.pl>`.
4. Admin > Settings > "Send a test email" confirms it end to end.

Resend sends mail; it does not host a mailbox. To show a public address such
as `hello@anlytics.pl`, first make it receive mail (Cloudflare Email Routing
is free and forwards to an existing inbox), test it, then enter it in Admin >
Website content > Contact details and links.

### How each form is handled

| Form | Stored in admin | Email to the team | Confirmation to visitor |
| --- | --- | --- | --- |
| Project enquiry, corporate training enquiry | Yes | Yes | Yes |
| Contact form | Yes | Yes | Yes |
| Course application, waiting list | Yes | Yes | Yes |
| Student availability, newsletter | Yes | Yes | No |

Every form validates input on the server, limits each visitor to 5
submissions a minute, silently drops bots that fill a hidden field, escapes
everything the visitor typed, and shows success only after the enquiry was
stored (or, without a database, delivered).

## 2. Private Google Sheet copy of enquiries (optional, free)

Not needed now that enquiries are kept in the admin panel, but available as
an extra copy.

1. Create a Google Sheet; Extensions > Apps Script; paste
   `docs/enquiry-sheet.gs`; save.
2. `openssl rand -hex 32` for a secret. Apps Script > Project Settings >
   Script properties: `ENQUIRY_WEBHOOK_SECRET` = that secret.
3. Run the function `setup` once and approve.
4. Deploy > New deployment > Web app, execute as Me, access Anyone (without
   the secret every request is refused). Copy the URL.
5. `npx wrangler secret put ENQUIRY_WEBHOOK_URL` and
   `npx wrangler secret put ENQUIRY_WEBHOOK_SECRET`.

## 3. Booking

Alish's Google Calendar **appointment schedule** (free with any Google
account). Step by step: **`docs/GOOGLE-CALENDAR.md`**.

1. Create the appointment schedule (time zone Europe/Warsaw, the weekly
   hours Alish chooses) and copy its booking page link
   (`https://calendar.app.google/...`).
2. Paste it in Admin > Website content > Contact details and links > Google
   Calendar booking page, and publish.

Until a link is set, and whenever it stops working, the booking buttons offer
WhatsApp and the enquiry form instead. Cal.com and Calendly links are also
accepted.

## 4. Domain

`anlytics.pl` is registered at Hostinger with DNS and hosting on Cloudflare.
Nothing needs to change. Canonical URLs, the sitemap, robots.txt and emailed
links use `https://anlytics.pl` (`SITE_URL` in `wrangler.jsonc`). The old
Vercel deployment remains as a fallback copy; its pages point search engines
to anlytics.pl.

## 5. Monthly costs

| Service | Plan | Cost |
| --- | --- | --- |
| Cloudflare Workers | Free (100,000 requests a day) | $0; Workers Paid is $5 a month if ever needed |
| Cloudflare D1 | Free (5 GB) | $0 |
| Cloudflare R2 | Free up to 10 GB stored | $0, then about $0.015 per GB-month; enabling R2 requires a payment method |
| Resend | Free (3,000 emails a month) | $0 |
| Google Calendar appointment schedule | Free Google account | $0 |
| Domain anlytics.pl | Hostinger | renewal as billed by Hostinger |
| Vercel (fallback copy) | Hobby | $0; Hobby is for non-commercial use, so decide whether to keep it once Cloudflare is confirmed |

No paid video service is used. Course videos stream from R2.

## 6. Information and decisions needed from Alish

1. Approval to enable R2 (adds a payment method to the Cloudflare account; no
   charge within the free allowance), and confirmation that data should be
   kept in the EU jurisdiction (cannot be changed later; see
   `docs/CLOUDFLARE.md`).
2. The email address for the first owner account, and the inbox for
   enquiries.
3. Verify `anlytics.pl` in Resend (step 1B), or approve adding the DNS records.
4. A public email address for the site, if wanted (and a mailbox for it).
5. A booking account and consultation availability.
6. A professional photo, certifications and degrees for the About page.
7. Any client work that may be published: written client approval, named or
   anonymised, confirmed outcomes. Testimonials only with written permission.
8. A retention policy for enquiries and former students (see
   `docs/OPERATIONS.md`, section 4).
9. Whether to delete the old Sanity project (nothing was imported from it; see
   `docs/ARCHITECTURE.md`, "Sanity removal").
10. The first real course's modules, lessons and videos.
