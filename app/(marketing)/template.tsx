/** Re-mounts on navigation, so each new page eases in (CSS only, no JS). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
