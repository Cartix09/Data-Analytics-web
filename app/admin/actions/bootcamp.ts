"use server";

import { requireCourse, requirePermission, sendInvitation } from "@/lib/server/auth";
import { batch, first, stmt } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, bool, guarded, optional, str, type ActionResult } from "@/lib/server/actions";
import { resyncDrive } from "@/lib/server/drive";
import { enrolStatements, PAYMENT_STATUSES, readPayment, type PaymentStatus } from "@/lib/server/enrol";
import { slugify } from "@/lib/cms/seed";
import { BOOTCAMP_OFFER_KEY, BOOTCAMP_STATUS_KEY } from "@/lib/cms/bootcamp-schema";
import { builtInModuleContents, CAMPAIGN_STATUSES } from "@/lib/bootcamp/cms";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";
import { az } from "@/content/bootcamp/az";
import { en } from "@/content/bootcamp/en";
import type { CampaignStatus } from "@/content/bootcamp/types";

/**
 * The bootcamp campaign: its status, its course, and enrolling paying
 * students. Texts and the offer are sections, saved and published through
 * app/admin/actions/content.ts like every other part of the website.
 */

const bump = () => stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`);

const STATUS_TEXT: Record<CampaignStatus, { label: string; message: string }> = {
  draft: { label: "Hidden (draft)", message: "The campaign is hidden. /bootcamp answers \"not found\" to visitors; you can still preview it." },
  live: { label: "Live", message: "The campaign is live: anyone can open /bootcamp." },
  closed: { label: "Registration closed", message: "Registration is closed. The page stays up, says so, and still offers WhatsApp and Instagram." },
};

/**
 * Hides, opens or closes the campaign. Takes effect on the next page view.
 * Going live needs a published offer, so the prices visitors see are ones
 * somebody confirmed here, never the built-in proposal by accident.
 */
export async function setCampaignStatus(status: CampaignStatus): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("content.publish");
    if (!CAMPAIGN_STATUSES.includes(status)) throw new ActionError("Choose a valid status.");
    if (status === "live") {
      const offer = await first<{ published: string | null }>(`SELECT published FROM content_entries WHERE key = ?`, BOOTCAMP_OFFER_KEY);
      if (!offer?.published) throw new ActionError("Publish the offer first (Bootcamp 2027, Offer and prices), so the page shows prices you confirmed.");
    }
    const now = Date.now();
    const body = JSON.stringify({ status });
    await batch([
      stmt(
        `INSERT INTO content_entries (key, draft, published, draft_updated_at, draft_updated_by, published_at, published_by, version) VALUES (?1, ?2, ?2, ?3, ?4, ?3, ?4, 1)
         ON CONFLICT (key) DO UPDATE SET draft = ?2, published = ?2, draft_updated_at = ?3, draft_updated_by = ?4, published_at = ?3, published_by = ?4, version = version + 1`,
        BOOTCAMP_STATUS_KEY, body, now, user.id
      ),
      stmt(`INSERT INTO content_revisions (key, data, published_at, published_by) VALUES (?, ?, ?, ?)`, BOOTCAMP_STATUS_KEY, body, now, user.id),
      bump(),
      auditStmt(user, { action: "bootcamp.status", entityType: "content", entityId: BOOTCAMP_STATUS_KEY, summary: `Bootcamp campaign: ${STATUS_TEXT[status].label}` }),
    ]);
    return { ok: true, message: STATUS_TEXT[status].message };
  });
}

/**
 * Creates the bootcamp course with the seven modules of the campaign page,
 * once. The course is published but unlisted: no public course page, no
 * card on /courses (the bootcamp is sold on /bootcamp), and students it is
 * given to can open it in the learning portal. The modules start as drafts
 * for students (no lessons yet) and are shown on the campaign page.
 */
export async function setupBootcampCourse(): Promise<ActionResult<{ courseId: string }>> {
  return guarded<{ courseId: string }>(async () => {
    const user = await requirePermission("courses.create");
    await requirePermission("courses.publish");
    const slug = BOOTCAMP_SETTINGS.courseSlug;
    const existing = await first<{ id: string; status: string }>(`SELECT id, status FROM courses WHERE slug = ?`, slug);
    if (existing) {
      if (existing.status === "archived") throw new ActionError("The bootcamp course is archived. Restore it under Courses first.");
      return { ok: true, message: "The bootcamp course already exists.", data: { courseId: existing.id } };
    }
    const now = Date.now();
    const id = newId();
    const pos = ((await first<{ n: number | null }>(`SELECT MAX(position) AS n FROM courses`))?.n ?? 0) + 10;
    const content = {
      title: { en: en.meta.courseName, az: az.meta.courseName },
      outcome: { en: en.meta.description, az: az.meta.description },
    };
    const modules = builtInModuleContents();
    const used = new Set<string>();
    await batch([
      stmt(
        `INSERT INTO courses (id, slug, status, position, level, format, audience, category, featured, enrolling, instructor_id, image_id, content, created_at, updated_at, published_at, listed)
         VALUES (?, ?, 'published', ?, 'Beginner', 'Self-paced', 'B2C', 'Data analytics', 0, 1, NULL, NULL, ?, ?, ?, ?, 0)`,
        id, slug, pos, JSON.stringify(content), now, now, now
      ),
      ...modules.map((m, i) => {
        let s = slugify(`module-${i}-${(m.title as { en: string }).en}`) || `module-${i}`;
        while (used.has(s)) s = `${s}-${i}`;
        used.add(s);
        return stmt(`INSERT INTO course_modules (id, course_id, slug, position, status, content, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?)`, newId(), id, s, (i + 1) * 10, JSON.stringify(m), now, now);
      }),
      bump(),
      auditStmt(user, { action: "course.created", entityType: "course", entityId: id, summary: `Set up the bootcamp course "${en.meta.courseName}" with ${modules.length} modules` }),
    ]);
    return { ok: true, message: `Bootcamp course set up with ${modules.length} modules. Add lessons and publish each module when it is ready for students.`, data: { courseId: id } };
  });
}

/** Turns the course's place on the public courses page on or off. */
export async function setCourseListed(courseId: string, listed: boolean): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("courses.publish");
    const c = await first<{ id: string }>(`SELECT id FROM courses WHERE id = ?`, courseId);
    if (!c) throw new ActionError("This course no longer exists.");
    await requireCourse(user, courseId);
    await batch([
      stmt(`UPDATE courses SET listed = ? WHERE id = ?`, listed ? 1 : 0, courseId),
      bump(),
      auditStmt(user, { action: listed ? "course.listed" : "course.unlisted", entityType: "course", entityId: courseId, summary: listed ? "Showed the course on the courses page" : "Took the course off the courses page" }),
    ]);
    return { ok: true, message: listed ? "The course is shown on the courses page." : "The course is no longer on the courses page. Enrolled students still open it in the portal." };
  });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Enrolled = { userId: string; devUrl?: string };

/**
 * Enrols a paying student in the bootcamp by hand: account, access to the
 * whole bootcamp or chosen modules, and (optionally) the payment received.
 * Nothing here happens automatically; this is the only way a bootcamp
 * application becomes paid access, apart from converting it on its page.
 */
export async function enrolBootcampStudent(fd: FormData): Promise<ActionResult<Enrolled>> {
  return guarded<Enrolled>(async () => {
    const user = await requirePermission("students.manage");
    await requirePermission("access.manage");
    const payment = readPayment(fd);
    if (payment) await requirePermission("payments.manage");
    const course = await first<{ id: string }>(`SELECT id FROM courses WHERE slug = ? AND status <> 'archived'`, BOOTCAMP_SETTINGS.courseSlug);
    if (!course) throw new ActionError("Set up the bootcamp course first (Bootcamp, Modules).");

    const name = str(fd, "name");
    const email = str(fd, "email").toLowerCase();
    const phone = optional(fd, "phone");
    const fields: Record<string, string> = {};
    if (name.length < 2) fields.name = "Enter their name.";
    if (!EMAIL.test(email)) fields.email = "Enter a valid email address.";
    if (phone && !(/^\+?[\d\s().-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 6)) fields.phone = "Digits only, for example +994 50 123 45 67.";
    if (Object.keys(fields).length) throw new ActionError("Check the highlighted fields.", fields);

    const full = str(fd, "access") !== "modules";
    const status = PAYMENT_STATUSES.find((s) => s === str(fd, "payment_status")) ?? ("not_recorded" as PaymentStatus);
    const r = await enrolStatements(user, {
      email,
      name,
      phone,
      locale: str(fd, "locale") === "en" ? "en" : "az",
      courseId: course.id,
      full,
      moduleIds: full ? [] : fd.getAll("module").map(String),
      paymentStatus: status,
      payment,
      origin: "Enrolled from the Bootcamp page",
    });
    await batch(r.statements);
    await resyncDrive();

    if (bool(fd, "invite")) {
      const inv = await sendInvitation(r.userId);
      if (!inv.ok) return { ok: true, message: "Enrolled, but the invitation email could not be sent. Use Send sign-in invitation on their student page.", data: { userId: r.userId } };
      return { ok: true, message: inv.devUrl ? "Enrolled. Email is not set up locally: copy the link below." : "Enrolled and invitation sent.", data: { userId: r.userId, devUrl: inv.devUrl } };
    }
    return { ok: true, message: `${r.notes.join(". ")}.`, data: { userId: r.userId } };
  });
}
