import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** On/off setting. A button with `role="switch"`, so Space and Enter both work. */
export const Switch = ({ checked, onChange, label, hint, disabled = false, id, className }: SwitchProps) => {
  const generated = useId();
  const labelId = `${id ?? generated}-label`;
  const hintId = hint ? `${id ?? generated}-hint` : undefined;

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <span className="flex flex-col gap-1">
        <span id={labelId} className="text-sm text-ui-text">
          {label}
        </span>
        {hint ? (
          <span id={hintId} className="text-xs text-ui-muted">
            {hint}
          </span>
        ) : null}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-ui-action" : "bg-ui-border",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "h-4 w-4 rounded-full bg-white shadow-panel transition-transform",
            checked ? "translate-x-4" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
};
