import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * A link for the areas rendered fresh on every request: the admin panel and
 * the learning portal. They have no loading screens, so prefetching a link
 * there fetched only the layout already on screen, yet each prefetch was a
 * full Worker request (session check, menu counts). Twenty sidebar links
 * meant twenty such requests per page view on a plan that counts them.
 * These links load when clicked; pass prefetch to opt back in.
 */
export default function DynamicLink({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
