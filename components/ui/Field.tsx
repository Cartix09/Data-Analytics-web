import type { ReactNode } from "react";

interface Props {
  id: string;
  label: string;
  error?: string;
  optional?: string;
  children: ReactNode;
}

/** Label + control + error, wired with aria-describedby by the caller via `${id}-error`. */
export function Field({ id, label, error, optional, children }: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-[13.5px] font-medium text-fg">
        <span>{label}</span>
        {optional ? <span className="text-[12px] font-normal text-fg-subtle">{optional}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
