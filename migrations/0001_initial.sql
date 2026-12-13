-- ANLYTICS application schema (Cloudflare D1 / SQLite).
-- Times are milliseconds since the epoch (INTEGER); calendar dates are 'YYYY-MM-DD' (TEXT).
-- Localised content is stored as JSON objects of the form {"en": ..., "az": ...}.
-- D1 enforces foreign keys.

-- ---------------------------------------------------------------------------
-- People, sessions and sign-in
-- ---------------------------------------------------------------------------

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'editor', 'instructor', 'student')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended')),
  locale        TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'az')),
  phone         TEXT,
  company       TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  last_login_at INTEGER,
  invited_by    TEXT REFERENCES users (id) ON DELETE SET NULL
);
CREATE INDEX users_role_status ON users (role, status);

-- Internal notes about a person (students). Never shown to the person.
CREATE TABLE user_notes (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  author_id  TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX user_notes_user ON user_notes (user_id, created_at DESC);

-- Only a hash of the cookie value is stored: a database leak does not leak sessions.
CREATE TABLE sessions (
  id_hash      TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at   INTEGER,
  user_agent   TEXT
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

-- Single-use sign-in and invitation links (hash of the token only).
CREATE TABLE auth_tokens (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  purpose     TEXT NOT NULL CHECK (purpose IN ('signin', 'invite')),
  next_path   TEXT,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  used_at     INTEGER
);
CREATE INDEX auth_tokens_user ON auth_tokens (user_id);
CREATE INDEX auth_tokens_expiry ON auth_tokens (expires_at);

-- Fixed-window counters; keys are hashed, so no email or IP address is stored.
CREATE TABLE rate_limits (
  key          TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL,
  PRIMARY KEY (key, window_start)
);

CREATE TABLE audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          INTEGER NOT NULL,
  actor_id    TEXT REFERENCES users (id) ON DELETE SET NULL,
  actor_email TEXT,
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   TEXT,
  summary     TEXT NOT NULL,
  detail      TEXT
);
CREATE INDEX audit_log_at ON audit_log (at DESC);
CREATE INDEX audit_log_entity ON audit_log (entity_type, entity_id);
CREATE INDEX audit_log_actor ON audit_log (actor_id, at DESC);

-- ---------------------------------------------------------------------------
-- Media (files live in R2; this is the catalogue)
-- ---------------------------------------------------------------------------

CREATE TABLE media (
  id           TEXT PRIMARY KEY,
  bucket       TEXT NOT NULL CHECK (bucket IN ('public', 'private')),
  storage_key  TEXT NOT NULL UNIQUE,
  filename     TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size         INTEGER NOT NULL DEFAULT 0,
  kind         TEXT NOT NULL CHECK (kind IN ('image', 'video', 'pdf', 'spreadsheet', 'powerbi', 'data', 'archive', 'document')),
  width        INTEGER,
  height       INTEGER,
  title        TEXT,
  alt_en       TEXT,
  alt_az       TEXT,
  status       TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('uploading', 'ready', 'failed')),
  upload_id    TEXT,
  part_size    INTEGER,
  parts        TEXT,
  created_by   TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX media_bucket_created ON media (bucket, created_at DESC);
CREATE INDEX media_status ON media (status, created_at);

-- ---------------------------------------------------------------------------
-- Courses, modules, lessons
-- ---------------------------------------------------------------------------

CREATE TABLE courses (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  position      INTEGER NOT NULL DEFAULT 0,
  level         TEXT NOT NULL DEFAULT 'Beginner' CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  format        TEXT NOT NULL DEFAULT 'Cohort' CHECK (format IN ('Cohort', 'Self-paced', 'Hybrid')),
  audience      TEXT NOT NULL DEFAULT 'Both' CHECK (audience IN ('B2C', 'B2B', 'Both')),
  category      TEXT,
  featured      INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  enrolling     INTEGER NOT NULL DEFAULT 0 CHECK (enrolling IN (0, 1)),
  instructor_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  image_id      TEXT REFERENCES media (id) ON DELETE SET NULL,
  content       TEXT NOT NULL DEFAULT '{}',
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  published_at  INTEGER
);
CREATE INDEX courses_status_position ON courses (status, position);
CREATE INDEX courses_instructor ON courses (instructor_id);

-- Deleting a module or lesson that students may hold access to is refused (RESTRICT);
-- the admin archives instead.
CREATE TABLE course_modules (
  id         TEXT PRIMARY KEY,
  course_id  TEXT NOT NULL REFERENCES courses (id) ON DELETE RESTRICT,
  slug       TEXT NOT NULL,
  position   INTEGER NOT NULL,
  status     TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  content    TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (course_id, slug)
);
CREATE INDEX course_modules_course ON course_modules (course_id, position);

CREATE TABLE lessons (
  id             TEXT PRIMARY KEY,
  module_id      TEXT NOT NULL REFERENCES course_modules (id) ON DELETE RESTRICT,
  slug           TEXT NOT NULL,
  position       INTEGER NOT NULL,
  type           TEXT NOT NULL DEFAULT 'video' CHECK (type IN ('video', 'text', 'download', 'external')),
  status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  minutes        INTEGER,
  video_media_id TEXT REFERENCES media (id) ON DELETE SET NULL,
  video_url      TEXT,
  content        TEXT NOT NULL DEFAULT '{}',
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  UNIQUE (module_id, slug)
);
CREATE INDEX lessons_module ON lessons (module_id, position);
CREATE INDEX lessons_video ON lessons (video_media_id);

CREATE TABLE lesson_resources (
  id         TEXT PRIMARY KEY,
  lesson_id  TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('file', 'link')),
  media_id   TEXT REFERENCES media (id) ON DELETE RESTRICT,
  url        TEXT,
  title_en   TEXT NOT NULL,
  title_az   TEXT,
  created_at INTEGER NOT NULL,
  CHECK ((kind = 'file' AND media_id IS NOT NULL) OR (kind = 'link' AND url IS NOT NULL))
);
CREATE INDEX lesson_resources_lesson ON lesson_resources (lesson_id, position);
CREATE INDEX lesson_resources_media ON lesson_resources (media_id);

