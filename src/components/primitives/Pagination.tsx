import { Button } from "./Button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  /** Total rows across all pages. Pass 0 when the API does not say. */
  total?: number;
  limit: number;
  onChange: (page: number) => void;
  /** Names the list for screen readers, for example "Orders". */
  label?: string;
}

/** Says where you are and how to move. Keeps the range visible, not just a page number. */
export const Pagination = ({ page, totalPages, total, limit, onChange, label = "Results" }: PaginationProps) => {
  const pages = Math.max(1, totalPages);
  const known = typeof total === "number" && total > 0;
  const start = known ? (page - 1) * limit + 1 : 0;
  const end = known ? Math.min(page * limit, total) : 0;

  return (
    <nav
      aria-label={`${label} pages`}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-ui-border px-5 py-3"
    >
      <p className="text-xs tabular-nums text-ui-muted">
        {known ? `${start}–${end} of ${total.toLocaleString()}` : `Page ${page}`}
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <span className="px-1 text-xs tabular-nums text-ui-muted">
          {page} of {pages}
        </span>
        <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
};
