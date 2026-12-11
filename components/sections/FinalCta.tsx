import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

interface Props {
  primary: { title: string; cta: string; href: string };
  secondary: { title: string; cta: string; href: string };
}

/** Two clear next steps, one per audience, on a dark band. */
export function FinalCta({ primary, secondary }: Props) {
  return (
    <section className="surface-dark relative overflow-hidden">
      <div aria-hidden className="chart-paper pointer-events-none absolute inset-0 opacity-70" />
      <Container className="relative">
        <div className="grid divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0">
          <Reveal className="flex flex-col items-start gap-8 py-16 md:py-24 md:pr-12">
            <h2 className="max-w-[26rem] text-display-sm">{primary.title}</h2>
            <Button href={primary.href} variant="accent" size="lg" arrow>
              {primary.cta}
            </Button>
          </Reveal>
          <Reveal delay={80} className="flex flex-col items-start gap-8 py-16 md:py-24 md:pl-12">
            <h2 className="max-w-[26rem] text-display-sm">{secondary.title}</h2>
            <Button href={secondary.href} variant="outline-dark" size="lg" arrow>
              {secondary.cta}
            </Button>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
