-- Learning platform: quizzes and exercises, free previews, free modules,
-- scheduled modules, structured prices, captions, streamed Drive videos,
-- study notes, quiz attempts and study time.
--
-- Additive only: new columns with defaults that keep today's behaviour, and
-- new tables. No existing row is changed or removed.

-- Lessons ---------------------------------------------------------------------

-- A quiz or an exercise. Stored beside `type` (kept as 'text') because
-- widening the type CHECK would mean rebuilding the lessons table.
ALTER TABLE lessons ADD COLUMN activity TEXT CHECK (activity IS NULL OR activity IN ('quiz', 'exercise'));
-- Questions with their answers, or an exercise's solution. Graded and
-- revealed on the server: never sent to the browser as stored.
ALTER TABLE lessons ADD COLUMN activity_data TEXT;
-- Free preview: every student enrolled in the course may open this lesson,
-- even when its module is not in their enrollment.
ALTER TABLE lessons ADD COLUMN preview INTEGER NOT NULL DEFAULT 0 CHECK (preview IN (0, 1));
-- Drive videos: 'embed' (Google's player, the file shared with each student)
-- or 'stream' (the website's player, streamed by the server; no sharing).
ALTER TABLE lessons ADD COLUMN video_delivery TEXT NOT NULL DEFAULT 'embed' CHECK (video_delivery IN ('embed', 'stream'));

-- A download that belongs to the exercise's solution: available only after
-- the student chooses to see the solution.
ALTER TABLE lesson_resources ADD COLUMN solution INTEGER NOT NULL DEFAULT 0 CHECK (solution IN (0, 1));

-- Modules and courses -----------------------------------------------------------

-- Students (not staff) see the module's lessons from this date (YYYY-MM-DD, UTC).
ALTER TABLE course_modules ADD COLUMN release_on TEXT;
-- Free module: open to every student enrolled in the course, whatever the modules granted.
ALTER TABLE course_modules ADD COLUMN free INTEGER NOT NULL DEFAULT 0 CHECK (free IN (0, 1));
-- Price of the module on its own (minor units of the course currency). Shown only; never charges.
ALTER TABLE course_modules ADD COLUMN price_minor INTEGER CHECK (price_minor IS NULL OR price_minor >= 0);

ALTER TABLE courses ADD COLUMN price_minor INTEGER CHECK (price_minor IS NULL OR price_minor >= 0);
ALTER TABLE courses ADD COLUMN currency TEXT NOT NULL DEFAULT 'AZN' CHECK (length(currency) = 3);

-- Progress --------------------------------------------------------------------

-- Seconds of video played (reported by the player, capped per report).
ALTER TABLE lesson_progress ADD COLUMN watched_seconds INTEGER NOT NULL DEFAULT 0;
-- Length of the video as the player measured it.
ALTER TABLE lesson_progress ADD COLUMN duration_seconds INTEGER;
ALTER TABLE lesson_progress ADD COLUMN started_at INTEGER;
-- When the student chose to see an exercise's solution.
ALTER TABLE lesson_progress ADD COLUMN revealed_at INTEGER;

-- New tables --------------------------------------------------------------------

-- WebVTT captions for a video lesson, one per language.
CREATE TABLE lesson_captions (
  id         TEXT PRIMARY KEY,
  lesson_id  TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  lang       TEXT NOT NULL CHECK (lang IN ('en', 'az')),
  media_id   TEXT NOT NULL REFERENCES media (id) ON DELETE RESTRICT,
  created_at INTEGER NOT NULL,
  UNIQUE (lesson_id, lang)
);

-- A student's own notes on a lesson. Private to the student.
CREATE TABLE lesson_notes (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson_id  TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX lesson_notes_recent ON lesson_notes (user_id, updated_at DESC);

CREATE TABLE quiz_attempts (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson_id  TEXT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  score      INTEGER NOT NULL,
  total      INTEGER NOT NULL,
  passed     INTEGER NOT NULL CHECK (passed IN (0, 1)),
  -- The answers given and which questions were right: JSON.
  answers    TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX quiz_attempts_user ON quiz_attempts (user_id, created_at DESC);
CREATE INDEX quiz_attempts_lesson ON quiz_attempts (lesson_id, created_at DESC);

-- Study time per student, course and day (UTC), for the student's activity
-- and the course analytics. First-party; nothing leaves the database.
CREATE TABLE study_days (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  day       TEXT NOT NULL,
  seconds   INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, course_id, day)
);
CREATE INDEX study_days_course ON study_days (course_id, day);
