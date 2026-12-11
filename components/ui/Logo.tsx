import Link from "next/link";
import { cn } from "@/lib/cn";

interface Props {
  variant?: "light" | "dark";
  href?: string | null;
  className?: string;
  /** Accessible name; must contain the visible word "ANLYTICS". */
  label?: string;
}

/** The existing ANLYTICS mark and wordmark, unchanged in design. */
export function Logo({ variant = "light", href = "/", className, label = "ANLYTICS home" }: Props) {
  const stroke = variant === "light" ? "#F3F3F1" : "#0B0C0E";
  const inner = (
    <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
      <span aria-hidden className="inline-flex h-8 w-8 items-center justify-center rounded-md" style={{ background: `${stroke}14` }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3" />
          <path d="M5 16l4-5 3.2 3.5L18 7" />
          <path d="M14 7h4v4" />
          <path d="M6 18.5h2v.5H6z" fill={stroke} stroke="none" />
          <path d="M9 17h2v2H9z" fill={stroke} stroke="none" />
          <path d="M12 15.5h2v3.5h-2z" fill={stroke} stroke="none" />
          <path d="M15 13.5h2v5.5h-2z" fill={stroke} stroke="none" />
        </svg>
      </span>
      <span className={cn("text-[14.5px] font-bold leading-none tracking-[0.16em]", variant === "light" ? "text-fg-inverse" : "text-fg")}>ANLYTICS</span>
    </span>
  );
  if (href === null) return inner;
  return (
    <Link href={href} aria-label={label} className="inline-flex rounded-md">
      {inner}
    </Link>
  );
}
