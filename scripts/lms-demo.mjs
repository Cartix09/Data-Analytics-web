#!/usr/bin/env node
/**
 * Local preview only: adds a demo course to the LOCAL database and storage
 * (.wrangler/state), so the learning platform can be tried without
 * uploading anything. Never touches the remote database or buckets.
 *
 *   node scripts/lms-demo.mjs            add (or replace) the demo course
 *   node scripts/lms-demo.mjs --remove   remove it again
 *
 * The demo student is demo.student@example.test (sign in through the
 * local email stand-in). Nothing here is presented as real activity: the
 * course, student and study time are labelled as a demo.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";

if (process.argv.some((a) => a === "--remote" || a.startsWith("--env"))) {
  console.error("This script only writes to the local development database.");
  process.exit(1);
}
const wrangler = path.join("node_modules", ".bin", "wrangler");
const run = (args) => execFileSync(wrangler, args, { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, CI: "1" } });
const sqlFile = (sql) => {
  const dir = mkdtempSync(path.join(tmpdir(), "lms-demo-"));
  const f = path.join(dir, "demo.sql");
  writeFileSync(f, sql);
  run(["d1", "execute", "DB", "--local", "--file", f]);
};
const q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const j = (o) => q(JSON.stringify(o));
const L = (en, az) => ({ en, az });

const COURSE = "crs_lms_demo";
// The local data may already hold the demo student under another id: always look it up by email.
const STUDENT = "(SELECT id FROM users WHERE email = 'demo.student@example.test')";
const remove = `
DELETE FROM study_days WHERE course_id = '${COURSE}';
DELETE FROM quiz_attempts WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = '${COURSE}');
DELETE FROM lesson_notes WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = '${COURSE}');
DELETE FROM lesson_progress WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = '${COURSE}');
DELETE FROM lesson_captions WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = '${COURSE}');
DELETE FROM lesson_resources WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = '${COURSE}');
DELETE FROM lessons WHERE module_id IN (SELECT id FROM course_modules WHERE course_id = '${COURSE}');
DELETE FROM enrollment_modules WHERE enrollment_id IN (SELECT id FROM enrollments WHERE course_id = '${COURSE}');
DELETE FROM enrollment_events WHERE enrollment_id IN (SELECT id FROM enrollments WHERE course_id = '${COURSE}');
DELETE FROM payments WHERE course_id = '${COURSE}';
DELETE FROM enrollments WHERE course_id = '${COURSE}';
DELETE FROM course_modules WHERE course_id = '${COURSE}';
DELETE FROM courses WHERE id = '${COURSE}';
DELETE FROM media WHERE id LIKE 'med_lms_demo_%';
`;
if (process.argv.includes("--remove")) {
  sqlFile(remove);
  console.log("Demo course removed from the local database.");
  process.exit(0);
}

const fixtures = path.join("e2e", "fixtures");
for (const f of ["lesson.mp4", "lesson.en.vtt", "lesson.az.srt"]) if (!existsSync(path.join(fixtures, f))) throw new Error(`Missing ${f} in e2e/fixtures.`);

/* Files: stored in the local private bucket, like an upload would. */
const month = new Date().toISOString().slice(0, 7);
const media = [];
const store = (id, file, filename, type, kind, bucket = "private") => {
  const key = `${bucket === "public" ? "img" : "course"}/${month}/${randomBytes(9).toString("base64url")}.${filename.split(".").pop()}`;
  run(["r2", "object", "put", `${bucket === "public" ? "anlytics-media" : "anlytics-private"}/${key}`, "--local", "--file", file, "--content-type", type]);
  media.push({ id, bucket, key, filename, type, kind, size: statSync(file).size });
  return id;
};
const tmp = mkdtempSync(path.join(tmpdir(), "lms-demo-files-"));
const csv = path.join(tmp, "sales.csv");
writeFileSync(csv, "date,region,product,units,revenue\n2026-01-03,Baku,Notebook,12,540\n2026-01-03,Ganja,Notebook,4,180\n2026-01-04,Baku,Pen,40,120\n2026-01-05,Sumqayit,Folder,9,81\n");
const pdf = path.join(tmp, "checklist.pdf");
writeFileSync(pdf, "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
const solution = path.join(tmp, "solution.csv");
writeFileSync(solution, "region,revenue\nBaku,660\nGanja,180\nSumqayit,81\n");

const video = store("med_lms_demo_video", path.join(fixtures, "lesson.mp4"), "welcome.mp4", "video/mp4", "video");
const vtt = store("med_lms_demo_vtt", path.join(fixtures, "lesson.en.vtt"), "welcome.en.vtt", "text/vtt", "document");
const srt = store("med_lms_demo_srt", path.join(fixtures, "lesson.az.srt"), "welcome.az.srt", "text/plain", "document");
const data = store("med_lms_demo_csv", csv, "sales.csv", "text/csv", "data");
const guide = store("med_lms_demo_pdf", pdf, "cleaning-checklist.pdf", "application/pdf", "pdf");
const sol = store("med_lms_demo_solution", solution, "solution.csv", "text/csv", "data");

// A course image: a dark gradient with a small bar chart, drawn with ffmpeg when it is installed.
let image = null;
try {
  const png = path.join(tmp, "cover.png");
  const bars = [0.35, 0.55, 0.45, 0.75, 0.9].map((h, i) => `drawbox=x=${760 + i * 90}:y=${600 - Math.round(h * 380)}:w=58:h=${Math.round(h * 380)}:color=white@0.${i === 4 ? 85 : 35}:t=fill`).join(",");
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "gradients=s=1280x720:c0=0x0b0c0e:c1=0x0b6f80:x0=0:y0=0:x1=1280:y1=720:nb_colors=2", "-vf", bars, "-frames:v", "1", png]);
  image = store("med_lms_demo_cover", png, "analytics-foundations.png", "image/png", "image", "public");
} catch {
  console.log("ffmpeg not available: the demo course uses the placeholder image.");
}

