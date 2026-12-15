import { X, type LucideIcon } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/cn";

export interface SidebarItem {
  to: string;
  label: string;
  icon?: LucideIcon;
  /** Number of items that need attention. */
  badge?: number;
  end?: boolean;
}

export interface SidebarGroup {
  label: string;
  items: SidebarItem[];
}

export interface SidebarProps {
  groups: SidebarGroup[];
  /** Drawer state on small screens. Ignored from `lg` up. */
  open: boolean;
  onClose: () => void;
  header?: ReactNode;
  footer?: ReactNode;
  id?: string;
  label?: string;
}

const ITEM =
  "group relative flex h-10 items-center gap-3 rounded-card px-3 text-sm font-medium transition-all duration-150 lg:h-8 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-ui-surface";

/**
 * Floating light sidebar. From `lg` up it hugs its content with a white panel,
 * a soft green border and rounded corners, capped to the viewport height so the
 * navigation scrolls inside when there are many links. Below that it is a drawer
 * with an overlay.
 */
export const Sidebar = ({
  groups,
  open,
  onClose,
  header,
  footer,
  id = "primary-navigation",
  label = "Primary",
}: SidebarProps) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-ui-ink/40 lg:hidden"
        />
      ) : null}

      <aside
        id={id}
        className={cn(
          "fixed bottom-3 left-3 top-3 z-40 flex h-auto w-64 shrink-0 flex-col overflow-hidden rounded-panel border border-ui-action/25 bg-ui-surface text-ui-text shadow-card",
          "transition-transform duration-200 ease-out lg:static lg:z-auto lg:ml-3 lg:mr-0 lg:my-3 lg:max-h-[calc(100vh-1.5rem)] lg:self-start lg:translate-x-0 lg:visible",
          // Closed on small screens: off-canvas, and out of the tab order.
          open ? "visible translate-x-0" : "invisible -translate-x-[calc(100%+1rem)]",
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-ui-border px-4">
          <div className="flex min-w-0 items-center gap-2">{header ?? <span className="text-base font-semibold text-ui-text">Nile</span>}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-control text-ui-muted hover:bg-ui-bg hover:text-ui-text",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ui-surface lg:hidden",
            )}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <nav aria-label={label} className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {groups.map((group) => (
            <div key={group.label} className="mb-1.5 last:mb-0">
              <p className="mb-0.5 px-3 text-xs font-medium text-ui-muted">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          ITEM,
                          isActive
                            ? "bg-ui-success-tint text-ui-forest"
                            : "text-ui-muted hover:bg-ui-bg hover:text-ui-text",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            aria-hidden
                            className={cn(
                              "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-ui-action transition-opacity",
                              isActive ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {item.icon ? (
                            <item.icon
                              className={cn("h-5 w-5 shrink-0", isActive ? "text-ui-action" : "text-ui-muted")}
                              aria-hidden
                            />
                          ) : null}
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {typeof item.badge === "number" && item.badge > 0 ? (
                            <span className="shrink-0 rounded-full bg-ui-action px-2 py-1 text-xs font-medium leading-none text-white">
                              {item.badge > 99 ? "99+" : item.badge}
                            </span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {footer ? <div className="shrink-0 border-t border-ui-border p-2">{footer}</div> : null}
      </aside>
    </>
  );
};
