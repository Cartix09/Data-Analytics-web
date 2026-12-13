import { getLocale } from "@/lib/i18n";
import { getUiDict } from "@/lib/content";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export default async function NotFound() {
  const t = (await getUiDict(await getLocale())).notFound;
  return (
    <main id="main" className="surface-dark relative flex min-h-[100dvh] flex-col overflow-hidden">
      <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex w-full max-w-content flex-1 flex-col px-5 py-8 sm:px-8 lg:px-10">
        <Logo />
        <div className="my-auto max-w-2xl py-20">
          <p className="kicker enter text-accent">{t.eyebrow}</p>
          <h1 className="enter mt-5 text-display-lg" style={{ ["--d" as string]: "70ms" }}>
            {t.title}
          </h1>
          <p className="enter mt-5 text-lead text-fg-inverse-muted" style={{ ["--d" as string]: "140ms" }}>
            {t.body}
          </p>
          <div className="enter mt-9 flex flex-col gap-3 sm:flex-row" style={{ ["--d" as string]: "210ms" }}>
            <Button href="/" variant="accent" size="lg" arrow>
              {t.home}
            </Button>
            <Button href="/courses" variant="outline-dark" size="lg">
              {t.courses}
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