/* Course, modules and lessons. */
const now = Date.now();
const day = 86_400_000;
const future = new Date(now + 30 * day).toISOString().slice(0, 10);
const modules = [
  { id: "mod_lms_demo_1", slug: "getting-started", free: 1, title: L("Getting started", "Başlanğıc"), summary: L("How the course works, and your first look at a dataset.", "Kurs necə işləyir və ilk məlumat dəstinə baxış.") },
  { id: "mod_lms_demo_2", slug: "cleaning-data", title: L("Cleaning data in Excel", "Excel-də məlumatların təmizlənməsi"), summary: L("Find and fix the problems that break reports.", "Hesabatları pozan problemləri tapın və düzəldin.") },
  { id: "mod_lms_demo_3", slug: "first-dashboard", title: L("Your first dashboard", "İlk dashboardunuz"), summary: L("From a clean table to a one-page report.", "Təmiz cədvəldən bir səhifəlik hesabata.") },
  { id: "mod_lms_demo_4", slug: "advanced-dax", price: 9000, title: L("Advanced measures", "Qabaqcıl ölçülər"), summary: L("Time intelligence and the measures managers ask for.", "Zaman analitikası və rəhbərlərin istədiyi ölçülər.") },
  { id: "mod_lms_demo_5", slug: "capstone", release: future, title: L("Capstone project", "Yekun layihə"), summary: L("Build and present a complete report.", "Tam hesabat hazırlayın və təqdim edin.") },
];
const quiz = {
  passPercent: 70,
  reveal: "always",
  questions: [
    { id: "q1", kind: "single", prompt: L("Which chart suits a trend over twelve months?", "On iki ay ərzində trend üçün hansı qrafik uyğundur?"), options: [
      { id: "a", text: L("A line chart", "Xətti qrafik"), correct: true },
      { id: "b", text: L("A pie chart", "Dairəvi qrafik"), correct: false },
      { id: "c", text: L("A table of numbers", "Rəqəm cədvəli"), correct: false },
    ], explanation: L("Lines show change over time; pies compare parts of one whole.", "Xətlər zamanla dəyişikliyi göstərir; dairələr bir bütövün hissələrini müqayisə edir.") },
    { id: "q2", kind: "multiple", prompt: L("Which of these are data quality problems?", "Bunlardan hansılar məlumat keyfiyyəti problemləridir?"), options: [
      { id: "a", text: L("Duplicated rows", "Təkrarlanan sətirlər"), correct: true },
      { id: "b", text: L("Dates stored as text", "Mətn kimi saxlanılan tarixlər"), correct: true },
      { id: "c", text: L("A clear column name", "Aydın sütun adı"), correct: false },
    ], explanation: L("Both duplicates and text dates change totals and break sorting.", "Həm təkrarlar, həm də mətn tarixlər cəmləri dəyişir və sıralamanı pozur.") },
    { id: "q3", kind: "number", prompt: L("In sales.csv, what is the total revenue for Baku?", "sales.csv faylında Bakı üzrə ümumi gəlir nə qədərdir?"), options: [], answer: 660, tolerance: 0, explanation: L("540 + 120 = 660.", "540 + 120 = 660.") },
  ],
};
const lessons = [
  { id: "les_lms_demo_1", module: 0, slug: "welcome", type: "video", minutes: 1, provider: "r2", media: video, captions: true, title: L("Welcome and how to use the player", "Xoş gəlmisiniz: pleyerdən necə istifadə etməli"), summary: L("A short clip to try the player: speed, captions, notes and resume.", "Pleyeri sınamaq üçün qısa video: sürət, altyazılar, qeydlər və davam etmə."), body: L("## What you will do\n\n- Watch each lesson here, on any device.\n- Write notes beside the video.\n- Check yourself with short quizzes.", "## Nə edəcəksiniz\n\n- Hər dərsi burada, istənilən cihazda izləyin.\n- Videonun yanında qeydlər yazın.\n- Qısa testlərlə özünüzü yoxlayın.") },
  { id: "les_lms_demo_2", module: 0, slug: "reading-a-dataset", type: "text", minutes: 6, title: L("Reading a dataset", "Məlumat dəstini oxumaq"), summary: L("Rows, columns and what each one means.", "Sətirlər, sütunlar və onların mənası."), body: L("## Rows and columns\n\nEach **row** is one event, such as a sale. Each **column** describes it: the date, the region, the product.\n\n### Before you analyse\n\n1. Check the date range.\n2. Count the rows.\n3. Look for empty cells.", "## Sətirlər və sütunlar\n\nHər **sətir** bir hadisədir, məsələn, satış. Hər **sütun** onu təsvir edir: tarix, region, məhsul.\n\n### Təhlildən əvvəl\n\n1. Tarix aralığını yoxlayın.\n2. Sətirləri sayın.\n3. Boş xanaları axtarın.") },
  { id: "les_lms_demo_3", module: 0, slug: "check-yourself", type: "text", activity: "quiz", data: quiz, minutes: 4, title: L("Check yourself", "Özünüzü yoxlayın"), summary: L("Three questions on the first lessons.", "İlk dərslər üzrə üç sual.") },
  { id: "les_lms_demo_4", module: 1, slug: "finding-problems", type: "video", minutes: 12, provider: "r2", media: video, title: L("Finding the problems", "Problemləri tapmaq"), summary: L("Duplicates, text dates and stray spaces.", "Təkrarlar, mətn tarixlər və artıq boşluqlar."), resources: [{ media: data, en: "Sales dataset", az: "Satış məlumatları" }, { media: guide, en: "Cleaning checklist", az: "Təmizləmə yoxlama siyahısı" }] },
  { id: "les_lms_demo_5", module: 1, slug: "clean-the-sales-table", type: "text", activity: "exercise", data: { solution: L("Group by region and sum revenue:\n\n- Baku: 660\n- Ganja: 180\n- Sumqayit: 81", "Regiona görə qruplaşdırın və gəliri cəmləyin:\n\n- Bakı: 660\n- Gəncə: 180\n- Sumqayıt: 81") }, minutes: 20, title: L("Exercise: clean the sales table", "Tapşırıq: satış cədvəlini təmizləyin"), summary: L("Use the dataset from the previous lesson.", "Əvvəlki dərsin məlumatlarından istifadə edin."), body: L("1. Open **sales.csv**.\n2. Remove duplicates.\n3. Total the revenue for each region.", "1. **sales.csv** faylını açın.\n2. Təkrarları silin.\n3. Hər region üzrə gəliri cəmləyin."), resources: [{ media: data, en: "Sales dataset", az: "Satış məlumatları" }, { media: sol, en: "Solution table", az: "Həll cədvəli", solution: 1 }] },
  { id: "les_lms_demo_6", module: 2, slug: "one-page-report", type: "video", minutes: 15, provider: "r2", media: video, title: L("A one-page report", "Bir səhifəlik hesabat"), summary: L("Choose the three numbers that matter.", "Vacib olan üç rəqəmi seçin.") },
  { id: "les_lms_demo_7", module: 3, slug: "time-intelligence", type: "video", minutes: 18, provider: "r2", media: video, preview: 1, title: L("Time intelligence, a preview", "Zaman analitikası: ön baxış"), summary: L("A free preview of this module.", "Bu modulun pulsuz ön baxışı.") },
  { id: "les_lms_demo_8", module: 3, slug: "year-over-year", type: "video", minutes: 14, provider: "r2", media: video, title: L("Year over year growth", "İllik artım") },
  { id: "les_lms_demo_9", module: 4, slug: "brief", type: "text", minutes: 10, title: L("The project brief", "Layihənin təsviri"), body: L("The brief opens with the module.", "Təsvir modulla birlikdə açılır.") },
];

