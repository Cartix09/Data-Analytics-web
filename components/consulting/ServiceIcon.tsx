import { BarChart3, Search, Users, Workflow } from "lucide-react";
import type { ServiceIcon as Kind } from "@/content/types";

const map = { chart: BarChart3, gear: Workflow, search: Search, team: Users } as const;

export function ServiceIcon({ kind, className }: { kind: Kind; className?: string }) {
  const Icon = map[kind] ?? BarChart3;
  return <Icon className={className} aria-hidden />;
}
