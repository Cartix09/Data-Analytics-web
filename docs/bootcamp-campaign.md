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

## Two versions of the same campaign

| Branch | Managed with | Status |
| --- | --- | --- |
| `feature/new-year-bootcamp` | Code: `content/bootcamp/*.ts`, merged to `main` | Based on production. Can launch on its own, without the admin platform. |
| `feature/new-year-bootcamp-platform` (this one) | The admin panel: **Bootcamp 2027** | Based on the admin platform. Goes to production together with the platform. |

Both show the same page. This document describes the admin version. The
standalone branch has its own copy of this file with the code-based steps.

## Managing the campaign (Admin > Bootcamp 2027)

Everything visitors see is managed in the admin panel. Nobody needs to open
a code file. The area has seven tabs.

| Tab | What it does | Who can use it |
| --- | --- | --- |
| **Overview** | Status (Hidden, Live, Registration closed) with one click each; what visitors see now (price, early price, bonus, places, dates, contacts); a checklist; the last 7 days. | Editors. Only roles that can publish change the status. |
| **Offer and prices** | Regular price and currency; early price, its last day, the number of early places, the bonus; campaign dates; whether and how places left are counted; WhatsApp number and Instagram links. | Editors (publishing needs publish rights) |
| **Page text** | Every text on the page in 14 sections, in page order, Azerbaijani and English side by side: first screen, chart question, checklist, quiz, programme, projects, support, instructor (photo, name, LinkedIn), testimonials, offer box, questions and answers, closing, registration panel, pre-filled messages. | Editors |
| **Modules** | The bootcamp course's modules: add, edit, reorder, archive, mark free, show or hide on the page. The same modules students open in the learning portal. | Course editors |
| **Applications** | Applications from the page's form, apart from consulting enquiries and other course applications. Filter by stage and by request (join, free module, single modules). | Enquiry readers |
| **Students** | Everyone enrolled in the bootcamp, and **Enrol a paying student**. | Student and access managers (recording a payment needs payment rights) |
| **Analytics** | Visits, button presses, quizzes, WhatsApp and Instagram clicks, free-module requests, forms opened, applications; per day, by source, by button. | Editors |

Owner and administrator roles can do everything. The tabs follow the existing
roles; no new role was added.

### Texts and the offer: draft, preview, publish

Texts and the offer use the same editor as the website sections:

1. Change the fields. **Save draft** keeps the change unpublished.
2. **Open the page with drafts** shows the page with every unpublished change,
   only to signed-in staff.
3. **Publish** checks the section and publishes it. Visitors see it on their
   next page view, without a deploy.
4. **Version history** keeps every publish; any earlier version can be loaded
   back into the draft and republished.

Checks before publishing:

- Both languages must be filled in (the page is bilingual from the start).
- No long dashes (em or en dash) in public text.
- Placeholders such as `{price}`, `{seats}`, `{left}`, `{date}` must be kept
  where the page fills them in, and unknown ones are refused.
- The early price must be lower than the regular price, or visitors would see
  a discount that is not real.
- The campaign end date must not be before its start date.
- Showing places left needs a number of early places; counting by hand needs
  the real number taken.
- The chart question keeps exactly four steps; each quiz question needs at
  least two answers, the same number in both languages, and a correct answer
  among them.

Until a section is published the page shows the built-in text from Alish's
draft (the copy in `content/bootcamp/`), so nothing is ever blank.

### Status

| Status | Visitors | Staff |
| --- | --- | --- |
| **Hidden** (the start) | `/bootcamp` answers 404 | Preview with drafts |
| **Live** | The page, indexable; registration open (subject to the dates) | Same |
| **Registration closed** | The page says registration is closed; WhatsApp and Instagram still work | Same |

**Go live** is refused until the offer has been published once, so the page
can never go live with prices nobody confirmed. Each change is one click with
a confirmation, takes effect immediately and is written to the activity log.

Dates (Baku time, UTC+4) in **Offer and prices**: before "Registration opens
on" the offer box says when it opens; after "Registration closes after" the
page behaves as closed. The page is rendered on every request, so a date
takes effect at midnight in Baku with nobody doing anything.

