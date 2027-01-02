import Link from "@/components/ui/DynamicLink";
import { cn } from "@/lib/cn";
import { CourseStrip, type StripModule } from "./CourseStrip";

/** A course image, or a quiet stand-in with the course name when none is uploaded. */
export function CourseImage({ src, title, className, sizes = "(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" }: { src: string | null; title: string; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden bg-ink", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" sizes={sizes} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 flex items-end p-4"
          style={{ backgroundImage: "linear-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.05) 1px, transparent 1px)", backgroundSize: "24px 24px" }}
        >
          <span className="max-w-[85%] text-[15px] font-semibold leading-snug text-fg-inverse">{title}</span>
        </div>
      )}
    </div>
  );
}

export function CourseCard({
  href,
  resumeHref,
  title,
  summary,
  image,
  strip,
  stripLabel,
  progressText,
  leftText,
  meta,
  cta,
  badge,
}: {
  href: string;
  resumeHref: string;
  title: string;
  summary: string;
  image: string | null;
  strip: StripModule[];
  stripLabel: string;
  progressText: string;
  leftText: string;
  meta: string[];
  cta: string;
  badge?: string | null;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
      <Link href={href} tabIndex={-1} aria-hidden className="block">
        <CourseImage src={image} title={title} />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        {badge ? <span className="mb-2 w-fit rounded-full bg-accent-wash px-2.5 py-0.5 text-[12px] font-medium text-accent-ink">{badge}</span> : null}
        <h3 className="text-title-sm">
          <Link href={href} className="underline-offset-4 hover:underline">
            {title}
          </Link>
        </h3>
        {summary ? <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-fg-muted">{summary}</p> : null}
        <div className="mt-auto pt-5">
          <CourseStrip modules={strip} label={stripLabel} size="sm" />
          <p className="mt-2.5 flex items-baseline justify-between gap-3 text-[13.5px]">
            <span className="font-medium tabular">{progressText}</span>
            <span className="text-fg-muted">{leftText}</span>
          </p>
          {meta.length ? (
            <ul className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-fg-subtle">
              {meta.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : null}
          <Link href={resumeHref} className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-[14.5px] font-medium text-fg-inverse transition-[background-color,transform] duration-150 hover:bg-ink-3 active:scale-[0.98]">
            {cta}
          </Link>
        </div>
      </div>
    </article>
  );
}
