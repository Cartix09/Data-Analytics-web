-- Course applications, lesson video providers and Google Drive video access.
-- Additive only: new tables and new columns. No existing row is changed except
-- to fill the new columns from data already present.

-- ---------------------------------------------------------------------------
-- Course applications
-- ---------------------------------------------------------------------------
-- An application is stored as an enquiry (kind 'application' or 'waitlist'),
-- so it shares storage, the team notification, retries and the activity log.
-- This table holds what only applications have: the course, the applicant's
-- phone, experience and preferred format, the application stage and, once
-- converted, the student account and enrollment it became.

CREATE TABLE course_applications (
  enquiry_id       TEXT PRIMARY KEY REFERENCES enquiries (id) ON DELETE CASCADE,
  course_id        TEXT REFERENCES courses (id) ON DELETE SET NULL,
  course_slug      TEXT NOT NULL,
  phone            TEXT,
  experience       TEXT,
  learning_format  TEXT,
  stage            TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'accepted', 'awaiting_payment', 'enrolled', 'closed')),
  user_id          TEXT REFERENCES users (id) ON DELETE SET NULL,
  enrollment_id    TEXT REFERENCES enrollments (id) ON DELETE SET NULL,
  stage_changed_at INTEGER NOT NULL
);
CREATE INDEX course_applications_stage ON course_applications (stage, stage_changed_at DESC);
CREATE INDEX course_applications_course ON course_applications (course_id, stage);
CREATE INDEX course_applications_user ON course_applications (user_id);

-- Applications received before this migration: matched to their course by its English title.
INSERT OR IGNORE INTO course_applications (enquiry_id, course_id, course_slug, stage, stage_changed_at)
SELECT e.id, c.id, COALESCE(c.slug, ''),
       CASE e.status WHEN 'contacted' THEN 'contacted' WHEN 'qualified' THEN 'contacted' WHEN 'proposal' THEN 'awaiting_payment'
                     WHEN 'accepted' THEN 'accepted' WHEN 'closed' THEN 'closed' WHEN 'archived' THEN 'closed' ELSE 'new' END,
       e.updated_at
  FROM enquiries e
  LEFT JOIN courses c ON json_extract(c.content, '$.title.en') = e.service
 WHERE e.kind IN ('application', 'waitlist');

-- ---------------------------------------------------------------------------
-- Lesson video providers
-- ---------------------------------------------------------------------------
-- video_provider says where a video lesson plays from:
--   none      no video
--   r2        a private upload (video_media_id), streamed with access checks
--   gdrive    a Google Drive file; video_ref is the Drive file id
--   youtube   a YouTube video; video_ref is the video id
--   external  another player link in video_url (Vimeo, Bunny, Mux...)

ALTER TABLE lessons ADD COLUMN video_provider TEXT NOT NULL DEFAULT 'none' CHECK (video_provider IN ('none', 'r2', 'gdrive', 'youtube', 'external'));
ALTER TABLE lessons ADD COLUMN video_ref TEXT;

UPDATE lessons SET video_provider = 'r2' WHERE video_media_id IS NOT NULL;
UPDATE lessons SET video_provider = 'external' WHERE video_media_id IS NULL AND video_url IS NOT NULL AND type = 'video';

-- ---------------------------------------------------------------------------
-- Google Drive video access
-- ---------------------------------------------------------------------------
-- google_email is the Google account a student's Drive videos are shared
-- with, confirmed by staff (it may differ from the sign-in email).
-- google_email_requested is an address the student proposed in the portal,
-- waiting for staff to confirm it: a student can never point the sharing of
-- paid videos at another account on their own.

ALTER TABLE users ADD COLUMN google_email TEXT;
ALTER TABLE users ADD COLUMN google_email_requested TEXT;

-- One row per Drive file and Google account that should have viewer access
-- (state 'pending' until shared, then 'granted'), or that should lose it
-- ('revoke_pending' until removed in Drive; the row is then deleted).
-- Rows are kept when a student is deleted (user_id becomes NULL), so access
-- still gets removed in Drive. method records how the last change was made.
CREATE TABLE drive_grants (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       TEXT REFERENCES users (id) ON DELETE SET NULL,
  file_id       TEXT NOT NULL,
  google_email  TEXT NOT NULL,
  state         TEXT NOT NULL CHECK (state IN ('pending', 'granted', 'revoke_pending')),
  method        TEXT CHECK (method IN ('manual', 'api')),
  permission_id TEXT,
  error         TEXT,
  attempts      INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE UNIQUE INDEX drive_grants_key ON drive_grants (user_id, file_id, google_email);
CREATE INDEX drive_grants_state ON drive_grants (state, updated_at);
CREATE INDEX drive_grants_file ON drive_grants (file_id, google_email);
