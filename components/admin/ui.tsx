import Link from "@/components/ui/DynamicLink";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, ChevronRight as Sep } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Admin panel building blocks. Calm and dense: white cards on paper,
 * hairline borders, one accent, status shown with text and a dot (never
 * colour alone).
 */

export function PageHeader({ title, description, crumbs, actions }: { title: ReactNode; description?: ReactNode; crumbs?: { href: string; label: string }[]; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {crumbs?.length ? (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-[13px] text-fg-muted">
            {crumbs.map((c) => (
              <span key={c.href} className="inline-flex items-center gap-1">
                <Link href={c.href} className="hover:text-fg hover:underline underline-offset-4">
                  {c.label}
                </Link>
                <Sep className="h-3 w-3 text-fg-subtle" aria-hidden />
              </span>
            ))}
          </nav>
        ) : null}
        <h1 className="text-[1.625rem] font-semibold leading-tight tracking-[-0.02em] sm:text-[1.875rem]">{title}</h1>
        {description ? <div className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-fg-muted">{description}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Card({ title, description, actions, children, className, padded = true, id }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; padded?: boolean; id?: string }) {
  return (
    <section id={id} className={cn("rounded-xl border border-line bg-white shadow-[0_1px_0_rgba(11,12,14,0.03)]", className)}>
      {title || actions ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title ? <h2 className="text-[15.5px] font-semibold tracking-[-0.01em]">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-[13.5px] text-fg-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={padded ? "p-5 sm:p-6" : ""}>{children}</div>
    </section>
  );
}

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";
const tones: Record<Tone, string> = {
  neutral: "bg-paper-2 text-fg-muted",
  success: "bg-success/10 text-[#1f6b43]",
  warning: "bg-warning/15 text-[#7a5410]",
  danger: "bg-danger/10 text-danger",
  info: "bg-[#e8eef9] text-[#2d4e8a]",
  accent: "bg-accent-wash text-accent-ink",
};
const dots: Record<Tone, string> = {
  neutral: "bg-fg-subtle",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-[#4a72c4]",
  accent: "bg-accent-ink",
};

export function Badge({ tone = "neutral", children, dot = true, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium leading-5", tones[tone], className)}>
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dots[tone])} aria-hidden /> : null}
      {children}
    </span>
  );
}

export const statusTone = (s: string): Tone =>
  (({
    published: "success",
    active: "success",
    ready: "success",
    sent: "success",
    paid: "success",
    received: "success",
    accepted: "success",
    draft: "warning",
    invited: "info",
    pending: "warning",
    uploading: "warning",
    new: "accent",
    contacted: "info",
    qualified: "info",
    proposal: "info",
    complimentary: "info",
    suspended: "danger",
    revoked: "danger",
    failed: "danger",
    refunded: "danger",
    archived: "neutral",
    closed: "neutral",
    not_recorded: "neutral",
    not_configured: "neutral",
  }) as Record<string, Tone>)[s] ?? "neutral";

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon ? <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-2 text-fg-muted">{icon}</span> : null}
      <p className="text-[15.5px] font-semibold">{title}</p>
      {body ? <p className="mt-1 max-w-md text-[14px] leading-relaxed text-fg-muted">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-[13px] text-fg-muted">{label}</p>
      <p className="tabular mt-1 text-[1.75rem] font-semibold leading-none tracking-[-0.02em]">{value}</p>
      {hint ? <p className="mt-2 text-[12.5px] text-fg-subtle">{hint}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-xl border border-line bg-white p-5 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-card">
      {body}
    </Link>
  ) : (
    <div className="rounded-xl border border-line bg-white p-5">{body}</div>
  );
}

/* ---------- Tables ---------- */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[40rem] border-collapse text-left text-[14px]">{children}</table>
    </div>
  );
}
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th scope="col" className={cn("whitespace-nowrap border-b border-line bg-paper/60 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-fg-subtle first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6", className)}>
    {children}
  </th>
);
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn("border-b border-line px-4 py-3 align-middle first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6", className)}>{children}</td>;

