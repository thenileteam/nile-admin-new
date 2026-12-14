import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Input } from "./Input";

export interface SearchInputProps {
  /** The value from the URL, or the parent state. */
  value: string;
  /** Called after the pause, with the trimmed text. */
  onCommit: (next: string) => void;
  placeholder?: string;
  /** Spoken name when no visible label points at the field. */
  label?: string;
  /** Wait before the request, so typing does not fire one call per key. */
  delay?: number;
  className?: string;
}

/** Search field with an icon. Writes its value after a short pause, not per key. */
export const SearchInput = ({
  value,
  onCommit,
  placeholder = "Search",
  label = "Search",
  delay = 350,
  className,
}: SearchInputProps) => {
  const [draft, setDraft] = useState(value);
  const commit = useRef(onCommit);

  useEffect(() => {
    commit.current = onCommit;
  });

  // Follow the URL when a filter is cleared elsewhere.
  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => commit.current(draft.trim()), delay);
    return () => window.clearTimeout(timer);
  }, [draft, value, delay]);

  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-muted"
        aria-hidden
      />
      <Input
        className="pl-9"
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
    </div>
  );
};
