import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const BOX =
  "h-4 w-4 shrink-0 cursor-pointer rounded border-ui-border accent-ui-action " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-1 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Text next to the box. When absent, pass `aria-label`. */
  label?: ReactNode;
  hint?: string;
}

/**
 * A native checkbox, so keyboard and screen-reader behaviour come for free.
 * The 4px radius keeps it from reading as a radio button.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, className, id, disabled, ...props },
  ref,
) {
  const generated = useId();
  const inputId = id ?? `${generated}-checkbox`;
  const hintId = hint ? `${generated}-hint` : undefined;

  const input = (
    <input
      ref={ref}
      id={inputId}
      type="checkbox"
      disabled={disabled}
      aria-describedby={props["aria-describedby"] ?? hintId}
      className={cn(BOX, className)}
      {...props}
    />
  );

  if (!label && !hint) return input;

  return (
    <div className={cn("flex items-start gap-2", disabled && "opacity-60")}>
      <span className="flex h-5 items-center">{input}</span>
      <span className="flex flex-col gap-1">
        {label ? (
          <label htmlFor={inputId} className="cursor-pointer text-sm text-ui-text">
            {label}
          </label>
        ) : null}
        {hint ? (
          <span id={hintId} className="text-xs text-ui-muted">
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
});
