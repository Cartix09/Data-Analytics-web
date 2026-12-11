import type { CSSProperties, ElementType, ReactNode } from "react";

interface Props {
  as?: ElementType;
  /** Stagger delay in ms (keep steps between 40 and 80). */
  delay?: number;
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}

/**
 * Marks an element for the scroll reveal. Server-rendered and fully visible
 * by default: RevealObserver only hides elements that start below the
 * viewport, so content never flashes and nothing depends on JavaScript.
 */
export function Reveal({ as: Tag = "div", delay = 0, className, children, id, "aria-labelledby": labelledBy }: Props) {
  return (
    <Tag id={id} aria-labelledby={labelledBy} data-reveal="" className={className} style={delay ? ({ "--rv-delay": `${delay}ms` } as CSSProperties) : undefined}>
      {children}
    </Tag>
  );
}
