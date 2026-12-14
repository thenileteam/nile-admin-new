import { createContext, useContext, useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FieldContextValue {
  controlId: string;
  describedBy?: string;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Controls read this so the label, hint and error wire up without extra props. */
export const useFieldContext = () => useContext(FieldContext);

export interface FieldProps {
  /** Visible label. Required: a placeholder is never a label. */
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  /** Use for a group of controls, where a single `for` target does not exist. */
  as?: "label" | "fieldset";
  /** Fix the control id when the child is not a single input. */
  controlId?: string;
  className?: string;
  children: ReactNode;
}

export const Field = ({
  label,
  hint,
  error,
  required = false,
  as = "label",
  controlId,
  className,
  children,
}: FieldProps) => {
  const generated = useId();
  const id = controlId ?? `${generated}-control`;
  const hintId = hint && !error ? `${generated}-hint` : undefined;
  const errorId = error ? `${generated}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const labelText = (
    <>
      {label}
      {required ? (
        <>
          <span aria-hidden className="text-ui-danger-text">
            {" *"}
          </span>
          <span className="sr-only"> (required)</span>
        </>
      ) : null}
    </>
  );

  if (as === "fieldset") {
    return (
      <fieldset className={cn("flex flex-col gap-2 border-0 p-0", className)}>
        <legend className="text-xs font-medium text-ui-text">{labelText}</legend>
        <FieldContext.Provider value={{ controlId: id, describedBy, invalid: Boolean(error) }}>
          {children}
        </FieldContext.Provider>
        {hint ? (
          <span id={hintId} className="text-xs text-ui-muted">
            {hint}
          </span>
        ) : null}
        {error ? (
          <span id={errorId} role="alert" className="text-xs font-medium text-ui-danger-text">
            {error}
          </span>
        ) : null}
      </fieldset>
    );
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-xs font-medium text-ui-text">
        {labelText}
      </label>
      <FieldContext.Provider value={{ controlId: id, describedBy, invalid: Boolean(error) }}>
        {children}
      </FieldContext.Provider>
      {hint ? (
        <span id={hintId} className="text-xs text-ui-muted">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} role="alert" className="text-xs font-medium text-ui-danger-text">
          {error}
        </span>
      ) : null}
    </div>
  );
};

/**
 * Read the ids a control must copy. Returns nothing outside a `Field`, so a
 * control still works on its own.
 */
export const useFieldIds = () => {
  const context = useFieldContext();
  return {
    id: context?.controlId,
    "aria-describedby": context?.describedBy,
    "aria-invalid": context?.invalid || undefined,
  };
};
