import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Inbox } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "@/api/client";
import {
  approveSettlementBatch,
  bulkApproveSettlements,
  downloadSettlementCsv,
  fetchPendingSettlements,
  fetchSettlementBatch,
  fetchSettlementBatches,
  fetchSettlementStats,
  type SettlementBatch,
} from "@/api/settlements";
import { useAuth } from "@/auth/store";
import {
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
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
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 20;

/** The settlement service reports naira only; batches carry no currency field. */
const CURRENCY = "NGN";

const Stat = ({ label, value, hint }: { label: string; value: string | number; hint?: string }) => (
  <Card className="p-4">
    <p className="text-xs text-ui-muted">{label}</p>
    <p className="mt-1 text-lg font-semibold tabular-nums text-ui-text">{value}</p>
    {hint ? <p className="mt-0.5 text-xs text-ui-muted">{hint}</p> : null}
  </Card>
);

export const Settlements = () => {
  const user = useAuth((state) => state.user);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const store = searchParams.get("store") ?? "";
  const status = searchParams.get("status") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const selected = searchParams.get("batch");

  const [checked, setChecked] = useState<string[]>([]);
  const [approving, setApproving] = useState<SettlementBatch | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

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

  const stats = useQuery({ queryKey: ["settlements", "stats"], queryFn: fetchSettlementStats });
  const pending = useQuery({ queryKey: ["settlements", "pending"], queryFn: fetchPendingSettlements });
  const batches = useQuery({
    queryKey: ["settlements", "list", page, store, status],
    queryFn: () =>
      fetchSettlementBatches({
        page,
        limit: PAGE_SIZE,
        storeId: store || undefined,
        status: status || undefined,
      }),
    placeholderData: keepPreviousData,
  });
  const detail = useQuery({
    queryKey: ["settlement", selected],
    queryFn: () => fetchSettlementBatch(selected as string),
    enabled: Boolean(selected),
  });

  const approvedBy = user?.email ?? user?.id ?? "admin";
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["settlements"] });
    setChecked([]);
  };

  const approve = useMutation({
    mutationFn: (batchId: string) => approveSettlementBatch(batchId, approvedBy),
    onSuccess: () => {
      toast.success("Settlement approved");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const bulk = useMutation({
    mutationFn: () => bulkApproveSettlements(checked, approvedBy),
    onSuccess: (result) => {
      toast.success(`${result.length} batch${result.length === 1 ? "" : "es"} approved`);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const pendingRows = pending.data ?? [];
  const batchRows = batches.data?.batches ?? [];
  const allChecked = pendingRows.length > 0 && checked.length === pendingRows.length;
  const bulkTotal = pendingRows
    .filter((batch) => checked.includes(batch.id))
    .reduce((sum, batch) => sum + batch.totalPaidOut, 0);

  const toggleAll = (next: boolean) => setChecked(next ? pendingRows.map((batch) => batch.id) : []);

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Settlements"
        description="Approve payouts to stores, then export the order-level CSV for the accounts team."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.isPending ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-2 h-6 w-32" />
            </Card>
          ))
        ) : stats.isError ? (
          <Card className="p-4 sm:col-span-2 xl:col-span-4">
            <ErrorState message={errorMessage(stats.error)} onRetry={() => void stats.refetch()} />
          </Card>
        ) : (
          <>
            <Stat label="Pending batches" value={formatNumber(stats.data?.pendingCount ?? 0)} />
            <Stat
              label="Pending amount"
              value={formatMoney(stats.data?.totalPendingAmount ?? 0, CURRENCY)}
            />
            <Stat label="Completed batches" value={formatNumber(stats.data?.completedCount ?? 0)} />
            <Stat
              label="Completed amount"
              value={formatMoney(stats.data?.totalCompletedAmount ?? 0, CURRENCY)}
            />
          </>
        )}
      </div>

      <Card>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ui-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ui-text">Waiting for approval</h2>
            <p className="mt-0.5 text-xs text-ui-muted">
              {pendingRows.length} {pendingRows.length === 1 ? "batch" : "batches"}, oldest first.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={checked.length === 0}
            onClick={() => setBulkOpen(true)}
          >
            Approve selected{checked.length > 0 ? ` (${checked.length})` : ""}
          </Button>
        </header>

        {pending.isPending ? (
          <TableSkeleton rows={4} cols={6} />
        ) : pending.isError ? (
          <ErrorState message={errorMessage(pending.error)} onRetry={() => void pending.refetch()} />
        ) : pendingRows.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Nothing to approve"
            description="Every batch has been approved."
          />
        ) : (
          <Table minWidth="860px">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="w-10">
                  <Checkbox
                    aria-label="Select all pending batches"
                    checked={allChecked}
                    onChange={(event) => toggleAll(event.target.checked)}
                  />
                </TableHeaderCell>
                <TableHeaderCell>Batch</TableHeaderCell>
                <TableHeaderCell>Store</TableHeaderCell>
                <TableHeaderCell align="right">Paid out</TableHeaderCell>
                <TableHeaderCell align="right">Fee</TableHeaderCell>
                <TableHeaderCell>Created</TableHeaderCell>
                <TableHeaderCell align="right">
                  <span className="sr-only">Actions</span>
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingRows.map((batch) => (
                <TableRow key={batch.id} selected={checked.includes(batch.id)}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select batch ${batch.id.slice(0, 8)}`}
                      checked={checked.includes(batch.id)}
                      onChange={(event) =>
                        setChecked((current) =>
                          event.target.checked
                            ? [...current, batch.id]
                            : current.filter((id) => id !== batch.id),
                        )
                      }
                    />
                  </TableCell>
                  <TableCell mono>{batch.id.slice(0, 10)}</TableCell>
                  <TableCell>
                    <Link
                      to={`/merchants/${batch.storeId}`}
                      className="rounded-control font-mono text-xs text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                    >
                      {batch.storeId.slice(0, 10)}
                    </Link>
                  </TableCell>
                  <TableCell align="right">{formatMoney(batch.totalPaidOut, CURRENCY)}</TableCell>
                  <TableCell align="right">{formatMoney(batch.feeCollected, CURRENCY)}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                    {formatDateTime(batch.createdAt)}
                  </TableCell>
                  <TableCell align="right">
                    <Button variant="secondary" size="sm" onClick={() => setApproving(batch)}>
                      Approve
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Card>
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-ui-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ui-text">All batches</h2>
            <p className="mt-0.5 text-xs text-ui-muted">Newest first, every status.</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Store id">
              <SearchInput
                label="Filter batches by store id"
                placeholder="Any store"
                value={store}
                onCommit={(next) => setParams({ store: next || null })}
              />
            </Field>
            <Field label="Status">
              <Select value={status} onChange={(event) => setParams({ status: event.target.value || null })}>
                <option value="">Any status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </Select>
            </Field>
          </div>
        </header>

        {batches.isPending ? (
          <TableSkeleton rows={6} cols={6} />
        ) : batches.isError ? (
          <ErrorState message={errorMessage(batches.error)} onRetry={() => void batches.refetch()} />
        ) : batchRows.length === 0 ? (
          <EmptyState
            title={store || status ? "No batches matched" : "No batches yet"}
            description={
              store || status
                ? "Try another store id, or choose any status."
                : "Batches appear here once orders are grouped for payout."
            }
            action={
              store || status ? (
                <Button variant="secondary" size="sm" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn("transition-opacity", batches.isPlaceholderData && "opacity-60")}>
            <Table minWidth="940px">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Batch</TableHeaderCell>
                  <TableHeaderCell>Store</TableHeaderCell>
                  <TableHeaderCell align="right">Paid out</TableHeaderCell>
                  <TableHeaderCell align="right">Fee</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Created</TableHeaderCell>
                  <TableHeaderCell align="right">
                    <span className="sr-only">Actions</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {batchRows.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell mono>{batch.id.slice(0, 10)}</TableCell>
                    <TableCell>
                      <Link
                        to={`/merchants/${batch.storeId}`}
                        className="rounded-control font-mono text-xs text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                      >
                        {batch.storeId.slice(0, 10)}
                      </Link>
                    </TableCell>
                    <TableCell align="right">{formatMoney(batch.totalPaidOut, CURRENCY)}</TableCell>
                    <TableCell align="right">{formatMoney(batch.feeCollected, CURRENCY)}</TableCell>
                    <TableCell>
                      <StatusChip status={batch.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                      {formatDateTime(batch.createdAt)}
                    </TableCell>
                    <TableCell align="right">
                      <span className="inline-flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setParams({ batch: batch.id })}>
                          View
                        </Button>
                        <IconButton
                          label={`Download CSV for batch ${batch.id.slice(0, 8)}`}
                          icon={Download}
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void downloadSettlementCsv(batch.id).catch((error) =>
                              toast.error(errorMessage(error)),
                            )
                          }
                        />
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {batches.data?.pagination && batchRows.length > 0 ? (
          <Pagination
            label="Batches"
            page={batches.data.pagination.currentPage}
            totalPages={batches.data.pagination.totalPages}
            total={batches.data.pagination.total}
            limit={PAGE_SIZE}
            onChange={(next) => setParams({ page: String(next) })}
          />
        ) : null}
      </Card>

      <ConfirmDialog
        open={Boolean(approving)}
        title={approving ? `Approve batch ${approving.id.slice(0, 8)}?` : "Approve batch?"}
        description={
          approving
            ? `This releases ${formatMoney(approving.totalPaidOut, CURRENCY)} to the store, minus the ${formatMoney(
                approving.feeCollected,
                CURRENCY,
              )} platform fee. You cannot undo it.`
            : ""
        }
        confirmLabel="Approve batch"
        tone="default"
        loading={approve.isPending}
        onConfirm={() => {
          if (approving) approve.mutate(approving.id, { onSuccess: () => setApproving(null) });
        }}
        onClose={() => setApproving(null)}
      />

      <ConfirmDialog
        open={bulkOpen}
        title={`Approve ${checked.length} ${checked.length === 1 ? "batch" : "batches"}?`}
        description={`This releases ${formatMoney(bulkTotal, CURRENCY)} in total. You cannot undo it.`}
        confirmLabel="Approve batches"
        tone="default"
        loading={bulk.isPending}
        onConfirm={() => bulk.mutate(undefined, { onSuccess: () => setBulkOpen(false) })}
        onClose={() => setBulkOpen(false)}
      />

      <Dialog
        open={Boolean(selected)}
        onClose={() => setParams({ batch: null })}
        title={selected ? `Batch ${selected.slice(0, 10)}` : "Batch"}
        description={
          detail.data
            ? `${detail.data.orders?.length ?? 0} orders · ${formatMoney(detail.data.totalPaidOut, CURRENCY)} paid out`
            : undefined
        }
        size="lg"
      >
        {detail.isPending ? (
          <TableSkeleton rows={4} cols={5} />
        ) : detail.isError ? (
          <ErrorState message={errorMessage(detail.error)} onRetry={() => void detail.refetch()} />
        ) : (detail.data?.orders?.length ?? 0) === 0 ? (
          <EmptyState title="No orders in this batch" description="This batch has no order rows." />
        ) : (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ui-border text-xs text-ui-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Order</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Customer</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Total</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Fee</th>
                  <th scope="col" className="py-2 text-right font-medium">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-border">
                {detail.data?.orders?.map((order) => (
                  <tr key={order.id}>
                    <td className="py-2 pr-3 tabular-nums">#{order.id}</td>
                    <td className="max-w-40 truncate py-2 pr-3 text-ui-muted">
                      {order.customer?.email ?? order.customer?.name ?? "—"}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatMoney(order.grandTotal, CURRENCY)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatMoney(order.platformFee, CURRENCY)}
                    </td>
                    <td className="py-2 text-right tabular-nums">{formatMoney(order.netAmount, CURRENCY)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 border-t border-ui-border pt-3 text-xs text-ui-muted">
              {detail.data ? `${statusLabel(detail.data.status)} · created ${formatDateTime(detail.data.createdAt)}` : null}
            </p>
          </>
        )}
      </Dialog>
    </div>
  );
};