### Prices, early places and places left

- The early price applies while it is on, lower than the regular price, its
  last day has not passed and the early places are not all taken.
- The bonus is offered only while the early price applies.
- A count of places left appears only when **Show how many early places are
  left** is on. It comes from one of two sources:
  - **Paid whole-bootcamp enrolments in this admin panel (automatic):** active
    enrolments in the bootcamp course with full access and payment marked
    Paid. Single-module students and complimentary access do not take a place.
  - **A number I enter below:** for payments recorded somewhere else.
- No count is ever invented. If the automatic count cannot be read, the page
  hides the count and the error is logged.
- One-time payment, no payment gateway: Alish sends payment details in the
  conversation, confirms the payment, then gives access by hand.
- The page does not compare the price with the separate live bootcamp.

### Modules

The modules on the page are the modules of the bootcamp course
(`data-analytics-bootcamp`). **Set up the bootcamp course** on the Modules tab
creates it once, with the seven modules of the page (Module 0 marked free):

- The course is published, so enrolled students can open it, but it is not
  listed on the site's courses page (the main site stays a B2B site). A
  toggle on the Modules tab, and in the course settings, can list it.
- Each module starts as a **draft** for students. Add lessons in the course
  editor, then publish the module when it is ready. A draft module is still
  announced on `/bootcamp`.
- In each module, **How the module appears on /bootcamp**: show or hide it on
  the page, free or paid, length, video hours (for the chart), text and
  project. The title is shared with the course.
- The page numbers the shown modules from 0 in course order. Archiving a
  module or hiding it from the page renumbers the rest; the badges in the
  editor show each module's number on the page.
- The course web address cannot be changed while the campaign uses it.

### Photo and testimonials

- **Page text > Instructor > Photo and name:** upload a photo (or choose one
  from the media library), the name and the LinkedIn link. Without a photo the
  page shows the initials.
- **Page text > Student testimonials:** each testimonial has the student's own
  words, name, optional role or city and photo, which page shows it (both, or
  one language), and **The student agreed in writing to publish this**. Only
  approved, visible testimonials are shown; without any, the section is
  hidden. Never invent or rewrite a testimonial.

### Applications and enrolment

The form on the page asks for a name, email, optional phone and note. Each
application:

- is stored before the visitor sees "received", as a course application for
  the bootcamp course, with the request (join, free module, single modules),
  the modules chosen, the price shown and the campaign source;
- appears under **Bootcamp 2027 > Applications** (with a badge for new ones),
  and not under Enquiries or Course applications;
- emails the team when email is set up (`CONTACT_TO_EMAIL`), and the applicant
  a confirmation;
- **never gives access.**

To enrol someone who has paid:

- **From an application:** open it, then **Convert to student**. The access is
  preselected from the request (whole bootcamp, the chosen modules, or the free
  module as complimentary). Tick **Record the payment** to record the amount
  received (prefilled with the price shown); the enrolment is then marked
  Paid. Everything can be changed before converting.
- **Without an application** (someone who paid after a WhatsApp or Instagram
  conversation): **Students > Enrol a paying student**. Name, email, optional
  WhatsApp, whole bootcamp or chosen modules, the payment, and whether to email
  a sign-in invitation.

Both reuse an existing account with the same email, only ever add access, and
refuse team accounts and suspended students. The free module is given the
same way, as complimentary access.

WhatsApp and Instagram conversations happen in those apps and are not stored
here. Analytics counts the clicks that open them.

## Campaign analytics

