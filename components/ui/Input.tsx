import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Props = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

/** 16px text on phones so iOS Safari never zooms on focus. */
export const fieldBase =
  "w-full rounded-md border border-line-strong bg-white px-3.5 text-base text-fg placeholder:text-fg-subtle transition-[border-color,box-shadow] duration-150 hover:border-fg/30 focus:border-accent-ink focus:outline-none focus:ring-[3px] focus:ring-accent/25 sm:text-[15px]";

export const Input = forwardRef<HTMLInputElement, Props>(function Input({ invalid, className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "h-12", invalid && "border-danger focus:border-danger focus:ring-danger/20", className)}
      {...rest}
    />
  );
});
