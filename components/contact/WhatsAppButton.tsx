import { Button } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { waHref, type WaContext, type WhatsAppConfig } from "@/lib/whatsapp";
import type { Locale } from "@/content/types";

type ButtonVariant = "primary" | "accent" | "secondary" | "outline-dark" | "link" | "link-dark";

/**
 * A button that opens WhatsApp with a page-specific message in the
 * visitor's language. Renders nothing when WhatsApp is turned off.
 */
export function WhatsAppButton({
  config,
  context,
  locale,
  course,
  children,
  variant = "secondary",
  size = "lg",
  className,
}: {
  config: WhatsAppConfig | null;
  context: WaContext;
  locale: Locale;
  course?: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (!config) return null;
  return (
    <Button href={waHref(config, context, locale, { course })} variant={variant} size={size} className={className} icon={<WhatsAppIcon className="h-4 w-4 shrink-0" />} external>
      {children}
    </Button>
  );
}
