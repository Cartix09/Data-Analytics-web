#!/usr/bin/env node
/**
 * Performance testing only: fills an ISOLATED local database with a large,
 * clearly synthetic data set (thousands of students, hundreds of courses,
 * a 600-lesson course, progress, quiz attempts, enquiries, payments and
 * audit history), so admin and student pages can be measured at scale.
 *
 *   node scripts/perf/seed-scale.mjs --persist-to .wrangler/perf-state --env-file .wrangler/perf-state/test.env
 *
 * It refuses to run without --persist-to (a separate local state folder)
 * and refuses any remote target. Every address is @example.test and every
 * name says "Synthetic". It also writes test-only session tokens for the
 * owner and some students to <persist-to>/sessions.json, keyed with the
 * AUTH_SECRET from the given test env file (never the real one).
 */
import { execFileSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
if (args.some((a) => a === "--remote" || a.startsWith("--env=") || a === "--env")) {
  console.error("This script only writes to an isolated local database.");
  process.exit(1);
}
const persist = opt("--persist-to");
const envFile = opt("--env-file");
if (!persist || !envFile) {
  console.error("Give --persist-to <separate local state folder> and --env-file <test env with AUTH_SECRET>.");
  process.exit(1);
}
if (path.resolve(persist) === path.resolve(".wrangler/state")) {
  console.error("Use a separate state folder, not the everyday local database.");
  process.exit(1);
}
const secret = /^AUTH_SECRET=(.+)$/m.exec(readFileSync(envFile, "utf8"))?.[1]?.trim();
if (!secret) throw new Error("The env file has no AUTH_SECRET.");

const SCALE = {
  students: Number(opt("--students") ?? 2000),
  courses: Number(opt("--courses") ?? 120),
  bigModules: 30,
  bigLessons: 20,
  bigEnrolled: 1200,
};

/* Deterministic pseudo-random numbers, so runs are comparable. */
let seed = 20270101;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

const q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const j = (o) => q(JSON.stringify(o));
const L = (en, az) => ({ en, az });
const now = Date.now();
const DAY = 86_400_000;
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

const out = [];
const rows = (table, cols, list) => {
  // Multi-row inserts keep the import fast; D1 caps one statement at 100 KB.
  let chunk = [];
  let size = 0;
  const flush = () => {
    if (chunk.length) out.push(`INSERT INTO ${table} (${cols.join(", ")}) VALUES\n${chunk.join(",\n")};`);
    chunk = [];
    size = 0;
  };
  for (const r of list) {
    const v = `(${r.map(q).join(", ")})`;
    if (size + v.length > 90_000 || chunk.length >= 200) flush();
    chunk.push(v);
    size += v.length;
  }
  flush();
};

/* A realistic lesson body in both languages (about 3 KB each). */
const para = [
  "Start from the question the report must answer, then decide which table holds each number.",
  "Check the grain of every table: one row per order, per day or per customer changes every total.",
  "Name measures for what they return, and keep one measure per business definition.",
  "Filter early, aggregate late, and compare the result with a number you already trust.",
  "Write down each assumption so a colleague can repeat the analysis next month.",
];
const paraAz = [
  "Hesabatın cavab verməli olduğu sualdan başlayın, sonra hər rəqəmin hansı cədvəldə olduğunu müəyyən edin.",
  "Hər cədvəlin səviyyəsini yoxlayın: sifariş, gün və ya müştəri üzrə bir sətir bütün cəmləri dəyişir.",
  "Ölçüləri qaytardıqları nəticəyə görə adlandırın və hər biznes tərifi üçün bir ölçü saxlayın.",
  "Tez süzün, gec cəmləyin və nəticəni artıq etibar etdiyiniz rəqəmlə müqayisə edin.",
  "Hər fərziyyəni yazın ki, həmkarınız analizi gələn ay təkrarlaya bilsin.",
];
const body = (n, list) =>
  [`## Part ${n}`, ...Array.from({ length: 6 }, (_, k) => `${list[(n + k) % list.length]} ${list[(n + k + 2) % list.length]}`), "### Checklist", ...list.map((p) => `- ${p}`), "```sql\nSELECT region, SUM(revenue) FROM sales GROUP BY region;\n```"].join("\n\n");

const quiz = {
  passPercent: 70,
  reveal: "always",
  questions: [
    { id: "q1", kind: "single", prompt: L("Which chart suits a trend over twelve months?", "On iki ay ərzində trend üçün hansı qrafik uyğundur?"), options: [
      { id: "a", text: L("A line chart", "Xətti qrafik"), correct: true },
      { id: "b", text: L("A pie chart", "Dairəvi qrafik"), correct: false },
    ], explanation: L("Lines show change over time.", "Xətlər zamanla dəyişikliyi göstərir.") },
    { id: "q2", kind: "number", prompt: L("What is 540 + 120?", "540 + 120 neçədir?"), options: [], answer: 660, tolerance: 0, explanation: L("660.", "660.") },
  ],
};

/* ---------------- people ---------------- */
const owner = { id: "usr_syn_owner", email: "owner@example.test" };
const students = Array.from({ length: SCALE.students }, (_, i) => ({
  id: `usr_syn_${i}`,
  email: `synthetic.student${i}@example.test`,
  name: `Synthetic Student ${i}`,
  google: i % 2 === 0 ? `synthetic.student${i}@gmail.example.test` : null,
  created: now - int(1, 400) * DAY,
}));
out.push(`INSERT OR IGNORE INTO users (id, email, name, role, status, locale, created_at, updated_at) VALUES ('${owner.id}', '${owner.email}', 'Synthetic Owner', 'owner', 'active', 'en', ${now}, ${now});`);
rows("users", ["id", "email", "name", "role", "status", "locale", "phone", "company", "created_at", "updated_at", "last_login_at", "google_email"],
  students.map((s, i) => [s.id, s.email, s.name, "student", i % 50 === 0 ? "suspended" : "active", i % 3 === 0 ? "az" : "en", null, i % 4 === 0 ? "Synthetic Company" : null, s.created, s.created, s.created + DAY, s.google]));

/* ---------------- media ---------------- */
const month = isoDay(now).slice(0, 7);
const videoKey = `course/${month}/synthetic-lesson.mp4`;
const media = [["med_syn_video", "private", videoKey, "synthetic-lesson.mp4", "video/mp4", 0, "video", null, null, "Synthetic lesson video", now, now]];
for (let i = 0; i < 400; i++) media.push([`med_syn_img_${i}`, "public", `img/${month}/synthetic-${i}.jpg`, `synthetic-${i}.jpg`, "image/jpeg", 120_000, "image", 1600, 900, `Synthetic image ${i}`, now - i * 60_000, now - i * 60_000]);
for (let i = 0; i < 300; i++) media.push([`med_syn_file_${i}`, "private", `course/${month}/synthetic-file-${i}.pdf`, `synthetic-file-${i}.pdf`, "application/pdf", 250_000, "pdf", null, null, `Synthetic handout ${i}`, now - i * 60_000, now - i * 60_000]);
rows("media", ["id", "bucket", "storage_key", "filename", "content_type", "size", "kind", "width", "height", "title", "created_at", "updated_at"], media);

/* ---------------- courses ---------------- */
// Synthetic courses copy the content of a real seeded course, so they pass the
// same validation as the catalogue, with a title that says they are synthetic.
const TEMPLATE = "(SELECT content FROM courses WHERE status = 'published' ORDER BY position LIMIT 1)";
const courseRow = (id, slug, pos, title, listed) =>
  `INSERT INTO courses (id, slug, status, position, level, format, audience, featured, enrolling, listed, price_minor, currency, content, created_at, updated_at, published_at)
   VALUES (${q(id)}, ${q(slug)}, 'published', ${pos}, 'Intermediate', 'Self-paced', 'Both', 0, 1, ${listed}, 29000, 'AZN',
   json_set(${TEMPLATE}, '$.title.en', ${q(title.en)}, '$.title.az', ${q(title.az)}), ${now}, ${now}, ${now});`;

const BIG = "crs_syn_big";
out.push(courseRow(BIG, "synthetic-large-course", 50, L("Synthetic large course (600 lessons)", "Sintetik böyük kurs (600 dərs)"), 1));
const modules = [];
const lessons = [];
const bigLessons = [];
const bigModules = [];
for (let m = 0; m < SCALE.bigModules; m++) {
  const mid = `mod_syn_big_${m}`;
  bigModules.push(mid);
  modules.push([mid, BIG, `module-${m + 1}`, m, "published", JSON.stringify({ title: L(`Synthetic module ${m + 1}`, `Sintetik modul ${m + 1}`), summary: L("Synthetic module for performance tests.", "Performans testləri üçün sintetik modul.") }), m === 0 ? 1 : 0, now, now]);
  for (let l = 0; l < SCALE.bigLessons; l++) {
    const n = m * SCALE.bigLessons + l;
    const isQuiz = l === SCALE.bigLessons - 1;
    const isDrive = !isQuiz && m < 2 && l % 5 === 1;
    const isVideo = !isQuiz && !isDrive && l % 2 === 0;
    const lid = `les_syn_big_${n}`;
    bigLessons.push({ id: lid, module: mid, quiz: isQuiz, video: isVideo });
    lessons.push([
      lid, mid, `lesson-${l + 1}`, l, isVideo || isDrive ? "video" : "text", "published", int(4, 18),
      isVideo ? "med_syn_video" : null, isVideo ? "r2" : isDrive ? "gdrive" : "none", isDrive ? `drive_syn_file_${n}` : null, isDrive ? "embed" : "embed",
      JSON.stringify({ title: L(`Synthetic lesson ${n + 1}`, `Sintetik dərs ${n + 1}`), summary: L("A synthetic lesson for load tests.", "Yük testləri üçün sintetik dərs."), body: L(body(n, para), body(n, paraAz)) }),
      isQuiz ? "quiz" : null, isQuiz ? JSON.stringify(quiz) : null, m === 0 && l === 0 ? 1 : 0, now, now,
    ]);
  }
}
const otherCourses = [];
for (let c = 0; c < SCALE.courses; c++) {
  const id = `crs_syn_${c}`;
  otherCourses.push(id);
  out.push(courseRow(id, `synthetic-course-${c + 1}`, 100 + c, L(`Synthetic course ${c + 1}`, `Sintetik kurs ${c + 1}`), 1));
  for (let m = 0; m < 5; m++) {
    const mid = `mod_syn_${c}_${m}`;
    modules.push([mid, id, `module-${m + 1}`, m, "published", JSON.stringify({ title: L(`Module ${m + 1}`, `Modul ${m + 1}`), summary: L("Synthetic.", "Sintetik.") }), 0, now, now]);
    for (let l = 0; l < 6; l++) {
      const n = m * 6 + l;
      lessons.push([`les_syn_${c}_${n}`, mid, `lesson-${l + 1}`, l, "text", "published", 8, null, "none", null, "embed",
        JSON.stringify({ title: L(`Lesson ${n + 1}`, `Dərs ${n + 1}`), summary: L("Synthetic.", "Sintetik."), body: L(body(n, para), body(n, paraAz)) }), null, null, 0, now, now]);
    }
  }
}
rows("course_modules", ["id", "course_id", "slug", "position", "status", "content", "free", "created_at", "updated_at"], modules);
rows("lessons", ["id", "module_id", "slug", "position", "type", "status", "minutes", "video_media_id", "video_provider", "video_ref", "video_delivery", "content", "activity", "activity_data", "preview", "created_at", "updated_at"], lessons);

/* ---------------- enrolments, progress, study ---------------- */
const enrollments = [];
const grants = [];
const events = [];
const progress = [];
const days = [];
const attempts = [];
const notes = [];
const payments = [];
students.forEach((s, i) => {
  const courses = [];
  if (i < SCALE.bigEnrolled) courses.push(BIG);
  for (let k = int(0, 2); k > 0; k--) courses.push(pick(otherCourses));
  [...new Set(courses)].forEach((course, k) => {
    const eid = `enr_syn_${i}_${k}`;
    const full = course !== BIG || i % 3 !== 0 ? 1 : 0;
    const created = s.created + DAY;
    enrollments.push([eid, s.id, course, i % 40 === 0 ? "suspended" : "active", full, pick(["paid", "pending", "complimentary", "not_recorded"]), i % 7 === 0 ? isoDay(now + int(-10, 60) * DAY) : null, owner.id, created, created + int(0, 30) * DAY]);
    events.push([eid, created, owner.id, "granted", "Access granted (synthetic)"]);
    events.push([eid, created + DAY, owner.id, "note", "Synthetic follow-up"]);
    if (!full) for (let m = 0; m < 10; m++) grants.push([eid, bigModules[m], created, owner.id]);
    if (k === 0 && i % 2 === 0) payments.push([`pay_syn_${i}`, s.id, s.name, course, 29000, "AZN", isoDay(created), "bank transfer", `SYN-${i}`, "received", null, owner.id, created]);
    if (course !== BIG) return;
    const reached = Math.floor(Math.pow(rnd(), 1.5) * 300);
    for (let n = 0; n < reached; n++) {
      const l = bigLessons[n];
      const t = created + n * 3_600_000;
      progress.push([s.id, l.id, n < reached - 1 ? t : null, l.video ? int(0, 600) : 0, t, l.video ? int(60, 900) : 0, l.video ? 900 : null, t - 600_000]);
      if (l.quiz) attempts.push([`qa_syn_${i}_${n}`, s.id, l.id, 2, 2, 1, JSON.stringify({ q1: ["a"], q2: 660 }), t]);
    }
    const studied = int(0, 40);
    for (let d = 0; d < studied; d++) days.push([s.id, BIG, isoDay(now - d * 3 * DAY), int(300, 5400), int(0, 4)]);
    if (i % 5 === 0) for (let n = 0; n < Math.min(5, reached); n++) notes.push([s.id, bigLessons[n].id, `Synthetic note ${n} at [01:2${n}]`, created + n * DAY]);
  });
});
rows("enrollments", ["id", "user_id", "course_id", "status", "full_access", "payment_status", "expires_on", "granted_by", "created_at", "updated_at"], enrollments);
rows("enrollment_modules", ["enrollment_id", "module_id", "granted_at", "granted_by"], grants);
rows("enrollment_events", ["enrollment_id", "at", "actor_id", "action", "summary"], events);
rows("lesson_progress", ["user_id", "lesson_id", "completed_at", "position_seconds", "updated_at", "watched_seconds", "duration_seconds", "started_at"], progress);
rows("study_days", ["user_id", "course_id", "day", "seconds", "completed"], days);
rows("quiz_attempts", ["id", "user_id", "lesson_id", "score", "total", "passed", "answers", "created_at"], attempts);
rows("lesson_notes", ["user_id", "lesson_id", "body", "updated_at"], notes);
rows("payments", ["id", "user_id", "payer_label", "course_id", "amount_minor", "currency", "paid_on", "method", "reference", "status", "notes", "recorded_by", "created_at"], payments);

/* ---------------- enquiries and applications ---------------- */
const enquiries = [];
const apps = [];
for (let i = 0; i < 4000; i++) {
  const kind = i % 3 === 0 ? "application" : pick(["enquiry", "training", "contact"]);
  const t = now - i * 3_600_000;
  enquiries.push([`enq_syn_${i}`, `SYN-${100000 + i}`, kind, pick(["new", "contacted", "qualified", "closed", "archived"]), `Synthetic Person ${i}`, `synthetic.person${i}@example.test`, "Synthetic Company", pick(["Dashboards", "Training", "Data audit"]), "A synthetic enquiry for load tests.", i % 2 ? "en" : "az", "/contact", "sent", t, t]);
  if (kind === "application") apps.push([`enq_syn_${i}`, pick(otherCourses), "synthetic-course", pick(["new", "contacted", "accepted", "closed"]), t]);
}
rows("enquiries", ["id", "ref", "kind", "status", "name", "email", "company", "service", "message", "locale", "page", "notify_status", "created_at", "updated_at"], enquiries);
rows("course_applications", ["enquiry_id", "course_id", "course_slug", "stage", "stage_changed_at"], apps);

/* ---------------- history ---------------- */
const audit = [];
for (let i = 0; i < 30_000; i++) audit.push([now - i * 120_000, owner.id, owner.email, pick(["content.published", "student.enrolled", "course.saved", "media.uploaded", "student.exported"]), "course", pick(otherCourses), "Synthetic change for load tests"]);
rows("audit_log", ["at", "actor_id", "actor_email", "action", "entity_type", "entity_id", "summary"], audit);
const oldSessions = [];
for (let i = 0; i < 10_000; i++) oldSessions.push([randomBytes(16).toString("hex"), students[i % students.length].id, now - 60 * DAY, now - 30 * DAY, now - 45 * DAY, i % 2 ? now - 40 * DAY : null, "Synthetic"]);
rows("sessions", ["id_hash", "user_id", "created_at", "expires_at", "last_seen_at", "revoked_at", "user_agent"], oldSessions);
const limits = [];
for (let i = 0; i < 5000; i++) limits.push([`syn:${i}`, now - int(2, 30) * DAY, 1]);
rows("rate_limits", ["key", "window_start", "count"], limits);

/* ---------------- test sessions ---------------- */
const keyed = (token) => createHmac("sha256", `session:${secret}`).update(token).digest("hex");
const tokens = { owner: randomBytes(32).toString("base64url"), students: {} };
const sess = [[keyed(tokens.owner), owner.id, now, now + 7 * DAY, now, null, "perf"]];
// Students with different shapes: full access, module grants, far progress, no big course.
for (const i of [1, 2, 3, 4, 7, 10, 11, 1500]) {
  const t = randomBytes(32).toString("base64url");
  tokens.students[students[i].id] = t;
  sess.push([keyed(t), students[i].id, now, now + 14 * DAY, now, null, "perf"]);
}
rows("sessions", ["id_hash", "user_id", "created_at", "expires_at", "last_seen_at", "revoked_at", "user_agent"], sess);
out.push(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version';`);

const dir = path.join(persist, "perf");
mkdirSync(dir, { recursive: true });
const file = path.join(dir, "scale.sql");
writeFileSync(file, out.join("\n") + "\n");
writeFileSync(path.join(persist, "sessions.json"), JSON.stringify(tokens, null, 2));
console.log(`Synthetic data: ${students.length} students, ${SCALE.courses + 1} courses, ${lessons.length} lessons, ${enrollments.length} enrolments, ${progress.length} progress rows, ${days.length} study days, ${attempts.length} quiz attempts, ${enquiries.length} enquiries, ${audit.length} audit rows.`);

const wrangler = path.join("node_modules", ".bin", "wrangler");
const env = { ...process.env, CI: "1", WRANGLER_HIDE_BANNER: "true" };
execFileSync(wrangler, ["d1", "execute", "DB", "--local", "--persist-to", persist, "--file", file], { stdio: ["ignore", "ignore", "inherit"], env });

// One real video object for the streaming tests (a minute of generated test
// pattern when ffmpeg is installed, else the small e2e fixture).
let video = path.join("e2e", "fixtures", "lesson.mp4");
const long = path.join(dir, "synthetic-lesson.mp4");
try {
  if (!existsSync(long))
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=60", "-c:v", "libx264", "-preset", "veryfast", "-b:v", "2500k", "-movflags", "+faststart", "-pix_fmt", "yuv420p", long]);
  video = long;
} catch {
  console.log("ffmpeg not available: using the small fixture video.");
}
execFileSync(wrangler, ["r2", "object", "put", `anlytics-private/${videoKey}`, "--local", "--persist-to", persist, "--file", video, "--content-type", "video/mp4"], { stdio: ["ignore", "ignore", "inherit"], env });
const size = readFileSync(video).length;
execFileSync(wrangler, ["d1", "execute", "DB", "--local", "--persist-to", persist, "--command", `UPDATE media SET size = ${size} WHERE id = 'med_syn_video'`], { stdio: ["ignore", "ignore", "inherit"], env });
console.log(`Imported. Test sessions written to ${path.join(persist, "sessions.json")} (local test values only).`);
