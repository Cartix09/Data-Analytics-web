import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { CircleAlert, CircleCheck, CircleDashed, ExternalLink, Eye } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { deliveryConfigured } from "@/lib/forms";
import { bootcampApplicationCounts, bootcampCourse, bootcampModules, bootcampSections, liveOffer, recentNumbers } from "@/lib/server/bootcamp-admin";
import { profileFrom, statusFrom } from "@/lib/bootcamp/cms";
import { BOOTCAMP_OFFER_KEY } from "@/lib/cms/bootcamp-schema";
import { setCampaignStatus } from "@/app/admin/actions/bootcamp";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { ActionButton } from "@/components/admin/client";
import { Badge, Card, LinkButton, PageHeader, Stat, fmtDate } from "@/components/admin/ui";
import type { CampaignStatus } from "@/content/bootcamp/types";

export const metadata: Metadata = { title: "Bootcamp 2027" };

const STATUS: Record<CampaignStatus, { label: string; tone: "neutral" | "success" | "warning"; text: string }> = {
  draft: { label: "Hidden", tone: "neutral", text: "Visitors get \"page not found\" at /bootcamp. You can preview it while signed in." },
  live: { label: "Live", tone: "success", text: "Anyone with the link can open /bootcamp and register." },
  closed: { label: "Registration closed", tone: "warning", text: "The page is up and says registration is closed. WhatsApp and Instagram still work." },
};

const fmtDay = (d?: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "");

