import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { StatusTone } from "@/lib/status";

const TONES: Record<Exclude<StatusTone, "neutral"> | "neutral", { box: string; icon: typeof Info }> = {
  neutral: { box: "bg-ui-bg text-ui-muted", icon: Info },
  success: { box: "bg-ui-success-tint text-ui-success", icon: CheckCircle2 },
  warning: { box: "bg-ui-warning-tint text-ui-warning", icon: AlertTriangle },
  danger: { box: "bg-ui-danger-tint text-ui-danger-text", icon: XCircle },
  info: { box: "bg-ui-info-tint text-ui-info", icon: Info },
};

export interface BannerProps {
  tone?: StatusTone;
  children: ReactNode;
  /** A link or a small button, for example "Publish now". */
  action?: ReactNode;
  /** Use `alert` when the message reports a failed action the user just took. */
  role?: "status" | "alert";
  className?: string;
}

/** Inline message that stays on the page, unlike a toast. */
export const Banner = ({ tone = "info", children, action, role = "status", className }: BannerProps) => {
  const { box, icon: Icon } = TONES[tone];

  return (
    <div
      role={role}
      className={cn("flex flex-wrap items-start justify-between gap-3 rounded-card px-3 py-3", box, className)}
    >
      <div className="flex min-w-0 items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <div className="min-w-0 text-sm">{children}</div>
      </div>
      {action ? <div className="shrink-0 text-sm font-medium">{action}</div> : null}
    </div>
  );
};
