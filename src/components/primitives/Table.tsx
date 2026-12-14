import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SortDirection = "asc" | "desc";

/** Scroll container + table. Put it inside a bordered card. */
export const Table = ({ children, className, minWidth }: { children: ReactNode; className?: string; minWidth?: string }) => (
  // `contain: paint` stops a wide table from adding a scrollbar to the page.
  <div className={cn("w-full overflow-x-auto [contain:paint]", className)}>
    <table className="w-full border-collapse text-left" style={minWidth ? { minWidth } : undefined}>
      {children}
    </table>
  </div>
);

export const TableHead = ({ children }: { children: ReactNode }) => (
  <thead className="border-b border-ui-border bg-ui-bg">{children}</thead>
);

export const TableBody = ({ children }: { children: ReactNode }) => (
  <tbody className="divide-y divide-ui-border">{children}</tbody>
);

export const TableRow = ({
  children,
  selected = false,
  className,
}: {
  children: ReactNode;
  selected?: boolean;
  className?: string;
}) => (
  <tr className={cn("transition-colors hover:bg-ui-bg", selected && "bg-ui-bg", className)}>{children}</tr>
);

export interface TableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** `undefined` means the column is not sorted. */
  sort?: SortDirection;
  onSort?: () => void;
  /** Right-align numbers and actions. */
  align?: "left" | "right";
}

/** A sortable header is a real button, so it is reachable by keyboard. */
export const TableHeaderCell = ({ children, sort, onSort, align = "left", className, ...props }: TableHeaderCellProps) => {
  const SortIcon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <th
      scope="col"
      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
      className={cn(
        "px-4 py-3 text-xs font-medium text-ui-muted",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
      {...props}
    >
      {onSort ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "inline-flex items-center gap-2 rounded-control text-xs font-medium transition-colors hover:text-ui-text",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent",
            align === "right" && "flex-row-reverse",
          )}
        >
          {children}
          <SortIcon className={cn("h-4 w-4", sort ? "text-ui-text" : "text-ui-muted/60")} aria-hidden />
        </button>
      ) : (
        children
      )}
    </th>
  );
};

export interface TableCellProps {
  children?: ReactNode;
  align?: "left" | "right";
  /** For ids and references, where character shape matters. */
  mono?: boolean;
  className?: string;
  colSpan?: number;
}

export const TableCell = ({ children, align = "left", mono = false, className, colSpan }: TableCellProps) => (
  <td
    colSpan={colSpan}
    className={cn(
      "px-4 py-3 text-sm text-ui-text",
      align === "right" ? "text-right tabular-nums" : "text-left",
      mono && "font-mono text-xs text-ui-muted",
      className,
    )}
  >
    {children}
  </td>
);
