import Image, { type ImageLoaderProps } from "next/image";
import type { CmsImage } from "@/content/types";
import { cn } from "@/lib/cn";

/**
 * Images from the Sanity CDN, resized by Sanity's own image pipeline through
 * a custom loader (no Next.js image optimisation, so no extra hosting cost).
 */
const sanityLoader = ({ src, width, quality }: ImageLoaderProps) => {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 75));
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  return url.toString();
};

export function SanityImage({ image, sizes, className, priority }: { image: CmsImage; sizes: string; className?: string; priority?: boolean }) {
  return (
    <Image
      loader={sanityLoader}
      src={image.url}
      alt={image.alt}
      width={image.width ?? 1600}
      height={image.height ?? 1000}
      sizes={sizes}
      priority={priority}
      className={cn("h-auto w-full", className)}
    />
  );
}
