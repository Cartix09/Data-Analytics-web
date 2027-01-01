# ANLYTICS admin panel: a guide for Alish

The admin panel is at **https://anlytics.pl/admin**. Everything on the website,
the courses, students, payments and enquiries is managed there. Nothing needs
a developer or a new deployment: when you publish, the live site changes
within seconds.

---

## Signing in

1. Open https://anlytics.pl/admin and enter your email address.
2. Open the email "Your ANLYTICS sign-in link" and click the button within 15
   minutes.
3. On the page that opens, click **Continue to the admin panel**.

There is no password. Each link works once. You stay signed in for up to 7
days, or until you have been inactive for 24 hours. To sign out on every
device, use Team > Your signed-in devices > **Sign out everywhere**.

If no email arrives: check spam, wait a minute, then request a new link. After
5 requests in 15 minutes you are asked to wait.

## The overview page

Shows what needs attention: a setup checklist while anything is still
missing, the latest enquiries, website sections with unpublished changes,
students and access ending soon, payments received this month, and recent
activity. The numbers are real counts from the database; nothing is estimated.

The search box at the top finds students, enquiries, courses, lessons, website
sections and team members.

## Editing the website

**Website content** lists every section of the site: home page, consulting,
services, departments, corporate training, case studies, testimonials,
founder, resources, student hub, and contact details and links. Each shows
whether it is live, has an unpublished draft, or still uses the built-in text.

In a section:

1. Edit the fields. Use the language switch at the top: **English**,
   **Azerbaijani**, or **Side by side**.
   An Azerbaijani field that is still empty is marked "missing".
2. **Save draft** keeps your changes without showing them on the site.
3. **Preview** opens the site showing your draft (only you see it; a bar at the
   top lets you leave preview).
4. **Publish** puts it live.

The panel refuses to publish if something would break the site: a required
field is empty, a link is not a full address, or the text contains a long
dash (— or –). Use a comma, colon or full stop instead.

**History** (below the editor) keeps every published version. "Load version"
copies an old version into the draft; publish it to make it live again.
"Revert to built-in text" shows the original text again.

**Case studies and testimonials stay hidden until you add real, approved
ones.** Never enter invented clients, quotes, numbers or logos.

**Translations** shows which sections are missing Azerbaijani text and lets
you edit interface text (buttons, menu items, form labels, page titles) in
both languages side by side. Placeholders such as `{count}` must stay exactly
as they are.

**Contact details and links** (in Website content) holds the public email
address, the booking page link, WhatsApp, the course application form and
social links:

- **Google Calendar booking page**: the link of your booking page (steps in
  [`GOOGLE-CALENDAR.md`](GOOGLE-CALENDAR.md)). Empty: booking buttons are
  replaced by WhatsApp and the enquiry form.
- **WhatsApp**: the number (+48 502 909 557 when empty), a switch to turn every
  WhatsApp button off, a switch for the small floating button only, and the
  pre-filled messages per page in both languages (empty means the standard
  message). Visitors still press Send themselves; nothing is sent for them.
- **Course applications**: the built-in form (recommended: applications arrive
  in **Course applications**), or a link to a Google Form instead (its answers
  then stay in Google Forms).

**Founder** has an **Experience** list (role, organisation, period, summary)
shown on the About page. It stays hidden while empty: add only real roles.

## Media library

Upload images by dragging them onto the upload area or choosing files.
Allowed: JPG, PNG, WebP, AVIF, GIF and PDF for the website. Click an image to
add its description (alt text) in both languages: describe what the image
shows, for people using screen readers.

A file that is used somewhere cannot be deleted; the panel shows where it is
used. The **Course files (private)** tab holds lesson videos and materials,
which only enrolled students can open.

## Enquiries

Every message from the contact, consulting and corporate training forms
appears here, saved before the visitor sees "sent", so none are lost even if
email fails. You also receive an email for each.

Open an enquiry to:

- change its status: New, Contacted, Qualified, Proposal sent, Accepted,
  Closed, Archived;
- assign it to a team member;
- add notes (only the team sees them);
- reply by email (the email link opens your mail program).

The default list ("Open") hides archived enquiries; choose "All" to see them.
**Export CSV** downloads the current list for Excel.

Course applications have their own list (next section).

## Course applications

Applications and waiting-list sign-ups from the course pages (name, email,
optional WhatsApp or phone, course, experience, preferred format, questions).
Stored before the visitor sees "received"; you also get an email.

