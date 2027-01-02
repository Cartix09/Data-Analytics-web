import Link from "@/components/ui/DynamicLink";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/admin/bootcamp", label: "Overview" },
  { href: "/admin/bootcamp/offer", label: "Offer and prices" },
  { href: "/admin/bootcamp/content", label: "Page text" },
  { href: "/admin/bootcamp/modules", label: "Modules" },
  { href: "/admin/bootcamp/applications", label: "Applications" },
  { href: "/admin/bootcamp/students", label: "Students" },
  { href: "/admin/bootcamp/analytics", label: "Analytics" },
] as const;

/** The bootcamp area's tabs, under the page header. */
export function BootcampNav({ active }: { active: (typeof TABS)[number]["href"] }) {
  return (
    <nav aria-label="Bootcamp" className="-mt-2 mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === active ? "page" : undefined}
          className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium", t.href === active ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
