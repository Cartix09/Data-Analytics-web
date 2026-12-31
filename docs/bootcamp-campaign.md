# New Year 2027 bootcamp campaign (`/bootcamp`)

A temporary sales page for Alish's Data Analytics Bootcamp, separate from the
B2B site: its own minimal header, no site navigation, Azerbaijani by default
whatever language the visitor chose on the main site.

| Page | Language |
| --- | --- |
| `/bootcamp` | Azerbaijani (default) |
| `/bootcamp/en` | English |

`/bootcamp?lang=en` and `/bootcamp/en?lang=az` redirect to the other page and
keep any campaign parameters.

Nothing on the main site links to the campaign, and the sitemap does not list
it. It is shared directly: Instagram bio, stories, WhatsApp.

## Where things live

| What | File |
| --- | --- |
| Offer: status, prices, early registration, bonus, dates, places, contacts | `content/bootcamp/settings.ts` |
| Testimonials (real ones only, with written permission) | `content/bootcamp/settings.ts`, `BOOTCAMP_TESTIMONIALS` |
| Azerbaijani text (Alish's draft, plus the lines marked for review below) | `content/bootcamp/az.ts` |
| English text | `content/bootcamp/en.ts` |
| Offer rules (which price applies today) | `lib/bootcamp/offer.ts` |
| Page | `components/bootcamp/`, `app/bootcamp/` |
| Application form endpoint | `app/api/bootcamp/apply/route.ts` |
| Campaign events endpoint | `app/api/bootcamp/event/route.ts` |
| Tests | `e2e/bootcamp.spec.ts` |

On `main` there is no admin panel, so changes to the offer are code changes
(edit, review, merge, Workers Builds deploys). The admin platform
(`feature/custom-admin-platform`) is not in production yet; see
"Admin platform" below.

## Campaign status

| `status` | Production | Development |
| --- | --- | --- |
| `"draft"` (now) | 404, unless the Worker has `BOOTCAMP_PREVIEW=1`; then shown with a preview banner and `noindex` | Shown with the preview banner |
| `"live"` | Shown, indexable | Shown |
| `"closed"` | Shown, registration closed; messaging Alish still works | Same |

Optional dates (`YYYY-MM-DD`, Baku time, UTC+4):

- `startsOn`: before it, the offer card says when registration opens.
  Messaging still works, so people can ask questions.
- `endsOn`: after it, the campaign behaves as `"closed"`.
- `early.endsOn`: the last day of the early price.

The page is rendered on every request, so a date takes effect at midnight in
Baku without a new deploy.

## Offer rules

- The early price applies while `early.enabled` is true, it is lower than the
  regular price, its end date has not passed and the counted places are not
  taken (`availability.taken < early.seats`).
- The bonus (the 70-hour recordings of the live bootcamp) is offered only
  while the early price applies.
- A place count appears only with `availability.show: true`. `taken` must be
  the number of real, paid early registrations, maintained by hand. With
  `show: false` (now) no count appears anywhere.
- One-time payment. There is no payment gateway: Alish sends payment details
  in the conversation, confirms the payment by hand and then grants access by
  hand. Submitting the form never grants access.
- The page does not compare the price with the separate live bootcamp.

## How visitors register

Every call to action opens one sheet with three choices: join, free Module 0,
or individual modules (the visitor picks which). Each has its own pre-filled
message.

- **WhatsApp:** `wa.me/48502909557` with the message typed in.
- **Instagram:** `ig.me/m/alishniftaliyev`. Instagram cannot pre-fill a DM, so
  the message is copied first and the sheet says to paste it.
- **Application form:** name, email, optional phone and note. Offered only
  where submissions can actually be delivered. In production that means
  `RESEND_API_KEY` plus `CONTACT_TO_EMAIL`, or the enquiry sheet webhook.
  Production has neither today, so the form is hidden there and the endpoint
  answers `503 notConfigured`; WhatsApp and Instagram work regardless. A
  delivered application arrives as a "bootcamp" submission with the intent,
  chosen modules, the price shown and the campaign source.

No account is needed for any of it.

## Campaign tracking

First-party only: no Meta Pixel, no advertising trackers, no cookies. The page
remembers the first `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
(or `ref`) for the browser session and removes them from the address bar.
Visitors with Global Privacy Control or Do Not Track are not counted.

Events: `view`, `quiz_complete` (with the score), `cta_click` (with where),
`whatsapp_click`, `instagram_click`, `free_request`, `form_open`,
`application_submit`.

On `main` each event is one JSON line in the Worker log, with no IP address
and no personal data:

```
{"bootcamp_event":"whatsapp_click","detail":"join","locale":"az","utm_source":"instagram","utm_medium":"story","utm_campaign":"new_year_2027","day":"2027-01-03"}
```

To read them live: `pnpm dlx wrangler tail anlytics-pl --format json`
(signed in to the Cloudflare account), filtered for `bootcamp_event`. Or use
the Worker's logs in the Cloudflare dashboard, if Workers Logs is enabled. Neither stores counts; the admin platform version keeps daily
counts in D1.

Link examples:

```
https://anlytics.pl/bootcamp?utm_source=instagram&utm_medium=bio&utm_campaign=new_year_2027
https://anlytics.pl/bootcamp?utm_source=instagram&utm_medium=story&utm_campaign=new_year_2027&utm_content=quiz
https://anlytics.pl/bootcamp?utm_source=whatsapp&utm_medium=status&utm_campaign=new_year_2027
https://anlytics.pl/bootcamp/en?utm_source=linkedin&utm_medium=post&utm_campaign=new_year_2027
```

With `tagMessagesWithSource: true` the pre-filled message also ends with the
source (for example "Mənbə: instagram / story"), so Alish can see where each
conversation came from. It is off until Alish decides.

## Decisions needed from Alish before launch

1. Prices: 300 AZN regular, 200 AZN early.
2. Early registration: an end date, the 20-place limit, or both.
3. The bonus wording: "canlı bootcamp-in 70 saatlıq dərs yazıları" for the
   first 20.
4. Whether to show places left, and who counts paid registrations.
5. The release schedule of the paid modules (the page says they open in
   stages and that dates are given at registration).
6. Lines added to his draft, all in `content/bootcamp/az.ts`:
   - the kicker "2027-ci ilə yeni bacarıqla başlayın";
   - the year line under the lead;
   - the four question steps in the hero chart;
   - the FAQ "Necə qoşulum və ödənişi necə edim?";
   - the sheet, form and error texts;
   - the free Module 0 and individual modules messages.
7. The English translation, if he wants to offer it.
8. Whether messages carry the campaign source.
9. Testimonials: only real ones, with permission. The section is hidden while
   there are none.
10. A photo for the instructor section (it shows an "AN" monogram now).
11. Where Module 0 is delivered (the platform, or a link sent in the chat).
12. Removed from his draft, as the brief requires: the comparison with the
    1 200 AZN live bootcamp and the hard-coded "20 yerdən 20 yer qalıb".

## Launch steps

1. Alish confirms the decisions above.
2. Update `content/bootcamp/settings.ts` (and the copy if needed). Set
   `status: "live"` and any dates. Run `pnpm typecheck`, `pnpm lint` and the
   campaign tests.
3. Optional, for a final look on the real domain first: add the Worker
   variable `BOOTCAMP_PREVIEW=1` while `status` is still `"draft"`. The page
   then shows on anlytics.pl with the preview banner and `noindex`. Remove the
   variable afterwards. This changes production configuration, so it needs
   approval.
4. Open a pull request from `feature/new-year-bootcamp` to `main`. It is based
   on the production commit and does not include the unfinished admin
   platform. Merge only after review and approval; Workers Builds deploys
   `main`.
5. After the deploy, check:
   - `https://anlytics.pl/bootcamp` answers 200 without the preview banner;
   - the page has `<meta name="robots" content="index, follow">`;
   - the WhatsApp and Instagram buttons open the right conversations, without
     sending anything;
   - events appear in the Worker log;
   - `/`, `/consulting` and `/courses` are unchanged.
6. To end the campaign: `status: "closed"`, or an `endsOn` date. To take it
   down entirely: `status: "draft"` (404 again).

Rollback: revert the merge commit on `main`. Workers Builds redeploys the
previous version.

## Testing

```
pnpm dev -p 3100
pnpm exec playwright test e2e/bootcamp.spec.ts --project=chromium-1440x900
pnpm exec playwright test e2e/bootcamp.spec.ts --project=webkit-390x844
```

The flows run on desktop Chrome, desktop Safari (WebKit), iPad and iPhone; the
layout check runs at all seven viewports; one test uses an Instagram in-app
user agent at 390×664. WhatsApp and Instagram are answered locally in tests,
so nothing is ever sent. Against a production build, start it with
`BOOTCAMP_PREVIEW=1`; the form test then skips itself because no delivery is
configured.

## Admin platform

The admin platform (`feature/custom-admin-platform`) is not in production, so
this branch does not depend on it. Checked on 2026-12-31: merging this branch
into the platform branch conflicts only in `.env.example` (keep both
sections). One line then needs changing, because the platform moved the rate
limiter. In `app/api/bootcamp/event/route.ts`:

```ts
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
// and
clientIp(req.headers)
```

With that, the merged code passes typecheck and lint.

Planned integration on the platform, on its own branch:

1. A "Bootcamp" section in the CMS holding the values now in `settings.ts`:
   - status and dates; prices, early registration and bonus;
   - places (shown, taken) and contacts;
   - text overrides, FAQ and testimonials.
   `getBootcamp` reads it, with the code values as the fallback. A database
   error is reported, not hidden.
2. Applications stored as course applications for the
   `data-analytics-bootcamp` course (Alish creates the course in Admin >
   Courses). Each keeps its intent, modules and campaign source, and is
   marked as a bootcamp application, separate from consulting enquiries.
   Stages stay manual: contacted, awaiting payment, then enrolled by hand
   after payment.
3. Daily event counts in D1 (a new migration after 0002, existing ones
   untouched), shown as a small table in the admin panel.