- Stages: **New application**, **Contacted**, **Accepted**, **Awaiting
  payment**, **Enrolled**, **Closed**. The tabs and filters (course, application
  or waiting list, search) narrow the list; **Export CSV** exports what is shown.
- **WhatsApp** on an application opens a chat with the applicant's number, when they gave one.
- **Convert to student**: creates the student account (or reuses the one with
  that email), enrolls them in the course with full access or the modules you
  tick, optionally records payment and an end date, emails the sign-in
  invitation and sets the stage to Enrolled. Converting a second application
  from the same person adds access to the existing account and enrollment; it
  never creates a duplicate and never removes access they already have.

## Bootcamp 2027 (the New Year campaign)

**Bootcamp 2027** in the menu manages the campaign page at anlytics.pl/bootcamp
(Azerbaijani) and /bootcamp/en (English). Everything on that page is changed
here; you never need a developer for it.

- **Overview:** the status and three buttons. **Go live** opens the page to
  everyone (it asks you to publish the offer first). **Close registration**
  keeps the page up and says registration is closed. **Hide the page** takes
  it down ("page not found"); everything you set up is kept. Below: what
  visitors see right now, a checklist, and the last 7 days.
- **Offer and prices:** regular price, early price and its last day, number of
  early places, the bonus, campaign dates, whether to show places left, your
  WhatsApp number and Instagram links. **Publish** to apply. A discount higher
  than the price is refused.
- **Page text:** every text on the page, section by section, Azerbaijani and
  English side by side. **Save draft**, **Open the page with drafts** to
  check, then **Publish**. Version history keeps every publish. Your photo is
  under **Instructor**; testimonials under **Student testimonials** (only real
  ones, and only with **The student agreed in writing to publish this**
  ticked).
- **Modules:** first click **Set up the bootcamp course** once. Then add,
  edit, reorder or archive modules. Each module has **Show this module on the
  bootcamp page** and **Free module**. The same modules are what students open
  in the learning portal once you publish them with lessons.
- **Applications:** applications from the page's form, separate from company
  enquiries. Applying never gives access. Open one to see what they asked for
  and where they came from, write to them, then **Convert to student** once
  they have paid: the access is ticked for you, tick **Record the payment** to
  record the amount.
- **Students:** everyone in the bootcamp, and **Enrol a paying student** for
  people who paid after a WhatsApp or Instagram chat. Choose the whole
  bootcamp or single modules, record the payment, and send the sign-in email.
- **Analytics:** visits, button presses, quizzes, WhatsApp and Instagram
  clicks, free-module requests and applications, per day and by source. Add
  `?utm_source=instagram&utm_medium=story` (for example) to the links you
  share to see which ones work.

Places left are counted from students who paid for the whole bootcamp (or
from a number you enter), never made up.

## Courses

**Courses > Create draft** with the English (and optionally Azerbaijani) title.
The course page has two tabs:

- **Details**: the texts shown on the public course page (outcome, topics,
  audience, FAQ and so on), level, format, image, and whether it is
  enrolling. Click **Save course**.
- **Curriculum**: modules and lessons.

Modules: **Add module**, give it a title and summary. Under **Access**: a
date it opens, a price shown to students who do not have it, and **Free for
every enrolled student**. Use the arrows to reorder. Each module has its own
status (draft, published, archived): students only ever see published modules.

**Free preview** on a lesson opens it to every enrolled student, also those
without the module. The **price in the learning portal** (course Details tab)
is shown beside modules a student does not have; no payment is taken.

**Students and progress** (a tab on each course) shows who is enrolled, their
progress and last activity, who may need a nudge, module completion, lesson
engagement and quiz results. More in
[`LEARNING-PLATFORM.md`](LEARNING-PLATFORM.md).

Lessons: **Add lesson** in a module, choose its type, then **Add and edit**.

| Type | What to add |
| --- | --- |
| Video | choose where it plays from in the **Video** panel (below), and add captions (.vtt or .srt) per language |
| Text | write in the editor: `## Heading`, `**bold**`, `- list item`, `[link text](https://...)` |
| Quiz | add questions (one answer, several answers, or a number), mark the correct answers, set the pass mark |
| Exercise | the task in the text, data files in Materials, the solution below; tick **Solution file** on files to hide until the student asks |
| Download | upload the files (PDF, Excel, Power BI, datasets, ZIP) |
| External | a link to an outside resource |

Any lesson can also have downloadable materials. Uploads show progress;
large videos are uploaded in parts, so a dropped connection does not mean
starting from zero.
Click **Publish lesson** when it is ready.

