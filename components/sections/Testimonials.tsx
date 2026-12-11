import type { Testimonial } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";

/** Client-approved testimonials from the CMS. Renders nothing when there are none. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return null;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map((q, i) => (
        <Reveal as="li" key={`${q.name}-${i}`} delay={i * 60}>
          <figure className="flex h-full flex-col rounded-xl border border-line bg-white p-7">
            <blockquote className="text-[16.5px] leading-relaxed text-fg">“{q.quote}”</blockquote>
            <figcaption className="mt-auto pt-6 text-[14px]">
              <span className="block border-t border-line pt-4 font-medium">{q.name}</span>
              <span className="block text-fg-muted">{[q.role, q.company].filter(Boolean).join(", ")}</span>
            </figcaption>
          </figure>
        </Reveal>
      ))}
    </ul>
  );
}
