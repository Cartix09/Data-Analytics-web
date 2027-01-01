# Course videos in Google Drive

How lesson videos are stored in Alish's Google Drive, how each student gets access to exactly the videos their enrollment opens, and what this can and cannot protect.

**Two ways to play a Drive video** (chosen per lesson, under **How students watch**):

- **In the website's player** (recommended when a video stays in Drive). The website fetches the file from Drive with the connected Google account, after checking the student's access, and streams it into its own player. Students need no Google account, never see Drive, and get resume, speeds, captions and progress. The file stays Restricted; nothing is shared with students, so sections 1 to 3 below do not apply to these lessons. Needs automatic sharing connected (section 3) and the video chosen once with **Choose from Google Drive**. Limit: Google caps how much one file may be downloaded per day (undocumented; it resets within about 24 hours). When that happens the lesson page in the admin panel shows the reason.
- **In Google Drive's player**: the file is shared with each student's Google account and played in Google's player, as described below. Fallback only.

Where else a video can live, with costs: [`LEARNING-PLATFORM.md`](LEARNING-PLATFORM.md), section 3.

**Status (December 2026).** The website side is built and tested against a local stand-in for Google (`e2e/worker/business.spec.ts`). It has **not** been tried with a real Google account. Before relying on it, test it once with one real video and a test student (section 6).

---

## 1. How it works

1. Alish uploads the video to his Google Drive. **General access stays Restricted.** Never "Anyone with the link".
2. In the admin panel (Courses > lesson > **Video**), he chooses **Google Drive** and pastes the video's link (or chooses it with **Choose from Google Drive** once automatic sharing is connected). The editor checks the link: folders, Docs and Sheets links, other sites and incomplete links are refused with an explanation. **Preview** shows it in the editor.
3. When a student has access to that lesson (an active enrollment, the module granted, the course and lesson published), the website adds a task: share this file with this student's Google account as **Viewer**.
4. The task is done by hand (section 2) or automatically through the Drive API (section 3).
5. In the portal, the lesson shows a dark 16:9 frame with **Play video**. Google's player loads only when the student presses it. **Open in Google Drive** opens the same file in Drive, and **Video not playing?** lists the usual fixes.
6. When access ends (enrollment revoked, paused or expired, module removed, course or lesson unpublished, student suspended or deleted, Google account changed), the website adds a task to remove the access. **It never removes access that another student's valid enrollment still needs** (two accounts using the same Google account, for example).

**Which Google account?** The student's sign-in email, unless it is changed:

- by the team, on the student's page (**Google account for course videos**), or
- by the student, in the portal (**Video not playing?** > another Google account). The team confirms the request on the student's page (**Approve** or **Decline**). Only then is anything shared with the new account. Approving queues the removal of the old account's access.

Expiry dates are checked whenever someone with the Owner or Admin role opens the admin panel (at most every 10 minutes) and with **Check access now** on the Video sharing page. There is no background timer: if nobody opens the admin panel, an expired student keeps Drive access until someone does.

---

## 2. Manual sharing (works today, no setup)

Admin panel > **Video sharing** (Owner and Admin only):

- **To share in Drive**: per Google account, the videos to share. For each: **Open in Drive** > **Share** > add the email as **Viewer** > send. Then **Mark as shared** (or **Mark all N as shared**).
- **To remove in Drive**: access that has ended. **Open in Drive** > **Share** > remove the person. Then **Mark as removed**. If the access turns out to be needed again, the website says so and keeps it.

Recommended once per video, in Drive's sharing dialog (gear icon): turn off **Viewers and commenters can see the option to download, print and copy**. This hides the download button for viewers. It is not copy protection (section 5).

---

## 3. Automatic sharing through the Drive API (optional)

The website then shares and removes access itself, one file at a time, as Viewer, **without Google's notification email**. Access tokens are kept on the server only, encrypted with `AUTH_SECRET`; they never reach a browser.

**Minimal access.** The website asks only for `drive.file`: access to the files Alish chooses for lessons with **Choose from Google Drive** (the Google Picker), never the rest of his Drive. Plus `openid email`, to show which account is connected.

What it refuses to do automatically (listed on the Video sharing page with the reason, for manual handling):

- access that comes from a **shared folder** (remove it on the folder),
- **editor or owner** access,
- a file the website was never given (pasted as a link rather than chosen with **Choose from Google Drive**): "The website cannot open this file in Drive",
- an email with no Google account,
- anything when Google's sharing limit is reached (retried at the next check).

### One-time setup in Google Cloud (about 20 minutes, free)

Use the Google account that owns the course videos.

1. Open https://console.cloud.google.com and create a project, e.g. "ANLYTICS website".
2. **APIs & Services > Library**: enable **Google Drive API** and **Google Picker API**.
3. **Google Auth Platform** (OAuth consent screen) > **Get started**:
   - App name "ANLYTICS", user support email: Alish's address.
   - Audience: **External** (a personal Google account cannot choose Internal).
   - Contact email: Alish's address. Accept the policy and create.
