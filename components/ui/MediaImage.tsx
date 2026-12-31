import type { CmsImage } from "@/content/types";
import { cn } from "@/lib/cn";

/**
 * An image from the media library (served from R2 at /media/..., cached
 * for a year). Width and height reserve the space, so nothing shifts while
 * it loads.
 */
export function MediaImage({ image, className, priority }: { image: CmsImage; sizes?: string; className?: string; priority?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.url}
      alt={image.alt}
      width={image.width ?? 1600}
      height={image.height ?? 1000}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      className={cn("h-auto w-full", className)}
    />
  );
}
