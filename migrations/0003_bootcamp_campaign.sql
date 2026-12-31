-- Bootcamp campaign (/bootcamp): visit and click counts, what a campaign
-- application asked for, and courses kept off the public courses page.
-- Additive only: one new table and new columns with defaults. No existing
-- row changes meaning.

-- ---------------------------------------------------------------------------
-- Campaign event counts
-- ---------------------------------------------------------------------------
-- One row per day, event and campaign source, holding a count. No visitor
-- identifier, IP address, cookie or user agent is stored: a page view adds
-- one to a number. Empty strings stand for "not given" so the key stays
-- unique. day is the calendar day in Baku time (UTC+4), like the offer.
--   event   view, quiz_complete, cta_click, whatsapp_click, instagram_click,
--           free_request, form_open, application_submit
--   detail  where on the page (hero, quiz, pricing...) or the quiz score
CREATE TABLE campaign_events (
  campaign  TEXT NOT NULL,
  day       TEXT NOT NULL,
  event     TEXT NOT NULL,
  detail    TEXT NOT NULL DEFAULT '',
  locale    TEXT NOT NULL DEFAULT '',
  source    TEXT NOT NULL DEFAULT '',
  medium    TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  content   TEXT NOT NULL DEFAULT '',
  count     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (campaign, day, event, detail, locale, source, medium, utm_campaign, content)
) WITHOUT ROWID;

-- ---------------------------------------------------------------------------
-- What a campaign application asked for
-- ---------------------------------------------------------------------------
-- JSON: { "campaign": "bootcamp", "intent": "join" | "free" | "modules",
--         "modules": [{ "id", "n", "title" }], "price": "200 AZN (early)",
--         "source": { "source", "medium", "campaign", "content" } }
-- NULL for applications from the course pages.
ALTER TABLE course_applications ADD COLUMN campaign TEXT;

-- ---------------------------------------------------------------------------
-- Courses kept off the public courses page
-- ---------------------------------------------------------------------------
-- 0: a published course students can open in the portal, with no public
-- course page and no card on /courses (the bootcamp is sold on /bootcamp).
ALTER TABLE courses ADD COLUMN listed INTEGER NOT NULL DEFAULT 1 CHECK (listed IN (0, 1));