The **Video** panel of a lesson offers:

- **Google Drive**: paste the video's Drive link (or **Choose from Google
  Drive**). The panel checks it (a folder, a Docs link or another site is
  refused with the reason), shows the file id, **Preview** and **Open in
  Drive**. **How students watch**: in the website's player (no Google account
  needed; needs Google Drive connected) or in Drive's player (shared with each
  student). **Check the file** warns when anyone with the link can open it.
  Keep the file's General access on Restricted.
- **YouTube**: only for free material. An unlisted video can be watched by
  anyone with the link.
- **Private upload** (recommended for paid lessons): the file is stored by
  ANLYTICS (Cloudflare R2: free up to 10 GB, then about US$0.015 per GB per
  month; ask before going beyond 10 GB). Use MP4 (H.264, AAC).
- **Other player**: a Vimeo, Bunny Stream, Mux or other https player link.

How Drive videos are shared with students:
[`GOOGLE-DRIVE.md`](GOOGLE-DRIVE.md).

When the course is ready, click **Publish** at the top. It then appears on
/courses. **Duplicate** copies a course with all its modules and lessons as a
new draft. **Archive** removes it from the site without deleting anything.

**Preview in portal** shows a module exactly as students see it.

## Students and access

**Students > Add student**: email, name, optionally a course. Leave "Email an
invitation now" ticked to send them a sign-in link (valid 7 days). If it expires,
open the student and click **Send sign-in invitation**.

On a student's page, under **Enrollments and access**:

- tick **Full course access**, or tick the individual modules they bought;
- optionally set **Access until** (the last day of access; **Remove end date**
  clears it);
- click **Save access**. It applies the next time they load a page.

**Pause access** stops access temporarily and keeps the module choices;
**Restore access** brings it back. **Revoke access** ends it (progress is
kept in case you restore it later).

Locked modules appear to the student with their title and a lock, and a note
that the module is not in their enrollment. Their lessons, videos and files
cannot be opened, even with a direct link.

**Enrollments and access** (in the menu) lists every enrollment with filters,
including access expiring soon.

**Suspend** on a student's page blocks them completely and signs them out.

**Google account for course videos** (on a student's page): Drive videos are
shared with their sign-in email unless you enter another Google account here.
When a student asks for a different account in the portal, it appears here
(and on Video sharing) to **Approve** or **Decline**.

## Video sharing (Google Drive)

Owners and admins only. Lists the Drive videos to share with each student's
Google account, and the access to remove when it has ended. Do it in Drive,
then record it with **Mark as shared** or **Mark as removed**. With automatic
sharing connected (**Connect Google Drive**), the website does this itself and
lists only what it could not do, with the reason. Details and setup:
[`GOOGLE-DRIVE.md`](GOOGLE-DRIVE.md).

## Payments

Payments are recorded by hand (bank transfer, cash, invoice). Record a
payment from the student's page or from **Payments**: amount, currency, date,
method, reference, and whether it is received or still pending. A payment can
later be marked received or refunded from the Payments list.

Recording a payment **does not** give access, and refunding one does not
remove it: access is always set separately under Enrollments and access. This
keeps a mistyped amount from ever opening or closing a course. **Export CSV**
gives a list for your accountant.

## Team

Owners and administrators can invite team members with a role:

| Role | For |
| --- | --- |
| Administrator | runs everything except managing owners |
| Content editor | edits website text, translations and images; sees no student or enquiry data |
| Instructor | edits their own courses (an administrator publishes them) and manages their students' access |

Removing someone: set them to Suspended; they are signed out at once.

## Personal data requests

- Someone asks what data you hold: open the student > **Export data**.
- Someone asks to be deleted: open the student > **Delete personal data**,
  type their email to confirm. Payment records stay (needed for accounting)
  but are no longer linked to them. For an enquirer, open the enquiry >
  **Delete**.

## Settings and status

Shows whether email, sign-in, storage and the database are working, with a
plain explanation of anything that is not. **Send a test email** sends one
to your own address only. Owners can download a full backup of the business data.

## Activity log

Every important change (publishing, access changes, payments, exports,
deletions, team changes) with who did it and when.

## Things to remember

- Publish is immediate. Use Save draft and Preview when unsure.
- Do not add a client name, testimonial or result unless it is real and the
  client has agreed.
- Write without long dashes.
- Access is set under Enrollments and access, never by recording a payment.
