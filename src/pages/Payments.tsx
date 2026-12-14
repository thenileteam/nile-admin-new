import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import type { ReactNode } from "react";
import { errorMessage } from "@/api/client";
import { fetchAdminPayment, fetchAdminPayments, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/api/payments";
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SkeletonText,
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
import { formatDateTime, formatMoney } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 25;

const startOfDay = (day: string) => (day ? new Date(`${day}T00:00:00.000`).toISOString() : undefined);
const endOfDay = (day: string) => (day ? new Date(`${day}T23:59:59.999`).toISOString() : undefined);

const Def = ({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) => (
  <div className="min-w-0">
    <dt className="text-xs text-ui-muted">{label}</dt>
    <dd className={cn("mt-0.5 break-words text-sm text-ui-text", mono && "break-all font-mono text-xs")}>
      {children}
    </dd>
  </div>
);

export const Payments = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const store = searchParams.get("store") ?? "";
  const method = searchParams.get("method") ?? "";
  const status = searchParams.get("status") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);

  // The id lives in the URL so a traced payment can be shared or reloaded.
  const selected = searchParams.get("payment");

  function setParams(changes: Record<string, string | null>) {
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
  }

  const setSelected = (id: string | null) => setParams({ payment: id });

  const query = useQuery({
    queryKey: ["payments", page, q, store, method, status, from, to],
    queryFn: () =>
      fetchAdminPayments({
        page,
        limit: PAGE_SIZE,
        search: q || undefined,
        storeId: store || undefined,
        provider: method || undefined,
        status: status || undefined,
        startDate: startOfDay(from),
        endDate: endOfDay(to),
      }),
    placeholderData: keepPreviousData,
  });

  const detail = useQuery({
    queryKey: ["payment", selected],
    queryFn: () => fetchAdminPayment(selected as string),
    enabled: Boolean(selected),
  });

  const payments = query.data?.payments ?? [];
  const hasFilters = Boolean(q || store || method || status || from || to);

  const clearFilters = () => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams();
        const keep = previous.get("payment");
        if (keep) next.set("payment", keep);
        return next;
      },
      { replace: true },
    );
  };

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Payments"
        description="Every payment attempt. Search by reference or order, filter by method and date, then open one to trace its settlement."
      />

      <Card className="p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Field label="Search" className="xl:col-span-2">
            <SearchInput
              label="Search payments"
              placeholder="Reference, transaction, order or customer"
              value={q}
              onCommit={(next) => setParams({ q: next || null })}
            />
          </Field>

          <Field label="Store id">
            <SearchInput
              label="Filter by store id"
              placeholder="Any store"
              value={store}
              onCommit={(next) => setParams({ store: next || null })}
            />
          </Field>

          <Field label="Method">
            <Select value={method} onChange={(event) => setParams({ method: event.target.value || null })}>
              <option value="">Any method</option>
              {PAYMENT_METHODS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Status">
            <Select value={status} onChange={(event) => setParams({ status: event.target.value || null })}>
              <option value="">Any status</option>
              {PAYMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabel(value)}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="From">
              <Input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setParams({ from: event.target.value || null })}
              />
            </Field>
            <Field label="Until">
              <Input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setParams({ to: event.target.value || null })}
              />
            </Field>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-ui-border pt-3">
          <p className="text-xs text-ui-muted">
            {query.data?.pagination
              ? `${query.data.pagination.total?.toLocaleString() ?? "—"} payments match these filters.`
              : "Filters apply to the whole list."}
          </p>
          <Button variant="ghost" size="sm" disabled={!hasFilters} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </Card>

      <Card>
        {query.isPending ? (
          <TableSkeleton rows={8} cols={7} />
        ) : query.isError ? (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : payments.length === 0 ? (
          <EmptyState
            title={hasFilters ? "No payments matched" : "No payments yet"}
            description={
              hasFilters
                ? "Try another reference, a wider date range, or clear a filter."
                : "Payments appear here when a customer pays for an order."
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
            <Table minWidth="980px">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Reference</TableHeaderCell>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Store</TableHeaderCell>
                  <TableHeaderCell>Method</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell align="right">Amount</TableHeaderCell>
                  <TableHeaderCell>Paid</TableHeaderCell>
                  <TableHeaderCell align="right">
                    <span className="sr-only">Actions</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell mono>
                      {payment.reference ?? payment.transactionId ?? payment.externalTransactionReference ?? "—"}
                    </TableCell>
                    <TableCell>#{payment.orderId}</TableCell>
                    <TableCell>
                      <Link
                        to={`/merchants/${payment.order.storeId}`}
                        className="rounded-control font-mono text-xs text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                      >
                        {payment.order.storeId.slice(0, 10)}
                      </Link>
                    </TableCell>
                    <TableCell>{payment.provider ?? payment.method}</TableCell>
                    <TableCell>
                      <StatusChip status={payment.status} />
                    </TableCell>
                    <TableCell align="right">
                      {formatMoney(payment.order.grandTotal, payment.order.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                      {formatDateTime(payment.paidAt ?? payment.order.createdAt)}
                    </TableCell>
                    <TableCell align="right">
                      <Button variant="secondary" size="sm" onClick={() => setSelected(payment.id)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {query.data?.pagination && payments.length > 0 ? (
          <Pagination
            label="Payments"
            page={query.data.pagination.currentPage}
            totalPages={query.data.pagination.totalPages}
            total={query.data.pagination.total}
            limit={PAGE_SIZE}
            onChange={(next) => setParams({ page: String(next) })}
          />
        ) : null}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Payment"
        description={detail.data ? `Order #${detail.data.orderId}` : undefined}
        size="lg"
      >
        {detail.isPending ? (
          <SkeletonText lines={6} />
        ) : detail.isError ? (
          <ErrorState message={errorMessage(detail.error)} onRetry={() => void detail.refetch()} />
        ) : detail.data ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Def label="Status">
              <StatusChip status={detail.data.status} />
            </Def>
            <Def label="Amount">
              {formatMoney(detail.data.order.grandTotal, detail.data.order.currency)}
            </Def>
            <Def label="Reference" mono>
              {detail.data.reference ?? "—"}
            </Def>
            <Def label="Transaction id" mono>
              {detail.data.transactionId ?? detail.data.externalTransactionReference ?? "—"}
            </Def>
            <Def label="Method">{detail.data.provider ?? detail.data.method}</Def>
            <Def label="Order">#{detail.data.orderId}</Def>
            <Def label="Store">
              <Link
                to={`/merchants/${detail.data.order.storeId}`}
                className="rounded-control text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
              >
                Open merchant page
              </Link>
            </Def>
            <Def label="Customer">
              {detail.data.order.customer?.email ?? detail.data.order.customer?.name ?? "Guest"}
            </Def>
            <Def label="Paid at">{detail.data.paidAt ? formatDateTime(detail.data.paidAt) : "—"}</Def>
            <Def label="Verified at">
              {detail.data.verifiedAt ? formatDateTime(detail.data.verifiedAt) : "—"}
            </Def>
            <Def label="Verification attempts">{String(detail.data.verificationAttemptCount ?? 0)}</Def>
            <Def label="Settlement">
              {detail.data.order.settlementBatch
                ? `${statusLabel(detail.data.order.settlementBatch.status)} · ${detail.data.order.settlementBatch.id.slice(0, 10)}`
                : statusLabel(detail.data.order.settlementStatus)}
            </Def>
            <Def label="Failure reason">{detail.data.failureReason ?? "—"}</Def>
            <Def label="Proof document">
              {detail.data.document ? (
                <a
                  href={detail.data.document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-control text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                >
                  Open {detail.data.document.type}
                </a>
              ) : (
                "—"
              )}
            </Def>
          </dl>
        ) : null}
      </Dialog>
    </div>
  );
};