-- ---------------------------------------------------------------------------
-- Enrollment, access and manual payments
-- ---------------------------------------------------------------------------

CREATE TABLE enrollments (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id      TEXT NOT NULL REFERENCES courses (id) ON DELETE RESTRICT,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked')),
  full_access    INTEGER NOT NULL DEFAULT 0 CHECK (full_access IN (0, 1)),
  payment_status TEXT NOT NULL DEFAULT 'not_recorded' CHECK (payment_status IN ('paid', 'pending', 'complimentary', 'not_recorded')),
  expires_on     TEXT,
  granted_by     TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  UNIQUE (user_id, course_id)
);
CREATE INDEX enrollments_course ON enrollments (course_id, status);

-- One row per purchased module. Revoking a module deletes its row; history stays in enrollment_events.
CREATE TABLE enrollment_modules (
  enrollment_id TEXT NOT NULL REFERENCES enrollments (id) ON DELETE CASCADE,
  module_id     TEXT NOT NULL REFERENCES course_modules (id) ON DELETE RESTRICT,
  granted_at    INTEGER NOT NULL,
  granted_by    TEXT REFERENCES users (id) ON DELETE SET NULL,
  PRIMARY KEY (enrollment_id, module_id)
);
CREATE INDEX enrollment_modules_module ON enrollment_modules (module_id);

CREATE TABLE enrollment_events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  enrollment_id TEXT NOT NULL REFERENCES enrollments (id) ON DELETE CASCADE,
  at            INTEGER NOT NULL,
  actor_id      TEXT REFERENCES users (id) ON DELETE SET NULL,
  action        TEXT NOT NULL,
  summary       TEXT NOT NULL
);
CREATE INDEX enrollment_events_enrollment ON enrollment_events (enrollment_id, at DESC);

