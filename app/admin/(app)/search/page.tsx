import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { all, likeParam, titleOnly } from "@/lib/server/db";
import { enTitle } from "@/lib/server/courses-admin";
import { KIND_LABELS } from "@/lib/server/enquiries";
import { SECTIONS } from "@/lib/cms/schema";
import { BOOTCAMP_OFFER_KEY, BOOTCAMP_SECTIONS } from "@/lib/cms/bootcamp-schema";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Search" };

type Hit = { href: string; title: string; meta?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireStaffPage();
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const groups: { title: string; hits: Hit[] }[] = [];
  if (q.length >= 2) {
    const like = likeParam(q);
    const r = user.role;
    const [students, enquiries, courses, lessons, team] = await Promise.all([
      can(r, "students.view")
        ? all<{ id: string; name: string; email: string; company: string | null }>(
            `SELECT u.id, u.name, u.email, u.company FROM users u WHERE u.role = 'student' AND (u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\' OR COALESCE(u.company, '') LIKE ? ESCAPE '\\')${r === "instructor" ? ` AND u.id IN (SELECT e.user_id FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = ?)` : ""} LIMIT 8`,
            like, like, like, ...(r === "instructor" ? [user.id] : [])
          )
        : [],
      can(r, "enquiries.view")
        ? all<{ id: string; name: string | null; email: string | null; company: string | null; ref: string; kind: string }>(
            `SELECT id, name, email, company, ref, kind FROM enquiries WHERE name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR COALESCE(company, '') LIKE ? ESCAPE '\\' OR ref LIKE ? ESCAPE '\\' ORDER BY created_at DESC LIMIT 8`,
            like, like, like, like
          )
        : [],
      can(r, "courses.view")
        ? // The titles in both languages and the address, not the raw JSON (where "title" itself would match every course).
          all<{ id: string; content: string; slug: string }>(
            `SELECT id, ${titleOnly("content")} AS content, slug FROM courses
              WHERE (json_extract(content, '$.title.en') LIKE ? ESCAPE '\\' OR json_extract(content, '$.title.az') LIKE ? ESCAPE '\\' OR slug LIKE ? ESCAPE '\\')${r === "instructor" ? ` AND instructor_id = ?` : ""} LIMIT 8`,
            like, like, like, ...(r === "instructor" ? [user.id] : [])
          )
        : [],
      can(r, "courses.view")
        ? all<{ id: string; content: string; course_id: string; course: string }>(
            `SELECT l.id, ${titleOnly("l.content")} AS content, m.course_id, ${titleOnly("c.content")} AS course FROM lessons l JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id
              WHERE (json_extract(l.content, '$.title.en') LIKE ? ESCAPE '\\' OR json_extract(l.content, '$.title.az') LIKE ? ESCAPE '\\')${r === "instructor" ? ` AND c.instructor_id = ?` : ""} LIMIT 8`,
            like, like, ...(r === "instructor" ? [user.id] : [])
          )
        : [],
      can(r, "team.manage") ? all<{ id: string; name: string; email: string }>(`SELECT id, name, email FROM users WHERE role <> 'student' AND (name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\') LIMIT 5`, like, like) : [],
    ]);
    if (can(r, "content.edit")) {
      const s = q.toLowerCase();
      const match = (d: { title: string; description: string }) => d.title.toLowerCase().includes(s) || d.description.toLowerCase().includes(s);
      const hits = [
        ...SECTIONS.filter(match).map((d) => ({ href: `/admin/website/${d.key}`, title: d.title, meta: d.description })),
        ...BOOTCAMP_SECTIONS.filter((d) => match(d) || (s.length >= 4 && ("bootcamp".startsWith(s) || s.includes("bootcamp")))).map((d) => ({
          href: d.key === BOOTCAMP_OFFER_KEY ? "/admin/bootcamp/offer" : `/admin/bootcamp/content/${d.key}`,
          title: `Bootcamp: ${d.title}`,
          meta: d.description,
        })),
      ];
      if (hits.length) groups.push({ title: "Website sections", hits });
    }
    if (students.length) groups.push({ title: "Students", hits: students.map((x) => ({ href: `/admin/students/${x.id}`, title: x.name || x.email, meta: [x.name ? x.email : "", x.company].filter(Boolean).join(" · ") })) });
    if (enquiries.length) groups.push({ title: "Enquiries", hits: enquiries.map((x) => ({ href: `/admin/enquiries/${x.id}`, title: x.name || x.email || x.ref, meta: [KIND_LABELS[x.kind] ?? x.kind, x.company, x.ref].filter(Boolean).join(" · ") })) });
    if (courses.length) groups.push({ title: "Courses", hits: courses.map((x) => ({ href: `/admin/courses/${x.id}`, title: enTitle(x.content), meta: `/courses/${x.slug}` })) });
    if (lessons.length) groups.push({ title: "Lessons", hits: lessons.map((x) => ({ href: `/admin/courses/${x.course_id}/lessons/${x.id}`, title: enTitle(x.content), meta: enTitle(x.course) })) });
    if (team.length) groups.push({ title: "Team", hits: team.map((x) => ({ href: "/admin/team", title: x.name || x.email, meta: x.email })) });
  }
  return (
    <>
      <PageHeader title={q ? `Search: ${q}` : "Search"} />
      <form action="/admin/search" className="mb-6 max-w-xl" role="search">
        <label htmlFor="admin-search-page" className="sr-only">
          Search
        </label>
        <input id="admin-search-page" name="q" defaultValue={q} type="search" placeholder="Students, enquiries, courses, lessons, sections" className="h-11 w-full rounded-md border border-line-strong bg-white px-3.5 text-[15px] outline-none focus:border-ink" autoFocus />
      </form>
      {q.length >= 2 && !groups.length ? <p className="text-[14px] text-fg-muted">Nothing found for &ldquo;{q}&rdquo;.</p> : null}
      {q.length > 0 && q.length < 2 ? <p className="text-[14px] text-fg-muted">Type at least two characters.</p> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title} title={g.title} padded={false}>
            <ul className="divide-y divide-line">
              {g.hits.map((h) => (
                <li key={h.href + h.title}>
                  <Link href={h.href} className="block px-5 py-3 hover:bg-paper/50 sm:px-6">
                    <span className="block text-[14px] font-medium">{h.title}</span>
                    {h.meta ? <span className="block truncate text-[12.5px] text-fg-subtle">{h.meta}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
