-- Indexes for larger data sets (thousands of students, hundreds of lessons).
-- Additive only: no table, column or row is changed. Each index serves a
-- query that otherwise reads a whole table; none is on a column that
-- progress saves update, so saving progress costs no extra writes.

-- A student's attempts at one quiz (lesson page, newest first) and per-lesson totals.
CREATE INDEX IF NOT EXISTS quiz_attempts_user_lesson ON quiz_attempts (user_id, lesson_id, created_at DESC);

-- The student's own study days on the dashboard (the primary key starts with the course).
CREATE INDEX IF NOT EXISTS study_days_user_day ON study_days (user_id, day);

-- Admin Students list: newest students first.
CREATE INDEX IF NOT EXISTS users_role_created ON users (role, created_at DESC);

-- Admin access list: most recently changed enrollments first.
CREATE INDEX IF NOT EXISTS enrollments_updated ON enrollments (updated_at DESC);

-- Background cleanup of expired rate-limit windows and revoked sessions.
CREATE INDEX IF NOT EXISTS rate_limits_window ON rate_limits (window_start);
CREATE INDEX IF NOT EXISTS sessions_revoked ON sessions (revoked_at) WHERE revoked_at IS NOT NULL;

-- Lesson titles for a Google Drive file (Video sharing page and student page).
CREATE INDEX IF NOT EXISTS lessons_gdrive_ref ON lessons (video_ref) WHERE video_provider = 'gdrive';