-- Records of payments received outside the site. They never grant access by themselves.
-- user_id becomes NULL if the student's personal data is deleted; the accounting record stays.
CREATE TABLE payments (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users (id) ON DELETE SET NULL,
  payer_label  TEXT NOT NULL,
  course_id    TEXT REFERENCES courses (id) ON DELETE SET NULL,
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency     TEXT NOT NULL CHECK (length(currency) = 3),
  paid_on      TEXT NOT NULL,
  method       TEXT,
  reference    TEXT,
  status       TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'pending', 'refunded')),
  notes        TEXT,
  recorded_by  TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at   INTEGER NOT NULL
);
CREATE INDEX payments_user ON payments (user_id, paid_on DESC);
CREATE INDEX payments_paid_on ON payments (paid_on DESC);

CREATE TABLE lesson_progress (
  user_id          TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson_id        TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  completed_at     INTEGER,
  position_seconds INTEGER NOT NULL DEFAULT 0,
  updated_at       INTEGER NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX lesson_progress_recent ON lesson_progress (user_id, updated_at DESC);
CREATE INDEX lesson_progress_lesson ON lesson_progress (lesson_id);

-- ---------------------------------------------------------------------------
-- Website content (structured sections, draft and published)
-- ---------------------------------------------------------------------------

CREATE TABLE content_entries (
  key              TEXT PRIMARY KEY,
  draft            TEXT,
  published        TEXT,
  draft_updated_at INTEGER,
  draft_updated_by TEXT REFERENCES users (id) ON DELETE SET NULL,
  published_at     INTEGER,
  published_by     TEXT REFERENCES users (id) ON DELETE SET NULL,
  version          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE content_revisions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  key          TEXT NOT NULL,
  data         TEXT NOT NULL,
  published_at INTEGER NOT NULL,
  published_by TEXT REFERENCES users (id) ON DELETE SET NULL
);
CREATE INDEX content_revisions_key ON content_revisions (key, id DESC);

-- Small key/value store: content_version (bumped on every publish) and similar.
CREATE TABLE app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO app_meta (key, value) VALUES ('content_version', '1');

-- ---------------------------------------------------------------------------
-- Enquiries (B2B pipeline and every other form)
-- ---------------------------------------------------------------------------

CREATE TABLE enquiries (
  id              TEXT PRIMARY KEY,
  ref             TEXT NOT NULL UNIQUE,
  submission_key  TEXT UNIQUE,
  kind            TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'proposal', 'accepted', 'closed', 'archived')),
  name            TEXT,
  email           TEXT,
  company         TEXT,
  position        TEXT,
  service         TEXT,
  size            TEXT,
  timeline        TEXT,
  tools           TEXT,
  message         TEXT,
  details         TEXT,
  locale          TEXT,
  page            TEXT,
  assigned_to     TEXT REFERENCES users (id) ON DELETE SET NULL,
  notify_status   TEXT NOT NULL DEFAULT 'pending' CHECK (notify_status IN ('pending', 'sent', 'failed', 'not_configured')),
  notify_attempts INTEGER NOT NULL DEFAULT 0,
  notify_error    TEXT,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX enquiries_created ON enquiries (created_at DESC);
CREATE INDEX enquiries_status ON enquiries (status, created_at DESC);
CREATE INDEX enquiries_kind ON enquiries (kind, created_at DESC);
CREATE INDEX enquiries_assigned ON enquiries (assigned_to);

CREATE TABLE enquiry_activity (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  enquiry_id TEXT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  at         INTEGER NOT NULL,
  actor_id   TEXT REFERENCES users (id) ON DELETE SET NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('note', 'status', 'assign', 'notify', 'created')),
  body       TEXT NOT NULL
);
CREATE INDEX enquiry_activity_enquiry ON enquiry_activity (enquiry_id, at DESC);
