import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Ban, CheckCircle2, Info, RefreshCw, Store, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { searchStores } from "@/api/merchants";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  Pagination,
  SearchInput,
  Segmented,
  Skeleton,
  StatusChip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableSkeleton,
} from "@/components/primitives";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber, initials } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 20;

type SortKey = "name" | "createdAt";
type StatusFilter = "" | "ACTIVE" | "SUSPENDED";

const STATUS_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "", label: "All stores" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
];

const sortValue = (store: { name: string; createdAt: string }, key: SortKey) => {
  if (key === "name") return store.name ?? "";
  return new Date(store.createdAt).getTime() || 0;
};

/** Compact summary card, the same shape as the Home dashboard tiles. */
const SummaryTile = ({
  icon: Icon,
  label,
  value,
  hint,
  tone = "brand",
  loading,
  failed,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
  tone?: "brand" | "danger" | "neutral";
  loading: boolean;
  failed: boolean;
}) => (
  <Card className="flex items-start gap-4 p-5">
    <span
      aria-hidden
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-card",
        tone === "brand" && "bg-ui-success-tint text-ui-action",
        tone === "danger" && "bg-ui-danger-tint text-ui-danger-text",
        tone === "neutral" && "bg-ui-bg text-ui-muted",
      )}
    >
      <Icon className="h-5 w-5" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-sm text-ui-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-20" />
      ) : failed ? (
        <p className="mt-1 text-sm text-ui-danger-text">Couldn&apos;t load</p>
      ) : (
        <p className="mt-0.5 text-page font-semibold tabular-nums text-ui-text">{value}</p>
      )}
      {!loading && !failed ? <p className="mt-0.5 text-xs text-ui-muted">{hint}</p> : null}
    </div>
  </Card>
);

