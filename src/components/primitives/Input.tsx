import { ChevronDown, Eye, EyeOff } from "lucide-react";
import {
  forwardRef,
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";
import { useFieldIds } from "./Field";

const CONTROL =
  "w-full rounded-control border border-ui-border bg-ui-surface text-sm text-ui-text transition-colors " +
  "placeholder:text-ui-muted " +
  "hover:border-ui-muted/40 " +
  "focus:border-ui-action focus:outline-none focus:ring-2 focus:ring-ui-accent " +
  "disabled:cursor-not-allowed disabled:border-ui-border disabled:bg-ui-bg disabled:text-ui-muted " +
  "[aria-invalid=true]:border-ui-danger [aria-invalid=true]:focus:ring-ui-danger";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, id, ...props },
  ref,
) {
  const field = useFieldIds();
  return (
    <input
      ref={ref}
      id={id ?? field.id}
      aria-describedby={props["aria-describedby"] ?? field["aria-describedby"]}
      aria-invalid={props["aria-invalid"] ?? field["aria-invalid"]}
      className={cn(CONTROL, "h-9 px-3", className)}
      {...props}
    />
  );
});

/** Password field with a show/hide toggle. The toggle is a real button with a name. */
export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function PasswordInput({ className, ...props }, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <div className="relative">
        <Input ref={ref} {...props} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
        <IconButton
          label={visible ? "Hide password" : "Show password"}
          icon={visible ? EyeOff : Eye}
          size="sm"
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className="absolute right-1 top-1/2 -translate-y-1/2 text-ui-muted hover:text-ui-text"
        />
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, id, rows = 4, ...props },
  ref,
) {
  const field = useFieldIds();
  return (
    <textarea
      ref={ref}
      id={id ?? field.id}
      rows={rows}
      aria-describedby={props["aria-describedby"] ?? field["aria-describedby"]}
      aria-invalid={props["aria-invalid"] ?? field["aria-invalid"]}
      className={cn(CONTROL, "min-h-20 px-3 py-2 leading-6", className)}
      {...props}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, id, children, ...props },
  ref,
) {
  const field = useFieldIds();
  return (
    <div className="relative">
      <select
        ref={ref}
        id={id ?? field.id}
        aria-describedby={props["aria-describedby"] ?? field["aria-describedby"]}
        aria-invalid={props["aria-invalid"] ?? field["aria-invalid"]}
        className={cn(CONTROL, "h-9 appearance-none pl-3 pr-9", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-muted"
        aria-hidden
      />
    </div>
  );
});