/** Sortable header link that keeps the other query parameters. */
export function SortTh({ label, field, params, base }: { label: string; field: string; params: Record<string, string | undefined>; base: string }) {
  const active = params.sort === field;
  const dir = active && params.dir !== "desc" ? "desc" : "asc";
  const q = new URLSearchParams(Object.entries({ ...params, sort: field, dir, page: undefined }).filter(([, v]) => v) as [string, string][]);
  return (
    <Th>
      <Link href={`${base}?${q}`} className={cn("inline-flex items-center gap-1 hover:text-fg", active && "text-fg")} aria-sort={active ? (params.dir === "desc" ? "descending" : "ascending") : undefined}>
        {label}
        {active ? <span aria-hidden>{params.dir === "desc" ? "↓" : "↑"}</span> : null}
      </Link>
    </Th>
  );
}

export function Pagination({ page, pageSize, total, params, base }: { page: number; pageSize: number; total: number; params: Record<string, string | undefined>; base: string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => `${base}?${new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3 text-[13px] text-fg-muted sm:px-6">
      <span className="tabular">
        {from}-{to} of {total}
      </span>
      <span className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={href(page - 1)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:border-line-strong" aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : null}
        <span className="tabular px-2">
          Page {page} of {pages}
        </span>
        {page < pages ? (
          <Link href={href(page + 1)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:border-line-strong" aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : null}
      </span>
    </div>
  );
}

/* ---------- Buttons and fields ---------- */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
export const btn = (variant: BtnVariant = "secondary", size: "sm" | "md" = "md") =>
  cn(
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
    size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]",
    {
      primary: "bg-ink text-fg-inverse hover:bg-ink-3",
      secondary: "border border-line-strong bg-white text-fg hover:border-fg/40",
      ghost: "text-fg-muted hover:bg-paper-2 hover:text-fg",
      danger: "border border-danger/30 bg-white text-danger hover:border-danger hover:bg-danger/5",
    }[variant]
  );

export function LinkButton({ href, children, variant = "secondary", size = "md", className, external }: { href: string; children: ReactNode; variant?: BtnVariant; size?: "sm" | "md"; className?: string; external?: boolean }) {
  // API routes (downloads, the Google sign-in) are plain links: a Next link would prefetch them in the background.
  if (href.startsWith("/api/"))
    return (
      <a href={href} className={cn(btn(variant, size), className)}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={cn(btn(variant, size), className)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </Link>
  );
}

/**
 * Field look without size, spacing or display. `cn` only concatenates, so a
 * control that needs another width, height or font size starts from this
 * and states them all, instead of overriding inputCls (whichever rule
 * Tailwind emits later would win).
 */
export const inputBase =
  "rounded-md border border-line-strong bg-white text-fg shadow-[0_1px_0_rgba(11,12,14,0.02)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle focus:border-ink focus:ring-2 focus:ring-accent/40 disabled:bg-paper aria-[invalid=true]:border-danger";

/** The standard full-width field. Add only classes it does not set (height, margins, min-height). */
export const inputCls = `block w-full px-3 py-2 text-[14.5px] ${inputBase}`;

export function FieldRow({ label, htmlFor, help, error, children, required, aside }: { label: ReactNode; htmlFor?: string; help?: ReactNode; error?: string; children: ReactNode; required?: boolean; aside?: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[13.5px] font-medium text-fg">
          {label}
          {required ? <span className="ml-0.5 text-danger" aria-hidden>*</span> : null}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : help ? (
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-subtle">{help}</p>
      ) : null}
    </div>
  );
}

export const fmtDate = (ms: number | null | undefined, withTime = false) =>
  ms
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "Europe/Warsaw" }).format(new Date(ms))
    : "";

export function relTime(ms: number | null | undefined): string {
  if (!ms) return "never";
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(ms);
}

export const fmtMoney = (minor: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
};

export const fmtBytes = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : n >= 1024 ** 2 ? `${(n / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