4. **Data access** > **Add or remove scopes**: add `.../auth/drive.file`, `openid` and `.../auth/userinfo.email`. Nothing else.
5. **Audience**: add Alish's Google account as a test user, then **Publish app** (status **In production**). In **Testing** status Google expires the connection after 7 days. Because only Alish signs in to this app, Google may show "Google hasn't verified this app" when he connects; he can continue with **Advanced** > **Go to ANLYTICS**, since it is his own app.
6. **Clients** > **Create client** > **Web application**:
   - Authorised JavaScript origins: `https://anlytics.pl`
   - Authorised redirect URIs: `https://anlytics.pl/api/admin/google/callback`
   - Save the **Client ID** and **Client secret**.
7. **APIs & Services > Credentials** > **Create credentials** > **API key** (for the Picker):
   - Application restrictions: **Websites**, `https://anlytics.pl/*`
   - API restrictions: **Google Picker API** only.
8. The **project number**: IAM & Admin > Settings.
9. Add them to the Worker (they are never committed):

   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put GOOGLE_PICKER_API_KEY
   npx wrangler secret put GOOGLE_PROJECT_NUMBER
   ```

   The Picker key and project number are public by design (the Picker runs in the admin's browser); the restrictions in step 7 are what protect the key.
10. Admin panel > **Video sharing** > **Connect Google Drive** > sign in with the account that owns the videos > allow.
11. For each existing Drive lesson: open it and use **Choose from Google Drive** once. Videos pasted as links before connecting cannot be shared automatically until this is done (the website is only allowed files chosen in the Picker).

**Disconnect** (Video sharing page) revokes the website's access at Google. Access already given in Drive stays; new work is listed for manual sharing again.

---

## 4. Limits of Drive playback (from Google's documentation)

- **Third-party cookies.** Playing a Drive video inside another site needs Google's cookies. Safari, Firefox and Brave can block them; the student then uses **Open in Google Drive**.
- **Signed in with the right account.** The video is shared with one Google account. A browser signed in to several accounts may use the wrong one; **Open in Google Drive** lets the student switch.
- **Processing.** A newly uploaded video can show "still processing" for a while; long or large files take longer.
- **Quality.** Drive's player streams at up to 1080p, whatever the original.
- **Playback limits.** Google may limit how often a file can be played, especially without signing in.
- **No progress tracking in Drive's player.** The website cannot see whether, or how much of, a video played in Google's (or YouTube's) player was watched. Students mark those lessons complete themselves. Videos played in the website's player are tracked.
- **Storage.** A free Google account has 15 GB, shared with Gmail and Google Photos. More storage is a paid Google One plan (needs Alish's approval).

---

## 5. What this protects, and what it does not

- A link alone opens nothing: only the Google accounts added as Viewer can play the file.
- The portal checks access on every page load; a student without access never sees the lesson or the file id.
- Removing access in the portal is immediate; **removing it in Drive is not** (manual work, or the next automatic check). Until then the student can still open the file directly in Drive.
- There is **no DRM**. A viewer can record the screen, and anyone who knows a student's Google password can watch. Hiding the download button helps against casual copying only.
- Videos are never made public. In Drive's player they are not proxied through the website; in the website's player they are streamed through it to signed-in students with access, never cached. The website stores only file ids and emails, not the videos.

---

## 6. First real test (before telling students)

1. Upload a short test video to Drive (Restricted).
2. Create a test course or use a draft lesson; paste the link; publish the lesson in a module.
3. Create a test student with a second Google account you control; grant the module.
4. Share (by hand, or check that the API did it) and play the video in the portal in Chrome and Safari, signed in with that account.
5. Revoke the enrollment; check the task appears under **To remove** (or that the API removed it) and that the test account can no longer open the file in Drive.

---

## 7. Choosing where a video lives

| | Google Drive | YouTube (unlisted) | Private upload (R2) | Streaming platform (Cloudflare Stream, Bunny Stream, Vimeo, Mux) |
| --- | --- | --- | --- | --- |
| Who can watch | Only the Google accounts it is shared with | **Anyone with the link** | Only signed-in students with access (checked by the website) | Depends on the platform's signed links |
| Cost | Free up to 15 GB (shared with Gmail and Photos) | Free | Free up to 10 GB, then about US$0.015 per GB per month, no bandwidth charge (needs approval beyond 10 GB) | Paid, usually per minute stored and watched (needs approval) |
| Student needs | Nothing in the website's player; in Drive's player a Google account, third-party cookies or Open in Drive | Nothing | Nothing | Nothing |
| Playback | Google's player, up to 1080p, may need processing | Adaptive streaming | The original file, streamed in byte ranges through the website | Adaptive streaming, best quality on slow connections |
| Revoking access | A task in Video sharing (manual or API) | Not possible | Immediate | Immediate |
| Best for | Paid lessons kept in Drive, played in the website's player | Free previews and marketing | Paid lessons (recommended) | Many students on slow connections, when budget allows |

Recommendation (January 2027): private upload (R2) for paid lessons, Google Drive in the website's player when a video stays in Drive, Drive's own player only as a fallback, YouTube only for free material. Costs and reasons: [`LEARNING-PLATFORM.md`](LEARNING-PLATFORM.md), section 3. No paid service is switched on.
