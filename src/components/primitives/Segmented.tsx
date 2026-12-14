import { cn } from "@/lib/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers. */
  label: string;
  className?: string;
}

/** One choice out of two to four, visible at a glance. */
export const Segmented = <T extends string>({ options, value, onChange, label, className }: SegmentedProps<T>) => (
  <div
    role="group"
    aria-label={label}
    className={cn("inline-flex items-center gap-1 rounded-control border border-ui-border bg-ui-bg p-1", className)}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex h-7 items-center gap-2 rounded px-3 text-xs font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent",
            active ? "bg-ui-surface text-ui-text shadow-panel" : "text-ui-muted hover:text-ui-text",
          )}
        >
          {option.label}
          {typeof option.count === "number" ? (
            <span className={cn("tabular-nums", active ? "text-ui-muted" : "text-ui-muted/80")}>{option.count}</span>
          ) : null}
        </button>
      );
    })}
  </div>
);