export default async function BootcampOverview() {
  const user = await requireStaffPage("content.edit");
  const [{ sections, published, statusChangedAt }, course, numbers] = await Promise.all([bootcampSections(), bootcampCourse(), recentNumbers()]);
  const [live, modules, apps] = await Promise.all([
    liveOffer(published, course?.id ?? null),
    course ? bootcampModules(course.id) : Promise.resolve([]),
    can(user.role, "enquiries.view") ? bootcampApplicationCounts() : Promise.resolve(null),
  ]);
  const status = statusFrom(published);
  const s = live.settings;
  const o = live.offer;
  const offerPublished = !!published[BOOTCAMP_OFFER_KEY];
  const unpublished = sections.filter((x) => x.state === "changes");
  const withErrors = sections.filter((x) => x.errors > 0);
  const onPage = modules.filter((m) => m.onPage);
  const photo = profileFrom(published).photoId;
  const formOn = deliveryConfigured();
  const canPublish = can(user.role, "content.publish");

  const checks: { ok: boolean | null; text: React.ReactNode; href?: string }[] = [
    { ok: offerPublished, text: offerPublished ? "Offer published: prices, dates and the bonus are confirmed." : "Publish the offer: the page still shows the proposed prices. Going live needs a published offer.", href: "/admin/bootcamp/offer" },
    {
      ok: !!course && onPage.length > 0,
      text: course ? `${onPage.length} ${onPage.length === 1 ? "module" : "modules"} on the page, from the bootcamp course.` : "Set up the bootcamp course, so modules can be edited and access given.",
      href: "/admin/bootcamp/modules",
    },
    {
      ok: withErrors.length ? false : unpublished.length ? null : true,
      text: withErrors.length
        ? `${withErrors.length} text ${withErrors.length === 1 ? "section needs" : "sections need"} fixing before it can be published.`
        : unpublished.length
          ? `${unpublished.length} text ${unpublished.length === 1 ? "section has" : "sections have"} unpublished changes.`
          : "Page text: everything saved is published.",
      href: "/admin/bootcamp/content",
    },
    { ok: photo ? true : null, text: photo ? "Instructor photo added." : "Optional: add Alish's photo (Page text, Instructor).", href: "/admin/bootcamp/content/bootcampInstructor" },
    { ok: live.testimonials ? true : null, text: live.testimonials ? `${live.testimonials} approved ${live.testimonials === 1 ? "testimonial" : "testimonials"} shown.` : "Optional: real student testimonials (the section stays hidden without them).", href: "/admin/bootcamp/content/bootcampTestimonials" },
    {
      ok: formOn ? true : null,
      text: formOn ? "The application form is on: applications arrive under Applications." : "The application form is hidden until email sign-in or a team inbox is set up. Visitors use WhatsApp and Instagram.",
      href: can(user.role, "data.export") ? "/admin/settings" : undefined,
    },
  ];

  const earlyFull = !!s.early.seats && s.availability.taken >= s.early.seats;
  const prices = o.early
    ? `${o.price} ${o.currency} early registration (regular ${o.regularPrice} ${o.currency})`
    : `${o.price} ${o.currency}${s.early.enabled && earlyFull ? " (early places taken)" : ""}`;
  const phase = o.phase === "upcoming" ? `Opens on ${fmtDay(s.startsOn)}` : o.phase === "closed" ? "Closed by its dates" : s.endsOn ? `Open until ${fmtDay(s.endsOn)}` : "Open, no end date";

  return (
    <>
      <PageHeader
        title="Bootcamp 2027"
        description="The New Year Data Analytics Bootcamp campaign at anlytics.pl/bootcamp. Everything visitors see on it is managed here, in Azerbaijani and English."
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/admin/preview?path=/bootcamp" size="sm" external>
              <Eye className="h-3.5 w-3.5" aria-hidden /> Preview with drafts
            </LinkButton>
            {status !== "draft" ? (
              <LinkButton href="/bootcamp" size="sm" external>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open the live page
              </LinkButton>
            ) : null}
          </div>
        }
      />
      <BootcampNav active="/admin/bootcamp" />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card
            title="Campaign status"
            description={statusChangedAt ? `Last changed ${fmtDate(statusChangedAt, true)}.` : "Never changed: the campaign starts hidden."}
          >
            <div className="flex flex-wrap items-center gap-3" data-testid="bc-admin-status">
              <Badge tone={STATUS[status].tone} className="text-[14px]">
                {STATUS[status].label}
              </Badge>
              <p className="text-[14px] text-fg-muted">{STATUS[status].text}</p>
            </div>
            {status === "live" && o.phase !== "open" ? <p className="mt-3 text-[13.5px] text-[#7a5410]">Live, and the dates say: {phase.toLowerCase()}.</p> : null}
            {canPublish ? (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                {status !== "live" ? (
                  <ActionButton
                    action={setCampaignStatus.bind(null, "live")}
                    variant="primary"
                    size="md"
                    confirm={{
                      title: "Make the campaign live?",
                      body: (
                        <>
                          Anyone with the link can open /bootcamp and see {prices}. {offerPublished ? "" : "The offer is not published yet, so this will be refused until it is."}
                        </>
                      ),
                      confirmLabel: "Go live",
                    }}
                  >
                    {status === "closed" ? "Reopen registration" : "Go live"}
                  </ActionButton>
                ) : null}
                {status === "live" ? (
                  <ActionButton
                    action={setCampaignStatus.bind(null, "closed")}
                    confirm={{ title: "Close registration?", body: "The page stays up and says registration is closed. Visitors can still message on WhatsApp and Instagram.", confirmLabel: "Close registration" }}
                  >
                    Close registration
                  </ActionButton>
                ) : null}
                {status !== "draft" ? (
                  <ActionButton
                    action={setCampaignStatus.bind(null, "draft")}
                    variant="ghost"
                    confirm={{ title: "Hide the campaign?", body: "Visitors get \"page not found\" at /bootcamp. Everything you set up is kept and you can still preview it.", confirmLabel: "Hide it", danger: true }}
                  >
                    Hide the page
                  </ActionButton>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-[13px] text-fg-subtle">Only people who can publish website content can change the status.</p>
            )}
          </Card>

          <Card title="What visitors see now" description="From the published offer and real enrolments." actions={<LinkButton href="/admin/bootcamp/offer" size="sm">Edit the offer</LinkButton>}>
            <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-[12rem_1fr]" data-testid="bc-admin-offer">
              <dt className="text-fg-muted">Price</dt>
              <dd>{prices}</dd>
              <dt className="text-fg-muted">Early price</dt>
              <dd>
                {!s.early.enabled
                  ? "Off"
                  : o.early
                    ? [s.early.endsOn ? `until ${fmtDay(s.early.endsOn)}` : "", s.early.seats ? `for the first ${s.early.seats} paid places` : ""].filter(Boolean).join(", ") || "On, with no end"
                    : "Ended"}
              </dd>
              <dt className="text-fg-muted">Bonus</dt>
              <dd>{o.bonus ? "Offered (with the early price)" : "Not shown"}</dd>
              <dt className="text-fg-muted">Places</dt>
              <dd>
                {s.early.seats ? `${s.availability.taken} of ${s.early.seats} early places taken (${s.availability.source === "manual" ? "entered by hand" : "paid whole-bootcamp enrolments"}).` : "No early places set."}{" "}
                {o.seatsLeft !== undefined ? `The page shows ${o.seatsLeft} left.` : "No count is shown on the page."}
              </dd>
              <dt className="text-fg-muted">Registration</dt>
              <dd>{phase}</dd>
              <dt className="text-fg-muted">WhatsApp</dt>
              <dd>+{s.contacts.whatsappDigits}</dd>
              <dt className="text-fg-muted">Instagram</dt>
              <dd>{s.contacts.instagramHandle}</dd>
            </dl>
          </Card>

          <Card title="Last 7 days" actions={<LinkButton href="/admin/bootcamp/analytics" size="sm">Analytics</LinkButton>} padded={false}>
            <div className="grid gap-px bg-line sm:grid-cols-4">
              {[
                ["Visits", numbers.view ?? 0],
                ["Join and free-module buttons", numbers.cta_click ?? 0],
                ["WhatsApp and Instagram", (numbers.whatsapp_click ?? 0) + (numbers.instagram_click ?? 0)],
                ["Free module requests", numbers.free_request ?? 0],
              ].map(([label, n]) => (
                <div key={label} className="bg-white p-5">
                  <p className="text-[13px] text-fg-muted">{label}</p>
                  <p className="tabular mt-1 text-[1.6rem] font-semibold leading-none">{n}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Before and while it runs">
            <ul className="space-y-3 text-[14px]" data-testid="bc-admin-checklist">
              {checks.map((c, i) => {
                const Icon = c.ok === true ? CircleCheck : c.ok === false ? CircleAlert : CircleDashed;
                const body = <span className="leading-snug">{c.text}</span>;
                return (
                  <li key={i} className="flex items-start gap-2.5">
                    <Icon className={c.ok === true ? "mt-0.5 h-4 w-4 shrink-0 text-success" : c.ok === false ? "mt-0.5 h-4 w-4 shrink-0 text-warning" : "mt-0.5 h-4 w-4 shrink-0 text-fg-subtle"} aria-hidden />
                    {c.href ? (
                      <Link href={c.href} className="underline-offset-4 hover:underline">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
          {apps ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <Stat label="New applications" value={apps.byStage.new ?? 0} hint={`${apps.open} in progress, ${apps.byStage.enrolled ?? 0} enrolled`} href="/admin/bootcamp/applications" />
              <Stat label="Free module requests (applications)" value={apps.byIntent.free ?? 0} hint="Requests sent through the form. WhatsApp and Instagram requests are counted under Analytics." href="/admin/bootcamp/applications?intent=free" />
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}
