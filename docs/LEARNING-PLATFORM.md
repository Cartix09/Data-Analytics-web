# The learning platform

How students learn on anlytics.pl, how Alish builds and runs courses without
code, how access is enforced, where videos live and what that costs, and what
still needs setting up outside the code.

**Status (1 January 2027).** Built on the branch `feature/integrated-lms`,
tested end to end on the local Workers runtime (section 8). **Not deployed.**
Deploying applies one additive database migration,
`migrations/0004_learning_platform.sql` (new columns and tables only; nothing
is removed or rewritten).

---

## 1. What students get

Everything happens on anlytics.pl. Students never visit Google Classroom or
Google Drive and never ask anyone for Drive access.

- **My courses** (`/learn`): continue where they left off (lesson, position,
  what is next), every course with its progress strip, percentage and lessons
  left, minutes watched per day over the last 4 weeks, this week's activity,
  and quiz results.
- **Course page** (`/learn/<course>`): the course, progress (completed and
  remaining lessons), and the curriculum by module. Each module shows its
  state: open, free, opening on a date, or not in the enrollment (with the
  module price, the full-course price and an **Ask about access** WhatsApp
  button). Locked lessons show their titles only.
- **Lesson player** (`/learn/<course>/<module>/<lesson>`): a large video with a
  collapsible **Course content** sidebar (completed, current and locked
  lessons), previous and next lesson, and tabs for **Overview** (description,
  written lesson, quiz or exercise), **Notes** and **Materials**.
- **The video player**: play and pause, seek, back and forward 10 seconds,
  speeds 0.5x to 2x, volume and mute, captions (English and Azerbaijani),
  picture in picture, full screen, keyboard shortcuts. It resumes where the
  student stopped, on any device, saves the position every 15 seconds and on
  pause or leaving, marks the lesson complete at 90%, and offers the next
  lesson with a short countdown. Nothing is downloaded until the student
  presses play beyond the file's header (`preload="metadata"`).
- **Quizzes**: one correct answer, several correct answers, or a number (with a
  tolerance). The answers stay on the server; the website marks the attempt,
  shows the score, and (as Alish chooses) the correct answers and explanations
  after every attempt or only after passing. Passing completes the lesson;
  every attempt is kept.
- **Exercises**: the task, the files to work on, and a solution (text and
  files) that appears only when the student asks for it.
- **Notes**: private notes per lesson, saved as they type, with timestamp
  chips that jump to a moment in the video; all notes on `/learn/notes`.
- **Downloads**: PDF, Excel, PowerPoint, CSV, Power BI, ZIP and others,
  served only to students with access.
- **Completion**: per lesson, per module and per course.

Both languages (English and Azerbaijani) are complete. The layout was checked
at MacBook, iPad, iPhone and Android sizes.

---

## 2. How access works

Alish decides access by hand after payment. **Submitting an application never
grants paid access**, and there is no payment gateway.

A module is open to a student when the module is published, its release date
(if any) has passed, and the student has an active, unexpired enrollment in
the course that gives **full course access**, **grants this module**, or the
module is marked **free for every enrolled student**.

A lesson opens when it is published and its module is open, or when it is a
**free preview** (in a published, released module). Staff always see
everything.

Every rule is applied on the server, on every request:

| What a student tries | What happens |
| --- | --- |
| Opening a lesson of a module they do not have | The locked page: title, the module name, **Ask about access**. No text, video, files or ids. |
| Opening a lesson in a module that opens later | "This module opens on ...". Nothing else. |
| Guessing a lesson address, or a real lesson under the wrong module | 404 |
| Requesting a video, caption or file of a lesson they cannot open | 404 |
| Saving progress, notes, quiz answers or asking for a solution on such a lesson | 404, nothing stored |
| Marking a quiz complete without passing it | Refused (409) |
| Asking for a solution file before asking for the solution | 404 |
| Any request from another website | Refused (403) |
| Access expired, revoked, paused, or the student suspended | The course answers 404 at once; videos, captions and files too |

Quiz answers and explanations are never sent to the browser before the
student submits. Video files are never public: they are streamed through the
website after the access check, never cached by browsers or shared caches,
and the storage address is never shown.

