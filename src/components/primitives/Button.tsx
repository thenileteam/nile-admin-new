import { Loader2, type LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid";
export type ButtonSize = "sm" | "md";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 rounded-control font-medium transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-ui-surface " +
  "disabled:cursor-not-allowed disabled:border-ui-border disabled:bg-ui-bg disabled:text-ui-muted disabled:shadow-none";

const VARIANTS: Record<ButtonVariant, string> = {
  // The one primary action on a page.
  primary: "bg-ui-action text-white hover:bg-ui-forest",
  secondary: "border border-ui-border bg-ui-surface text-ui-text hover:bg-ui-bg",
  ghost: "text-ui-muted hover:bg-ui-bg hover:text-ui-text",
  // Destructive, reversible-looking: tinted text, outline.
  danger: "border border-ui-danger/30 bg-ui-surface text-ui-danger-text hover:bg-ui-danger-tint",
  // Destructive and final: solid. Used inside ConfirmDialog.
  dangerSolid: "bg-ui-danger text-white hover:bg-ui-danger-text",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-9 px-4 text-sm",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
}

/** A button keeps its label while loading, so the outcome stays clear. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, icon: Icon, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      disabled={loading || disabled}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
      {children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** Required: an icon-only button always has a spoken name. */
  label: string;
  icon: LucideIcon;
  variant?: "ghost" | "secondary";
  size?: ButtonSize;
  loading?: boolean;
}

/** Icon-only button. `label` is mandatory and becomes the accessible name. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon: Icon, variant = "ghost", size = "md", loading = false, className, type = "button", disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      disabled={loading || disabled}
      className={cn(
        BASE,
        variant === "secondary" ? VARIANTS.secondary : VARIANTS.ghost,
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        "px-0",
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
    </button>
  );
});

export interface LinkButtonProps extends Omit<LinkProps, "to"> {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  children: ReactNode;
}

/** A link that looks like a button, for navigation that is not a form submit. */
export const LinkButton = ({ to, variant = "primary", size = "md", icon: Icon, className, children, ...props }: LinkButtonProps) => (
  <Link to={to} className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props}>
    {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
    {children}
  </Link>
);

/** Right-aligned action row for dialogs and form footers. */
export const ButtonRow = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("flex flex-wrap items-center justify-end gap-2", className)}>{children}</div>
);
