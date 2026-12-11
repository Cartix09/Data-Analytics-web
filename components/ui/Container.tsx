import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Container({ children, className, narrow = false }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn("mx-auto w-full px-5 sm:px-8 lg:px-10", narrow ? "max-w-[880px]" : "max-w-content", className)}>{children}</div>;
}