Nothing protects against screen recording (there is no DRM on any affordable
option).

---

## 3. Videos: where they live and what it costs

A lesson video can come from four places. The admin panel explains each one
with its cost and limits, so Alish chooses per lesson.

| | Private upload (R2) | Google Drive, in the website's player | Google Drive, in Drive's player | YouTube |
| --- | --- | --- | --- | --- |
| Who can watch | Signed-in students with access | Signed-in students with access | The Google accounts it is shared with | **Anyone with the link** |
| Student needs | Nothing | Nothing | A Google account, signed in, third-party cookies | Nothing |
| Resume, speeds, captions, progress, completion | Yes | Yes | No (Google's player) | No |
| Revoking access | Immediate | Immediate | A sharing task (manual or automatic) | Not possible |
| Reliability | High (Cloudflare) | Google limits how much one file may be downloaded per day (undocumented; resets within about 24 hours) | Cookie and account problems on Safari, Firefox and Brave | High |
| Cost | Free up to 10 GB, then about US$0.015 per GB per month | Free (Drive storage: 15 GB free, shared with Gmail) | Free | Free |
| Use for | Paid lessons, **recommended** | Paid lessons, when the file stays in Drive | Fallback only | Free previews and marketing |

### Recommendation

1. **Private upload (Cloudflare R2) for paid lessons.** The buckets already
   exist on the account. Storage is free up to 10 GB; above that it is about
   US$0.015 per GB per month. Watching costs nothing extra: R2 charges no
   bandwidth, and reads are free up to 10 million a month. A library of 20
   hours of 1080p video (about 36 GB) costs about **US$0.40 a month**; 50 GB
   about US$0.60. Worker requests stay within the free plan (100,000 a day)
   for a small class. **Going beyond 10 GB is a paid charge on the Cloudflare
   account and needs Alish's approval first.**
2. **Google Drive in the website's player** when Alish prefers to keep a video
   in Drive. Free, private (the file stays Restricted), and students need no
   Google account. The risk is Google's per-file download limit: a video many
   students watch on the same day may stop playing until Google lifts the
   limit. The admin panel shows the reason on the lesson when that happens,
   and the student sees a clear "not available right now" message. Needs the
   Google Cloud setup (section 7) and each video chosen once with **Choose from
   Google Drive**.
3. **Drive's own player** only as a fallback: it depends on third-party
   cookies and the right Google account, which cause most support requests.

Not chosen: **Cloudflare Stream** (about US$5 per 1,000 minutes stored plus
US$1 per 1,000 minutes watched), Vimeo, Bunny Stream and Mux. They add
adaptive quality for slow connections, but cost money every month. Worth
reconsidering only with many students on slow mobile connections. **No paid
service has been switched on.**

### Files that play everywhere

Both R2 and Drive-in-the-website serve the original file, so the file itself
must play in every browser: **MP4 (H.264 video, AAC audio)**, 1080p or 720p, at
about 3 to 5 Mbit/s. iPhone, iPad, Safari, Chrome, Firefox and Android all play
this; the website supports the byte-range requests Safari and iOS require
(including Safari's first "bytes=0-1" probe). WebM works on Android and
desktop Chrome and Firefox but not on older iPhones; prefer MP4. HandBrake
(free) with the "Fast 1080p30" preset produces a suitable file.

Captions: upload a `.vtt` or `.srt` file per language on the lesson. SRT is
converted to WebVTT when played.

---

## 4. Building a course (Alish, no code)

Admin panel > **Courses**:

1. **Create draft**, fill in the texts, upload a cover image, and set the
   **price in the learning portal** (shown to students beside modules they do
   not have; no payment is taken on the website).
2. **Modules and lessons**: **Add module** with its title and summary. Under
   **Access**: a release date (**Opens on**), a module price, and **Free for
   every enrolled student**. Reorder with the arrows; publish each module.
3. **Add lesson** in a module: Video, Written lesson, **Quiz**, **Exercise**,
   Download or External link.
   - **Video**: choose Private upload (drag the MP4 in; large files upload in
     parts and survive a dropped connection), Google Drive, YouTube or another
     player. For Drive, choose **How students watch**; **Check the file**
     warns when a file is shared with anyone who has the link. Add captions.
   - **Quiz**: add questions, mark the correct answers, add explanations, set
     the pass mark and when answers are shown. The editor says what is missing
     before the quiz can be published.
   - **Exercise**: write the task, attach the data files in **Materials**,
     write the solution, and tick **Solution file** on files that must stay
     hidden until the student asks.
   - **Free preview** opens a lesson to every enrolled student, also those
     without the module.
4. **Preview in portal** shows a lesson as students see it. **Publish lesson**,
   then **Publish** the course.

**Duplicate** copies a course with every module, lesson, quiz, exercise,
caption, price and setting as a new draft.

## 5. Enrolling and managing students

Admin panel > **Students** > a student > **Enrollments and access**: **Full
course access** or individual modules (for example 3 of 7), optionally
**Access until**, then **Save access**. It applies on the student's next page
load. **Pause**, **Restore** and **Revoke** work immediately; progress is kept.

## 6. Progress and analytics (from the website's own records)

- **Students**: percentage, completed and remaining lessons, last lesson and
  position, quiz results, minutes watched per day.
- **Alish**: on each course, **Students and progress**: enrolled and active
  students, average progress, students who may need a nudge (no activity for
  14 days, or none in the first week), weekly active students, each student's
  progress, last activity, watch time and quiz average, module completion,
  lesson engagement (how many students started and completed each lesson,
  how far into each video they got on average, minutes watched) and quiz
  performance (attempts, students who passed, average best score, the
  question answered wrongly most often).

No third-party analytics or trackers are used for any of this.

---

## 7. Needs setting up outside the code

| What | Why | Who |
| --- | --- | --- |
| Approve merging `feature/integrated-lms` and deploying | The branch is not in production | Alish / Mursal |
| Approve R2 storage beyond 10 GB, if needed | Paid beyond the free allowance (about US$0.015 per GB per month) | Alish |
| Google Cloud project, OAuth client, Picker key (docs/GOOGLE-DRIVE.md, section 3) and the four `GOOGLE_*` Worker secrets | Needed for Drive videos in the website's player and automatic sharing | Alish, with Mursal |
| Connect Google Drive (Video sharing page) and choose each Drive video once with **Choose from Google Drive** | The website may only open files chosen this way | Alish |
| Encode videos as MP4 (H.264, AAC) | Plays on every device | Alish |
| Captions files (.vtt or .srt), if wanted | Optional | Alish |
| A first real test with one video and a test student, on an iPhone and an Android phone | The Google side has only been tested against a local stand-in | Alish / Mursal |

## 8. Tests

`e2e/worker/lms.spec.ts` runs the whole workflow on the real Workers runtime
with a throwaway database and a local stand-in for Google Drive
(`e2e/mock-services.mjs`): the owner builds the course (free, paid and
scheduled modules, a video with captions, a quiz, an exercise with a hidden
solution file, a free preview), enrolls a student in selected modules; the
student signs in, plays the video, leaves and resumes at the saved position,
completes it, fails and then passes the quiz, downloads the exercise file and
opens the solution; every restriction in section 2 is probed with guessed
addresses and modified requests; a Drive video streams through the website,
the download limit and a link-shared file are reported to the owner; the owner
sees the progress, lets access expire, adds a module and revokes access.

```bash
pnpm build:worker
E2E_SKIP_RESTART=1 node scripts/e2e-worker.mjs -- lms.spec --project=chromium-desktop
```

Filter with `lms.spec`, not `lms`: Playwright matches the filter against the
full file path, so a folder name containing "lms" would select every spec.
Run one browser project at a time. WebKit is much slower than Chromium on a
busy machine, and on macOS it can occasionally stop mid-click; a WebKit
timeout without a failed check is worth one re-run before it is treated as a
fault.

On 1 January 2027 the 15 tests passed on desktop Chromium, Android Chrome,
iPhone Safari and desktop Safari (WebKit); the iPad project was not run.

## 9. Known limits

- No DRM: screen recording is always possible.
- Release dates are per module, not per lesson.
- No certificates of completion yet.
- No adaptive quality: the original file is streamed (section 3).
- Drive in the website's player depends on Google's undocumented per-file
  download limit.
