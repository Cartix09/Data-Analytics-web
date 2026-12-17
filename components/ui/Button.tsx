import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * primary   ink fill, for light surfaces
 * accent    brand cyan fill, for dark surfaces
 * secondary hairline outline on light
 * outline-dark hairline outline on dark
 * link      text link with arrow
 */
type Variant = "primary" | "accent" | "secondary" | "outline-dark" | "link" | "link-dark";
type Size = "sm" | "md" | "lg";

const base =
  "group press inline-flex items-center justify-center gap-2 font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-200 disabled:pointer-events-none disabled:opacity-50";

const sizes: Record<Size, string> = {
  sm: "h-9 rounded-md px-3.5 text-[13px]",
  md: "h-11 rounded-md px-5 text-[14.5px]",
  lg: "h-12 rounded-md px-6 text-[15px]",
};

const variants: Record<Variant, string> = {
  primary: "bg-ink text-fg-inverse hover:bg-ink-3 shadow-[0_1px_0_rgba(255,255,255,0.06)_inset]",
  accent: "bg-accent text-ink hover:bg-[#62d5e4]",
  secondary: "border border-line-strong bg-transparent text-fg hover:border-fg/40 hover:bg-white",
  "outline-dark": "border border-white/20 bg-white/[0.02] text-fg-inverse hover:border-white/40 hover:bg-white/[0.06]",
  link: "h-auto rounded-sm px-0 text-accent-ink underline-offset-4 hover:underline",
  "link-dark": "h-auto rounded-sm px-0 text-fg-inverse underline-offset-4 hover:underline",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  /** Trailing arrow; nudges on hover. "external" shows a diagonal arrow. */
  arrow?: boolean | "external";
  /** Leading icon, decorative. */
  icon?: ReactNode;
}

interface ButtonProps extends CommonProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> {
  href?: undefined;
}

interface LinkProps extends CommonProps {
  href: string;
  external?: boolean;
  "aria-label"?: string;
}

export type AnyButtonProps = ButtonProps | LinkProps;

export const Button = forwardRef<HTMLButtonElement, AnyButtonProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", className, children, arrow, icon } = props;
  const isLink = variant === "link" || variant === "link-dark";
  // Filled buttons keep one line; text links wrap, so a long label (often in
  // Azerbaijani) never pushes a narrow phone layout sideways.
  const classes = cn(base, isLink ? "h-auto px-0 text-left text-[14.5px] leading-snug" : ["whitespace-nowrap leading-none", sizes[size]], variants[variant], className);
  const Icon = arrow === "external" ? ArrowUpRight : ArrowRight;
  const content = (
    <>
      {icon}
      <span>{children}</span>
      {arrow ? <Icon className="nudge-x h-4 w-4 shrink-0" aria-hidden /> : null}
    </>
  );

  if ("href" in props && props.href) {
    const isExternal = props.external || /^https?:/.test(props.href);
    if (isExternal || props.href.startsWith("mailto:")) {
      return (
        <a
          href={props.href}
          className={classes}
          aria-label={props["aria-label"]}
          {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={props.href} className={classes} aria-label={props["aria-label"]}>
        {content}
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, size: _s, className: _c, children: _ch, arrow: _a, href: _h, icon: _i, ...rest } = props as ButtonProps;
  return (
    <button ref={ref} className={classes} {...rest}>
      {content}
    </button>
  );
});