export const Merchants = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const sortKey: SortKey = searchParams.get("sort") === "name" ? "name" : "createdAt";
  const dir = searchParams.get("dir") === "asc" ? "asc" : "desc";

  const setParams = (changes: Record<string, string | null>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (!value) next.delete(key);
          else next.set(key, value);
        }
        if (!("page" in changes)) next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const query = useQuery({
    queryKey: ["merchants", page, q, status],
    queryFn: () =>
      searchStores({
        page,
        limit: PAGE_SIZE,
        search: q || undefined,
        status: status || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const stores = query.data?.stores ?? [];
  const pagination = query.data?.pagination;
  const hasFilters = Boolean(q || status);
  const statusFilter: StatusFilter = status === "ACTIVE" || status === "SUSPENDED" ? status : "";

  // The stores endpoint has no sort parameter, so the order holds for this page.
  const rows = useMemo(() => {
    const direction = dir === "asc" ? 1 : -1;
    return [...stores].sort((a, b) => {
      const left = sortValue(a, sortKey);
      const right = sortValue(b, sortKey);
      if (typeof left === "string" && typeof right === "string") {
        return left.localeCompare(right, undefined, { sensitivity: "base" }) * direction;
      }
      return (Number(left) - Number(right)) * direction;
    });
  }, [stores, sortKey, dir]);

  const changeSort = (key: SortKey) => {
    // Names read best A to Z; new stores read best newest first.
    const nextDir = sortKey === key ? (dir === "asc" ? "desc" : "asc") : key === "name" ? "asc" : "desc";
    setParams({ sort: key, dir: nextDir });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const totalStores = pagination?.total ?? pagination?.totalStores;
  const activeHere = stores.filter((store) => store.status?.toUpperCase() === "ACTIVE").length;
  const suspendedHere = stores.filter((store) => store.status?.toUpperCase() === "SUSPENDED").length;
  const summaryLoading = query.isPending;
  const summaryFailed = query.isError;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Merchants"
        description="Every store on Nile. Search or filter the list, then open a store to follow its activity."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        }
      />

      <section aria-label="Store summary" className="grid gap-4 sm:grid-cols-3">
        <SummaryTile
          icon={Store}
          label={hasFilters ? "Stores matched" : "Total stores"}
          value={totalStores !== undefined ? formatNumber(totalStores) : "—"}
          hint={hasFilters ? "With the current filters" : "Registered on Nile"}
          loading={summaryLoading}
          failed={summaryFailed}
        />
        <SummaryTile
          icon={CheckCircle2}
          label="Active"
          value={formatNumber(activeHere)}
          hint={`On this page of ${stores.length}`}
          loading={summaryLoading}
          failed={summaryFailed}
        />
        <SummaryTile
          icon={Ban}
          label="Suspended"
          value={formatNumber(suspendedHere)}
          hint={`On this page of ${stores.length}`}
          tone={suspendedHere > 0 ? "danger" : "neutral"}
          loading={summaryLoading}
          failed={summaryFailed}
        />
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ui-border px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              label="Search stores"
              placeholder="Store name, email or URL"
              value={q}
              onCommit={(next) => setParams({ q: next || null })}
              className="w-full sm:max-w-xs"
            />
            <Segmented
              label="Filter by store status"
              value={statusFilter}
              onChange={(next) => setParams({ status: next || null })}
              options={STATUS_OPTIONS}
            />
          </div>
          <Button variant="ghost" size="sm" disabled={!hasFilters} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>

        {query.isPending ? (
          <TableSkeleton rows={8} cols={6} />
        ) : query.isError ? (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Store}
            title={hasFilters ? "No stores matched" : "No stores yet"}
            description={
              hasFilters
                ? "Try a shorter search term, or choose any status."
                : "Stores appear here after a merchant signs up."
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}>
            <Table minWidth="860px">
              <TableHead>
                <TableRow>
                  <TableHeaderCell
                    className="px-3"
                    sort={sortKey === "name" ? dir : undefined}
                    onSort={() => changeSort("name")}
                  >
                    Store
                  </TableHeaderCell>
                  <TableHeaderCell className="px-3">Contact</TableHeaderCell>
                  <TableHeaderCell className="px-3">Status</TableHeaderCell>
                  <TableHeaderCell className="px-3">Plan</TableHeaderCell>
                  <TableHeaderCell
                    className="px-3"
                    sort={sortKey === "createdAt" ? dir : undefined}
                    onSort={() => changeSort("createdAt")}
                  >
                    Created
                  </TableHeaderCell>
                  <TableHeaderCell className="px-3" align="right">
                    <span className="sr-only">Actions</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((store) => {
                  const subscription = store.subscriptions?.[0];
                  return (
                    <TableRow key={store.id}>
                      <TableCell className="px-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-card border border-ui-border bg-ui-bg text-xs font-semibold text-ui-muted">
                            {store.logo ? (
                              <img src={store.logo} alt="" className="h-full w-full object-cover" />
                            ) : (
                              initials(store.name)
                            )}
                          </span>
                          <span className="min-w-0">
                            <Link
                              to={`/merchants/${store.id}`}
                              className="block truncate rounded-control font-medium text-ui-text transition-colors hover:text-ui-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                            >
                              {store.name}
                            </Link>
                            <span className="mt-0.5 block truncate text-xs text-ui-muted">
                              {store.storeUrl}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-44 px-3">
                        <span className="block truncate text-ui-muted" title={store.email ?? undefined}>
                          {store.email ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell className="px-3">
                        <span className="flex flex-wrap gap-1.5">
                          <StatusChip status={store.status} />
                          <StatusChip status={store.storeApproval} />
                        </span>
                      </TableCell>
                      <TableCell className="px-3">
                        <div className="flex flex-col items-start gap-1">
                          {subscription?.plan?.name ? (
                            <span className="inline-flex items-center whitespace-nowrap rounded-full bg-ui-bg px-2.5 py-1 text-xs font-medium leading-none text-ui-text">
                              {subscription.plan.name}
                            </span>
                          ) : (
                            <span className="text-sm text-ui-muted">No plan</span>
                          )}
                          {subscription?.status ? (
                            <span className="text-xs text-ui-muted">{statusLabel(subscription.status)}</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-3 text-sm text-ui-muted">
                        {formatDate(store.createdAt)}
                      </TableCell>
                      <TableCell className="px-3" align="right">
                        <LinkButton
                          to={`/merchants/${store.id}`}
                          variant="secondary"
                          size="sm"
                          aria-label={`Open ${store.name}`}
                        >
                          Open
                        </LinkButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <p className="flex items-center gap-2 border-t border-ui-border px-5 py-2.5 text-xs text-ui-muted">
              <Info className="h-4 w-4 shrink-0" aria-hidden />
              Sort order applies to this page. The stores endpoint has no sort option.
            </p>
          </div>
        )}

        {pagination && rows.length > 0 ? (
          <Pagination
            label="Merchants"
            page={pagination.currentPage}
            totalPages={pagination.totalPages}
            total={pagination.total ?? pagination.totalStores}
            limit={PAGE_SIZE}
            onChange={(next) => setParams({ page: String(next) })}
          />
        ) : null}
      </Card>
    </div>
  );
};
