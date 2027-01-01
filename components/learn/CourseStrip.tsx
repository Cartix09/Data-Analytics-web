import { cn } from "@/lib/cn";

export interface StripModule {
  id: string;
  title: string;
  state: "open" | "scheduled" | "locked";
  /** Lessons in the module (sets the segment's width). */
  lessons: number;
  total: number;
  completed: number;
}

/**
 * The course at a glance: one segment per module, as wide as its share of
 * the lessons, filled as far as the student has completed it. Locked
 * modules are hatched, scheduled ones outlined. The same strip appears on
 * the course card, the course page and in the player.
 */
export function CourseStrip({ modules, label, size = "md", tone = "light", className }: { modules: StripModule[]; label: string; size?: "sm" | "md" | "lg"; tone?: "light" | "dark"; className?: string }) {
  if (!modules.length) return null;
  const dark = tone === "dark";
  return (
    <div role="img" aria-label={label} className={cn("flex w-full gap-[3px]", size === "sm" ? "h-1.5" : size === "md" ? "h-2" : "h-3", className)}>
      {modules.map((m) => {
        const fill = m.state === "open" && m.total ? m.completed / m.total : 0;
        return (
          <span
            key={m.id}
            title={m.title}
            style={{
              flexGrow: Math.max(1, m.lessons),
              ...(m.state === "locked"
                ? { backgroundImage: `repeating-linear-gradient(135deg, ${dark ? "rgb(255 255 255 / 0.22)" : "rgb(11 12 14 / 0.2)"} 0 1.5px, transparent 1.5px 5px)` }
                : {}),
            }}
            className={cn(
              "relative min-w-[6px] basis-0 overflow-hidden rounded-[2px]",
              m.state === "open" ? (dark ? "bg-white/15" : "bg-ink/10") : m.state === "scheduled" ? (dark ? "border border-dashed border-white/35" : "border border-dashed border-ink/30") : ""
            )}
          >
            {fill > 0 ? <span className={cn("absolute inset-y-0 left-0", dark ? "bg-accent" : "bg-accent-ink")} style={{ width: `${Math.round(fill * 100)}%` }} /> : null}
          </span>
        );
      })}
    </div>
  );
}

export const stripModules = (modules: { id: string; title: string; state: StripModule["state"]; lessons: { open: boolean }[]; total: number; completed: number }[]): StripModule[] =>
  modules.map((m) => ({ id: m.id, title: m.title, state: m.state, lessons: m.lessons.length, total: m.total, completed: m.completed }));
