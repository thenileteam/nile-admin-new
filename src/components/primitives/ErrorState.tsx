import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/cn";

export interface ErrorStateProps {
  /** Say what failed, in plain words. The API message is usually enough. */
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/** A failed read. Always offers a way to try again. */
export const ErrorState = ({ message, onRetry, retryLabel = "Try again", className }: ErrorStateProps) => (
  <div role="alert" className={cn("flex flex-col items-center gap-3 px-5 py-10 text-center", className)}>
    <span className="flex h-10 w-10 items-center justify-center rounded-card bg-ui-danger-tint text-ui-danger-text">
      <AlertTriangle className="h-5 w-5" aria-hidden />
    </span>
    <p className="max-w-sm text-sm text-ui-text">{message}</p>
    {onRetry ? (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    ) : null}
  </div>
);
