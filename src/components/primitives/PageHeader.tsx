import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  to?: string;
}

export interface PageHeaderProps {
  /** The only `h1` on the page. */
  title: string;
  description?: string;
  /** At most one primary button. Everything else is secondary. */
  actions?: ReactNode;
  breadcrumb?: Crumb[];
  className?: string;
}

export const PageHeader = ({ title, description, actions, breadcrumb, className }: PageHeaderProps) => (
  <header className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}>
    <div className="min-w-0">
      {breadcrumb && breadcrumb.length > 0 ? (
        <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-xs text-ui-muted">
          {breadcrumb.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1">
              {index > 0 ? <ChevronRight className="h-4 w-4 shrink-0 text-ui-border" aria-hidden /> : null}
              {crumb.to ? (
                <Link
                  to={crumb.to}
                  className="truncate rounded-control text-ui-muted hover:text-ui-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="truncate text-ui-text">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      ) : null}

      <h1 className="text-page font-semibold text-ui-text">{title}</h1>
      {description ? <p className="mt-1 max-w-2xl text-sm text-ui-muted">{description}</p> : null}
    </div>

    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);
