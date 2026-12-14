import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** The next step, for example "Add product". */
  action?: ReactNode;
  className?: string;
}

/** No records yet, or none that match the filters. Say which. */
export const EmptyState = ({ title, description, icon: Icon, action, className }: EmptyStateProps) => (
  <div className={cn("flex flex-col items-center gap-2 px-5 py-12 text-center", className)}>
    {Icon ? (
      <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-card bg-ui-bg text-ui-muted">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
    ) : null}
    <p className="text-base font-medium text-ui-text">{title}</p>
    {description ? <p className="max-w-sm text-sm text-ui-muted">{description}</p> : null}
    {action ? <div className="mt-3">{action}</div> : null}
  </div>
);
