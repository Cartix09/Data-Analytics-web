import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { fieldBase } from "./Input";

type Props = SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean };

/** Native select (best on iPhone), styled like the other fields. */
export const Select = forwardRef<HTMLSelectElement, Props>(function Select({ invalid, className, children, ...rest }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(fieldBase, "h-12 appearance-none pr-10", invalid && "border-danger focus:border-danger focus:ring-danger/20", className)}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
    </div>
  );
});
