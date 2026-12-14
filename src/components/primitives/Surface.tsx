import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A surface. 12px radius, hairline border, one soft shadow. */
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("rounded-panel border border-ui-border bg-ui-surface shadow-panel", className)}>{children}</div>
);

export interface PanelProps {
  /** Section heading inside the page. Uses `h2`, so the page keeps one `h1`. */
  title: string;
  description?: string;
  /** A link or a single control for this panel. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** Card with a fixed header. The body is not padded, so lists and tables sit flush. */
export const Panel = ({ title, description, action, children, className, bodyClassName }: PanelProps) => (
  <section className={cn("overflow-hidden rounded-panel border border-ui-border bg-ui-surface shadow-panel", className)}>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ui-border px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-ui-text">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-ui-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
    <div className={bodyClassName}>{children}</div>
  </section>
);
