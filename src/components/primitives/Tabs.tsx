import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  value: string;
  label: string;
  /** A number to the right of the label, for example a row count. */
  count?: number;
}

export interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onChange: (value: string) => void;
  /** Names the group for screen readers. */
  label: string;
  /** The `id` of the panel the tabs control. */
  panelId: string;
  /** Prefix for each tab id, so the panel can point back with aria-labelledby. */
  idPrefix?: string;
  className?: string;
}

/** A tab list. One tab is in the tab order; arrow keys, Home and End move between them. */
export const Tabs = ({ items, value, onChange, label, panelId, idPrefix = "tab", className }: TabsProps) => {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((item) => item.value === value);
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % items.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;

    event.preventDefault();
    onChange(items[next].value);
    listRef.current?.querySelector<HTMLElement>(`#${idPrefix}-${items[next].value}`)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("flex gap-6 overflow-x-auto border-b border-ui-border", className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            id={`${idPrefix}-${item.value}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cn(
              "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 pt-2 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2",
              active
                ? "border-ui-action text-ui-text"
                : "border-transparent text-ui-muted hover:text-ui-text",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="ml-1.5 text-xs font-normal tabular-nums text-ui-muted">
                {item.count.toLocaleString()}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};
