/**
 * The learning area (/learn): its own shell, without the website's header
 * and footer, so lessons get the screen. Each page renders LearnHeader
 * (or the player's own bar) and its <main id="main">.
 */
export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-paper text-fg">{children}</div>;
}