let sql = remove;
for (const m of media)
  sql += `INSERT INTO media (id, bucket, storage_key, filename, content_type, size, kind, status, created_at, updated_at) VALUES (${q(m.id)}, ${q(m.bucket)}, ${q(m.key)}, ${q(m.filename)}, ${q(m.type)}, ${m.size}, ${q(m.kind)}, 'ready', ${now}, ${now});\n`;
sql += `INSERT INTO courses (id, slug, status, position, level, format, audience, featured, enrolling, listed, image_id, price_minor, currency, content, created_at, updated_at, published_at)
  VALUES ('${COURSE}', 'analytics-foundations-demo', 'published', 99, 'Beginner', 'Self-paced', 'Both', 0, 0, 0, ${q(image)}, 39000, 'AZN', ${j({
    title: L("Analytics foundations (demo course)", "Analitika əsasları (demo kurs)"),
    outcome: L("A demo course for trying the learning platform: video lessons, notes, a quiz and an exercise.", "Tədris platformasını sınamaq üçün demo kurs: video dərslər, qeydlər, test və tapşırıq."),
  })}, ${now}, ${now}, ${now});\n`;
modules.forEach((m, i) => {
  sql += `INSERT INTO course_modules (id, course_id, slug, position, status, content, release_on, free, price_minor, created_at, updated_at) VALUES (${q(m.id)}, '${COURSE}', ${q(m.slug)}, ${i}, 'published', ${j({ title: m.title, summary: m.summary })}, ${q(m.release ?? null)}, ${m.free ?? 0}, ${q(m.price ?? null)}, ${now}, ${now});\n`;
});
lessons.forEach((l, i) => {
  sql += `INSERT INTO lessons (id, module_id, slug, position, type, status, minutes, video_media_id, video_provider, content, activity, activity_data, preview, created_at, updated_at)
    VALUES (${q(l.id)}, ${q(modules[l.module].id)}, ${q(l.slug)}, ${i}, ${q(l.type)}, 'published', ${q(l.minutes ?? null)}, ${q(l.media ?? null)}, ${q(l.provider ?? "none")}, ${j({ title: l.title, summary: l.summary, body: l.body })}, ${q(l.activity ?? null)}, ${l.data ? j(l.data) : "NULL"}, ${l.preview ?? 0}, ${now}, ${now});\n`;
  (l.resources ?? []).forEach((r, k) => {
    sql += `INSERT INTO lesson_resources (id, lesson_id, position, kind, media_id, title_en, title_az, solution, created_at) VALUES (${q(`res_${l.id}_${k}`)}, ${q(l.id)}, ${k}, 'file', ${q(r.media)}, ${q(r.en)}, ${q(r.az)}, ${r.solution ?? 0}, ${now});\n`;
  });
  if (l.captions) {
    sql += `INSERT INTO lesson_captions (id, lesson_id, lang, media_id, created_at) VALUES ('cap_lms_demo_en', ${q(l.id)}, 'en', ${q(vtt)}, ${now});\n`;
    sql += `INSERT INTO lesson_captions (id, lesson_id, lang, media_id, created_at) VALUES ('cap_lms_demo_az', ${q(l.id)}, 'az', ${q(srt)}, ${now});\n`;
  }
});

