import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { priorityTone, statusLabel, statusTone, type StatusTone } from "@/lib/status";

const TONES: Record<StatusTone, { chip: string; dot: string }> = {
  neutral: { chip: "bg-ui-bg text-ui-muted", dot: "bg-ui-muted" },
  success: { chip: "bg-ui-success-tint text-ui-success", dot: "bg-ui-success" },
  warning: { chip: "bg-ui-warning-tint text-ui-warning", dot: "bg-ui-warning" },
  danger: { chip: "bg-ui-danger-tint text-ui-danger-text", dot: "bg-ui-danger" },
  info: { chip: "bg-ui-info-tint text-ui-info", dot: "bg-ui-info" },
};

export interface StatusChipProps {
  /** Raw API value, for example `PENDING_PAYMENT`. The label is made readable. */
  status?: string | null;
  /** Set for a priority value; uses the priority scale instead of the status scale. */
  kind?: "status" | "priority";
  /** Use for a value that is not a status, then put the text in `children`. */
  tone?: StatusTone;
  children?: ReactNode;
  /** The dot is the second signal next to the text. Turn it off when space is tight. */
  dot?: boolean;
  className?: string;
}

/**
 * The one status chip. Colour comes from the shared status map, never from the
 * page, so the same value looks the same everywhere.
 */
export const StatusChip = ({ status, kind = "status", tone, children, dot = true, className }: StatusChipProps) => {
  const resolved: StatusTone = tone ?? (kind === "priority" ? priorityTone(status) : statusTone(status));
  const text = children ?? statusLabel(status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-medium leading-none",
        TONES[resolved].chip,
        className,
      )}
    >
      {dot ? <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", TONES[resolved].dot)} /> : null}
      {text}
    </span>
  );
};
