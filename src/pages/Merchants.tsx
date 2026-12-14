import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Store } from "lucide-react";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { searchStores } from "@/api/merchants";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  LinkButton,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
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
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 20;

type SortKey = "name" | "createdAt";

const sortValue = (store: { name: string; createdAt: string }, key: SortKey) => {
  if (key === "name") return store.name ?? "";
  return new Date(store.createdAt).getTime() || 0;
};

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

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Merchants"
        description="Every store on Nile. Search or filter the list, then open a store to follow its activity."
      />

      <Card className="p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search" className="sm:col-span-2">
            <SearchInput
              label="Search stores"
              placeholder="Store name, email or URL"
              value={q}
              onCommit={(next) => setParams({ q: next || null })}
            />
          </Field>

          <Field label="Store status">
            <Select value={status} onChange={(event) => setParams({ status: event.target.value || null })}>
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </Select>
          </Field>

          <div className="flex items-end">
            <Button
              variant="secondary"
              className="w-full"
              disabled={!hasFilters}
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          </div>
        </div>
      </Card>

      <Card>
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
            <Table minWidth="940px">
              <TableHead>
                <TableRow>
                  <TableHeaderCell
                    sort={sortKey === "name" ? dir : undefined}
                    onSort={() => changeSort("name")}
                  >
                    Store
                  </TableHeaderCell>
                  <TableHeaderCell>Contact</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Plan</TableHeaderCell>
                  <TableHeaderCell
                    sort={sortKey === "createdAt" ? dir : undefined}
                    onSort={() => changeSort("createdAt")}
                  >
                    Created
                  </TableHeaderCell>
                  <TableHeaderCell align="right">
                    <span className="sr-only">Actions</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((store) => (
                  <TableRow key={store.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-card bg-ui-bg text-xs font-semibold text-ui-muted">
                          {store.logo ? (
                            <img src={store.logo} alt="" className="h-full w-full object-cover" />
                          ) : (
                            store.name.slice(0, 2).toUpperCase()
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ui-text">{store.name}</span>
                          <span className="block truncate text-xs text-ui-muted">{store.storeUrl}</span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-56 truncate">{store.email ?? "—"}</TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1">
                        <StatusChip status={store.status} />
                        <StatusChip status={store.storeApproval} />
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm text-ui-text">
                        {store.subscriptions?.[0]?.plan?.name ?? "No plan"}
                      </span>
                      {store.subscriptions?.[0]?.status ? (
                        <span className="block text-xs text-ui-muted">
                          {statusLabel(store.subscriptions[0].status)}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                      {formatDate(store.createdAt)}
                    </TableCell>
                    <TableCell align="right">
                      <LinkButton to={`/merchants/${store.id}`} variant="secondary" size="sm">
                        Open
                      </LinkButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="border-t border-ui-border px-5 py-2 text-xs text-ui-muted">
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
