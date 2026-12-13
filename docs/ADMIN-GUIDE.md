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
address, the booking page link and social links.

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

## Courses

**Courses > Create draft** with the English (and optionally Azerbaijani) title.
The course page has two tabs:

- **Details**: the texts shown on the public course page (outcome, topics,
  audience, FAQ and so on), level, format, image, and whether it is
  enrolling. Click **Save course**.
- **Curriculum**: modules and lessons.

Modules: **Add module**, give it a title and summary. Use the arrows to
reorder. Each module has its own status (draft, published, archived): students
only ever see published modules.

Lessons: **Add lesson** in a module, choose its type, then **Add and edit**.

| Type | What to add |
| --- | --- |
| Video | upload the video file (MP4 recommended), or pick one already uploaded |
| Text | write in the editor: `## Heading`, `**bold**`, `- list item`, `[link text](https://...)` |
| Download | upload the files (PDF, Excel, Power BI, datasets, ZIP) |
| External | a link to an outside resource |

Any lesson can also have downloadable materials. Uploads show progress;
large videos are uploaded in parts, so a dropped connection does not mean
starting from zero.
Click **Publish lesson** when it is ready.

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
- optionally set **Access until** (the last day of access);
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