First-party only: no Meta Pixel, no advertising trackers, no cookies. The page
remembers the first `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
(or `ref`) for the browser session and removes them from the address bar.
Visitors with Global Privacy Control or Do Not Track are not counted. Nothing
is counted while the campaign is hidden (staff previews included).

Events: `view`, `quiz_complete` (with the score), `cta_click` (with the button
and request), `whatsapp_click`, `instagram_click`, `free_request`, `form_open`,
`application_submit`.

Each event adds one to a daily count in D1 (`campaign_events`: campaign, Baku
day, event, detail, language, source, medium, campaign, content). No IP
address, device or person is stored. If the write fails, the event is logged
as a JSON line instead (as on `main`) and the error is reported in the Worker
log.

The **Analytics** tab shows the last 7, 30 or 90 days, or everything:

- totals, with honest labels ("Visits" are page loads; one person opening the
  page twice counts twice);
- visits per day (chart, with every day also as a table);
- from visit to contact: visits, registration panel opened, wrote on WhatsApp
  or Instagram or applied;
- sources (UTM), buttons by place on the page, languages and quiz scores;
- "Applications received" is the real number of stored applications.

Link examples:

```
https://anlytics.pl/bootcamp?utm_source=instagram&utm_medium=bio&utm_campaign=new_year_2027
https://anlytics.pl/bootcamp?utm_source=instagram&utm_medium=story&utm_campaign=new_year_2027&utm_content=quiz
https://anlytics.pl/bootcamp?utm_source=whatsapp&utm_medium=status&utm_campaign=new_year_2027
https://anlytics.pl/bootcamp/en?utm_source=linkedin&utm_medium=post&utm_campaign=new_year_2027
```

With **Add the visitor's campaign source to the pre-filled message** on, the
WhatsApp and Instagram message also ends with the source (for example "Mənbə:
instagram / story"). It is off until Alish decides.

### Free-plan budget

No paid service is needed. On the Cloudflare free plans the limits that
matter are:

| Limit (free) | Use per visit | Roughly |
| --- | --- | --- |
| D1: 100,000 rows written per day | 1 per event, 2 to 4 events per visit | 25,000 to 50,000 visits a day |
| Workers: 100,000 requests per day | the page, its data requests and 2 to 4 events | 15,000 to 30,000 visits a day, shared with the rest of the site |

These are estimates, not measurements. Events are limited to 300 a minute
per address, counted in the Worker's memory, so the limit itself costs no
database writes. Past a limit the event is dropped quietly; the page keeps
working. If the campaign ever gets close, the Workers Paid plan raises both
limits; that is a billing decision for later, not part of this work.

## Where things live

| What | File |
| --- | --- |
| Editable sections (offer, texts) and their checks | `lib/cms/bootcamp-schema.ts` |
| Stored data to page data, built-in fallback | `lib/bootcamp/cms.ts` |
| Built-in copy and offer (the fallback) | `content/bootcamp/az.ts`, `en.ts`, `settings.ts` |
| Page data for a request | `lib/bootcamp/get.ts` |
| Offer rules (which price applies today) | `lib/bootcamp/offer.ts` |
| Event counts | `lib/bootcamp/record.ts`, `app/api/bootcamp/event/route.ts` |
| Application endpoint | `app/api/bootcamp/apply/route.ts` |
| Admin pages | `app/admin/(app)/bootcamp/`, `components/admin/bootcamp/` |
| Admin data and actions | `lib/server/bootcamp-admin.ts`, `app/admin/actions/bootcamp.ts`, `lib/server/enrol.ts` |
| Database changes | `migrations/0003_bootcamp_campaign.sql` |
| Page | `components/bootcamp/`, `app/bootcamp/` |
| Tests | `e2e/bootcamp.spec.ts` (page), `e2e/worker/bootcamp.spec.ts` and `bootcamp-cms.spec.ts` (admin, on the built Worker) |

Migration `0003_bootcamp_campaign.sql` only adds: the `campaign_events` table,
a nullable `campaign` column on `course_applications`, and a `listed` column
on `courses` (default 1, so every existing course stays listed). It changes no
existing data. `pnpm run deploy` applies it before the new code goes live.

## Decisions needed from Alish before launch

1. Prices: 300 AZN regular, 200 AZN early.
2. Early registration: an end date, the 20-place limit, or both.
3. The bonus wording: "canlı bootcamp-in 70 saatlıq dərs yazıları" for the
   first 20.
4. Whether to show places left, and whether they are counted from enrolments
   in the admin panel or by hand.
5. The release schedule of the paid modules (the page says they open in
   stages and that dates are given at registration).
6. Lines added to his draft (all editable under Page text): the kicker, the
   year line under the lead, the four question steps in the hero chart, the
   FAQ "Necə qoşulum və ödənişi necə edim?", the registration panel, form and
   error texts, and the free Module 0 and individual modules messages.
7. The English translation, if he wants to offer it.
8. Whether messages carry the campaign source.
9. Testimonials: only real ones, with written permission.
10. A photo for the instructor section.
11. Where Module 0 is delivered (the platform, or a link sent in the chat).
12. Removed from his draft, as the brief requires: the comparison with the
    1 200 AZN live bootcamp and the hard-coded "20 yerdən 20 yer qalıb".

## Launch with the admin platform

Prerequisites: the platform's own production steps
(`docs/PRODUCTION-CHECKLIST.md`): `AUTH_SECRET`, `RESEND_FROM`, the Workers
Builds commands and the owner account. Then:

1. Review and merge into `main` (with approval). Workers Builds runs
   `pnpm run deploy`, which applies migration 0003 and deploys. The campaign
   starts **Hidden**: nothing changes for visitors.
2. Alish signs in, opens **Bootcamp 2027** and works through the checklist:
   offer, texts, **Set up the bootcamp course**, photo, testimonials.
3. **Preview with drafts** to check the page on the real domain.
4. **Go live.** Check `/bootcamp` and `/bootcamp/en`, and that the WhatsApp and
   Instagram buttons open the right conversations (without sending anything).
5. To end: **Close registration**, or a "Registration closes after" date. To
   take it down: **Hide the page**.

## If the standalone campaign launches first

`feature/new-year-bootcamp` can go to `main` before the platform. The page
then runs from code (`content/bootcamp/settings.ts`), and this branch must be
updated from `main` before the platform is merged. Expected conflicts, all
resolved by keeping this branch's version: `lib/bootcamp/get.ts`,
`lib/bootcamp/record.ts`, `app/api/bootcamp/apply/route.ts`,
`app/api/bootcamp/event/route.ts`, `content/bootcamp/types.ts`,
`components/bootcamp/BootcampPage.tsx`, `components/bootcamp/Register.tsx`,
`docs/bootcamp-campaign.md`, `.env.example`.

Anything Alish changed in the code on `main` (prices, dates, status, texts)
is not copied into the admin panel automatically: after the platform deploy,
enter the same values under Offer and prices and Page text and publish them
before the live page switches over. Until the offer is published the page
shows the built-in values of this branch, and the status starts as Hidden, so
a live standalone campaign would go to 404 at the platform deploy. Plan that
deploy with Alish, or set the status to Live and publish the offer straight
after it.

Applications sent before the switch are in the team inbox (or the enquiry
sheet), not in the admin panel.

## Testing

```
pnpm typecheck && pnpm lint
pnpm build:worker
pnpm test:worker                                  # every platform test, five devices
pnpm test:worker -- e2e/worker/bootcamp.spec.ts --project=chromium-desktop
```

`e2e/worker/bootcamp.spec.ts` runs on the built Worker with a throwaway
database and synthetic data. Desktop Chrome walks the whole campaign: hidden
by default, course set-up, offer and texts in both languages, going live,
modules added, hidden and archived, photo and approved testimonials,
anonymous analytics, an application kept apart from enquiries, conversion
with a payment, manual enrolment in single modules, closing and hiding. The
other devices check that every bootcamp admin page fits the screen.
`e2e/worker/bootcamp-cms.spec.ts` checks that the built-in copy and offer
pass through the editor unchanged and pass every check.

The page tests (`e2e/bootcamp.spec.ts`, from the standalone branch) run
against the development server:

```
pnpm db:migrate:local
pnpm dev -p 3100
pnpm exec playwright test e2e/bootcamp.spec.ts --project=chromium-1440x900
```

WhatsApp and Instagram are answered locally in tests, so nothing is ever sent.