/* The demo student: enrolled in modules 2, 3 and 5 (module 1 is free, module 4 is not included). */
sql += `INSERT INTO users (id, email, name, role, status, locale, created_at, updated_at) VALUES ('usr_lms_demo', 'demo.student@example.test', 'Demo Student', 'student', 'active', 'en', ${now}, ${now})
  ON CONFLICT (email) DO NOTHING;\n`;
sql += `INSERT INTO enrollments (id, user_id, course_id, status, full_access, payment_status, expires_on, created_at, updated_at) VALUES ('enr_lms_demo', ${STUDENT}, '${COURSE}', 'active', 0, 'paid', NULL, ${now - 9 * day}, ${now});\n`;
for (const m of [1, 2, 4]) sql += `INSERT INTO enrollment_modules (enrollment_id, module_id, granted_at) VALUES ('enr_lms_demo', ${q(modules[m].id)}, ${now});\n`;
// A little demo activity so the dashboard is not empty: the first lesson watched.
sql += `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at, watched_seconds, duration_seconds, started_at) VALUES (${STUDENT}, 'les_lms_demo_1', ${now - 2 * day}, 24, ${now - 2 * day}, 24, 24, ${now - 2 * day});\n`;
sql += `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at, watched_seconds, duration_seconds, started_at) VALUES (${STUDENT}, 'les_lms_demo_4', NULL, 11, ${now - day}, 11, 24, ${now - day});\n`;
for (const [d, s, c] of [[6, 900, 1], [4, 1500, 0], [2, 600, 1], [1, 1200, 0]])
  sql += `INSERT INTO study_days (user_id, course_id, day, seconds, completed) VALUES (${STUDENT}, '${COURSE}', '${new Date(now - d * day).toISOString().slice(0, 10)}', ${s}, ${c});\n`;

sqlFile(sql);
console.log("Demo course added to the local database: /learn/analytics-foundations-demo");
console.log("Demo student: demo.student@example.test (modules 2, 3 and 5; module 1 is free; module 4 is not included; module 5 opens on " + future + ").");
