import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { fetchAdminOrder, fetchAdminOrders, orderRef, type AdminOrder } from "@/api/ops";
import { fetchAdminPayments, PAYMENT_METHODS, PAYMENT_STATUSES, type AdminPayment } from "@/api/payments";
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
  Segmented,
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
import { OrderProducts } from "@/components/OrderProducts";
import { cn } from "@/lib/cn";
import { formatDateTime, formatMoney } from "@/lib/format";

/* -------------------------------------------------------------------------- */
/* Vocabulary (from the order service swagger)                                */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE = 25;

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_FULFILLMENT",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED",
  "ON_HOLD",
] as const;

type SortBy = "createdAt" | "totalAmount" | "updatedAt";

const humanize = (value: string) =>
  value.replace(/_/g, " ").toLowerCase().replace(/^./, (letter) => letter.toUpperCase());

/** A date input gives a day. The API needs the first and last moment of the range. */
const startOfDay = (day: string) =>
  day ? new Date(`${day}T00:00:00.000`).toISOString() : undefined;
const endOfDay = (day: string) => (day ? new Date(`${day}T23:59:59.999`).toISOString() : undefined);

const customerName = (order: AdminOrder) =>
  [order.customer?.firstName, order.customer?.lastName].filter(Boolean).join(" ") || order.customer?.email || "Guest";

/** Page total, with the lines for the pages before this one. */
const resultSummary = (pagination: { total?: number; totalPages?: number; currentPage?: number } | null | undefined, rows: { grandTotal: number; currency?: string }[], label: string) => {
  const pageTotal = rows.reduce((sum, row) => sum + Number(row.grandTotal ?? 0), 0);
  const currency = rows[0]?.currency ?? "NGN";
  const total = pagination?.total;
  const pages = pagination?.totalPages;
  const current = pagination?.currentPage ?? 1;
  const before = (current - 1) * PAGE_SIZE;
  const part = total !== undefined && pages !== undefined && rows.length > 0
    ? ` Showing ${before + 1}–${Math.min(before + rows.length, total)} of ${total} · page ${current} of ${pages}`
    : "";
  return `${label} on this page: ${formatMoney(pageTotal, currency)}.${part}`;
};

/* -------------------------------------------------------------------------- */
/* Small parts                                                                */
/* -------------------------------------------------------------------------- */

const Def = ({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) => (
  <div className="min-w-0">
    <dt className="text-xs text-ui-muted">{label}</dt>
    <dd className={cn("mt-0.5 break-words text-sm text-ui-text", mono && "font-mono text-xs")}>{children}</dd>
  </div>
);

/** Text field that writes to the URL after a short pause, not on every key. */
const DebouncedInput = ({
  value,
  onCommit,
  ...props
}: { value: string; onCommit: (next: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) => {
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
    const timer = window.setTimeout(() => commit.current(draft.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  return <Input {...props} value={draft} onChange={(event) => setDraft(event.target.value)} />;
};

/* -------------------------------------------------------------------------- */
/* Orders                                                                     */
/* -------------------------------------------------------------------------- */

export const Orders = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get("tab") === "paid" ? "paid" : "orders";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const store = searchParams.get("store") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const sortBy = (searchParams.get("sort") as SortBy | null) ?? "createdAt";
  const dir = searchParams.get("dir") === "asc" ? "asc" : "desc";
  const method = searchParams.get("method") ?? "";
  // Paid orders are the default view of their tab.
  const paidStatus = searchParams.get("payment") ?? "PAID";

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [payment, setPayment] = useState<AdminPayment | null>(null);
  const requestedOrder = searchParams.get("order") ?? "";

  const paymentOrderDetail = useQuery({
    queryKey: ["order-detail", payment?.orderId],
    queryFn: () => fetchAdminOrder(String(payment?.orderId)),
    enabled: Boolean(payment),
  });

  const setParams = (changes: Record<string, string | null>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (!value) next.delete(key);
          else next.set(key, value);
        }
        const resetsPage = Object.keys(changes).some((key) => key !== "order");
        if (resetsPage && !("page" in changes)) next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const orders = useQuery({
    queryKey: ["orders", page, q, status, store, from, to, sortBy, dir],
    queryFn: () =>
      fetchAdminOrders({
        page,
        limit: PAGE_SIZE,
        search: q || undefined,
        status: status || undefined,
        storeId: store || undefined,
        startDate: startOfDay(from),
        endDate: endOfDay(to),
        sortBy,
        sortOrder: dir,
      }),
    enabled: tab === "orders",
    placeholderData: keepPreviousData,
  });

  const paid = useQuery({
    queryKey: ["orders", "paid", page, q, store, from, to, method, paidStatus],
    queryFn: () =>
      fetchAdminPayments({
        page,
        limit: PAGE_SIZE,
        search: q || undefined,
        storeId: store || undefined,
        provider: method || undefined,
        status: paidStatus || undefined,
        startDate: startOfDay(from),
        endDate: endOfDay(to),
      }),
    enabled: tab === "paid",
    placeholderData: keepPreviousData,
  });

  const changeSort = (key: SortBy) => {
    setParams({ sort: key, dir: sortBy === key && dir === "desc" ? "asc" : "desc" });
  };

  const hasFilters =
    Boolean(q || store || from || to) ||
    (tab === "orders" ? Boolean(status) : Boolean(method) || paidStatus !== "PAID");

  const clearFilters = () => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams();
        const keep = previous.get("tab");
        if (keep) next.set("tab", keep);
        return next;
      },
      { replace: true },
    );
  };

  const orderRows = orders.data?.orders ?? [];
  const paymentRows = paid.data?.payments ?? [];
  const ordersPageTotal = resultSummary(orders.data?.pagination, orderRows, "Orders total");
  const paidPageTotal = resultSummary(
    paid.data?.pagination,
    paymentRows.map((row) => ({ grandTotal: row.order.grandTotal, currency: row.order.currency })),
    "Paid orders total",
  );

  // A link can open one order (`?order=<id>`). The row comes from the list when it is on this page.
  const linkedOrder = requestedOrder
    ? orderRows.find((row) => String(row.uuid ?? row.id) === requestedOrder) ?? null
    : null;
  const openOrderRow = order ?? linkedOrder;

  // The list row has no product names. Fetch the full order when one opens.
  const orderDetail = useQuery({
    queryKey: ["order-detail", openOrderRow?.uuid ?? openOrderRow?.id ?? requestedOrder],
    queryFn: () => fetchAdminOrder(String(openOrderRow?.uuid ?? openOrderRow?.id ?? requestedOrder)),
    enabled: Boolean(openOrderRow || requestedOrder),
  });

  // Prefer the fetched order. Fall back to the list row if the call fails.
  const openOrder: AdminOrder | null = orderDetail.data ?? openOrderRow;

  const closeOrder = () => {
    setOrder(null);
    if (requestedOrder) setParams({ order: null });
  };

  const openOrderByRow = (row: AdminOrder) => {
    setOrder(row);
    setParams({ order: String(row.uuid ?? row.id) });
  };

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Orders"
        description="Every order on the platform. Filter by store, status or dates, then open one to see its details."
      />

      <Segmented
        label="Order view"
        value={tab}
        onChange={(value) =>
          setParams({
            tab: value === "paid" ? "paid" : null,
            page: null,
            status: null,
            payment: null,
            method: null,
          })
        }
        options={[
          { value: "orders", label: "All orders" },
          { value: "paid", label: "Paid orders" },
        ]}
      />

      <Card className="p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Field label="Search" className="xl:col-span-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-muted"
                aria-hidden
              />
              <DebouncedInput
                className="pl-9"
                placeholder="Order number, customer or reference"
                value={q}
                onCommit={(next) => setParams({ q: next || null })}
              />
            </div>
          </Field>

          <Field label="Store id">
            <DebouncedInput
              placeholder="Any store"
              value={store}
              onCommit={(next) => setParams({ store: next || null })}
            />
          </Field>

          {tab === "orders" ? (
            <Field label="Order status">
              <Select value={status} onChange={(event) => setParams({ status: event.target.value || null })}>
                <option value="">Any status</option>
                {ORDER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <>
              <Field label="Payment method">
                <Select value={method} onChange={(event) => setParams({ method: event.target.value || null })}>
                  <option value="">Any method</option>
                  {PAYMENT_METHODS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Payment status">
                <Select value={paidStatus} onChange={(event) => setParams({ payment: event.target.value || null })}>
                  <option value="">Any status</option>
                  {PAYMENT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {humanize(value)}
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          )}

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

        {hasFilters ? (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-ui-border pt-3">
            <p className="text-xs text-ui-muted">Filters apply to the whole list, not just this page.</p>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : null}
      </Card>

      <Card className="overflow-hidden">
        {tab === "orders" ? (
          <>
            <p className="border-b border-ui-border px-4 py-3 text-xs text-ui-muted" aria-live="polite">
              {orders.data ? ordersPageTotal : "Loading orders…"}
            </p>
            {orders.isPending ? (
              <TableSkeleton rows={8} cols={7} />
            ) : orders.isError ? (
              <ErrorState message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} />
            ) : orderRows.length === 0 ? (
              <EmptyState
                title="No orders matched"
                description="Try a wider date range, another status, or clear the filters."
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className={cn("transition-opacity", orders.isPlaceholderData && "opacity-60")}>
                <Table minWidth="900px">
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Order</TableHeaderCell>
                      <TableHeaderCell>Store</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell
                        align="right"
                        sort={sortBy === "totalAmount" ? dir : undefined}
                        onSort={() => changeSort("totalAmount")}
                      >
                        Total
                      </TableHeaderCell>
                      <TableHeaderCell>Payment</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell
                        sort={sortBy === "createdAt" ? dir : undefined}
                        onSort={() => changeSort("createdAt")}
                      >
                        Placed
                      </TableHeaderCell>
                      <TableHeaderCell align="right">
                        <span className="sr-only">Actions</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {orderRows.map((row) => (
                      <TableRow key={row.uuid ?? String(row.id)}>
                        <TableCell mono>
                          <button
                            type="button"
                            onClick={() => openOrderByRow(row)}
                            aria-label={`View order ${orderRef(row)}`}
                            className="rounded-control font-medium text-ui-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                          >
                            #{orderRef(row)}
                          </button>
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/merchants/${row.storeId}`}
                            className="rounded-control font-mono text-xs text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                          >
                            {row.storeId.slice(0, 10)}
                          </Link>
                        </TableCell>
                        <TableCell className="max-w-56 truncate">
                          <span className="block truncate">{customerName(row)}</span>
                          {row.customer?.email ? <span className="block truncate text-xs text-ui-muted">{row.customer.email}</span> : null}
                        </TableCell>
                        <TableCell align="right">{formatMoney(row.grandTotal, row.currency ?? "NGN")}</TableCell>
                        <TableCell>
                          <StatusChip status={row.paymentStatus} />
                        </TableCell>
                        <TableCell>
                          <StatusChip status={row.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                          {formatDateTime(row.createdAt)}
                        </TableCell>
                        <TableCell align="right">
                          <Button variant="secondary" size="sm" onClick={() => openOrderByRow(row)} aria-label={`View order ${orderRef(row)}`}>
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {orders.data?.pagination ? (
              <Pagination
                label="Orders"
                page={orders.data.pagination.currentPage}
                totalPages={orders.data.pagination.totalPages}
                total={orders.data.pagination.total}
                limit={PAGE_SIZE}
                onChange={(next) => setParams({ page: String(next) })}
              />
            ) : null}
          </>
        ) : (
          <>
            <p className="border-b border-ui-border px-4 py-3 text-xs text-ui-muted" aria-live="polite">
              {paid.data ? paidPageTotal : "Loading paid orders…"}
            </p>
            {paid.isPending ? (
              <TableSkeleton rows={8} cols={7} />
            ) : paid.isError ? (
              <ErrorState message={errorMessage(paid.error)} onRetry={() => void paid.refetch()} />
            ) : paymentRows.length === 0 ? (
              <EmptyState
                title="No payments matched"
                description="Set a date range, choose another method, or clear the filters."
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className={cn("transition-opacity", paid.isPlaceholderData && "opacity-60")}>
                <Table minWidth="1000px">
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Reference</TableHeaderCell>
                      <TableHeaderCell>Order</TableHeaderCell>
                      <TableHeaderCell>Store</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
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
                    {paymentRows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell mono>
                          {row.reference ?? row.transactionId ?? row.externalTransactionReference ?? row.id.slice(0, 10)}
                        </TableCell>
                        <TableCell>#{row.orderId}</TableCell>
                        <TableCell>
                          <Link
                            to={`/merchants/${row.order.storeId}`}
                            className="rounded-control font-mono text-xs text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                          >
                            {row.order.storeId.slice(0, 10)}
                          </Link>
                        </TableCell>
                        <TableCell className="max-w-56 truncate">
                          {row.order.customer?.email ?? row.order.customer?.name ?? "Guest"}
                        </TableCell>
                        <TableCell>{row.provider ?? row.method}</TableCell>
                        <TableCell>
                          <StatusChip status={row.status} />
                        </TableCell>
                        <TableCell align="right">
                          {formatMoney(row.order.grandTotal, row.order.currency)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-ui-muted">
                          {formatDateTime(row.paidAt ?? row.order.createdAt)}
                        </TableCell>
                        <TableCell align="right">
                          <Button variant="secondary" size="sm" onClick={() => setPayment(row)}>
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {paid.data?.pagination ? (
              <Pagination
                label="Payments"
                page={paid.data.pagination.currentPage}
                totalPages={paid.data.pagination.totalPages}
                total={paid.data.pagination.total}
                limit={PAGE_SIZE}
                onChange={(next) => setParams({ page: String(next) })}
              />
            ) : null}
          </>
        )}
      </Card>

      {/* Order detail. The full order fetch adds the products; the list row is the fallback. */}
      <Dialog
        open={Boolean(openOrderRow || requestedOrder)}
        onClose={closeOrder}
        title={openOrder ? `Order #${orderRef(openOrder)}` : "Order"}
        description={openOrder ? `Store ${openOrder.storeId}` : undefined}
        size="xl"
      >
        {openOrder ? (
          <>
            <dl className="grid gap-4 rounded-card border border-ui-border bg-ui-bg p-4 sm:grid-cols-2">
              <Def label="Order status">
                <StatusChip status={openOrder.status} />
              </Def>
              <Def label="Payment status">
                <StatusChip status={openOrder.paymentStatus} />
              </Def>
              <Def label="Customer">{customerName(openOrder)}</Def>
              <Def label="Customer email">{openOrder.customer?.email ?? "—"}</Def>
              <Def label="Total">{formatMoney(openOrder.grandTotal, openOrder.currency ?? "NGN")}</Def>
              <Def label="Placed">{formatDateTime(openOrder.createdAt)}</Def>
              <Def label="Items">
                {openOrder.items?.length
                  ? `${openOrder.items.length} lines, ${openOrder.items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0)} units`
                  : "—"}
              </Def>
              <Def label="Payment method">{openOrder.payment?.provider ?? "—"}</Def>
              <Def label="Payment reference" mono>
                {openOrder.payment?.reference ?? "—"}
              </Def>
              <Def label="Transaction id" mono>
                {openOrder.payment?.transactionId ?? "—"}
              </Def>
              <Def label="Store">
                <Link
                  to={`/merchants/${openOrder.storeId}`}
                  className="rounded-control text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                >
                  Open merchant page
                </Link>
              </Def>
              <Def label="Order id" mono>
                {openOrder.uuid ?? String(openOrder.id ?? "—")}
              </Def>
            </dl>
            <OrderProducts order={openOrder} loading={orderDetail.isPending} />
            {orderDetail.isError ? (
              <p className="mt-4 border-t border-ui-border pt-3 text-xs text-ui-muted">
                The full order could not be loaded. This shows the fields the order list returns.
              </p>
            ) : !openOrder.items?.length && !orderDetail.isPending ? (
              <p className="mt-4 border-t border-ui-border pt-3 text-xs text-ui-muted">
                This order has no product lines in the data the API returns. Ask the order service team for an admin order detail endpoint if you need the products here.
              </p>
            ) : null}
          </>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(payment)}
        onClose={() => setPayment(null)}
        title="Payment"
        description={payment ? `Order #${payment.orderId}` : undefined}
        size="xl"
      >
        {payment ? (
          <>
            <dl className="grid gap-4 rounded-card border border-ui-border bg-ui-bg p-4 sm:grid-cols-2">
              <Def label="Reference" mono>
                {payment.reference ?? payment.transactionId ?? "—"}
              </Def>
              <Def label="Status">
                <StatusChip status={payment.status} />
              </Def>
              <Def label="Method">{payment.provider ?? payment.method}</Def>
              <Def label="Amount">{formatMoney(payment.order.grandTotal, payment.order.currency)}</Def>
              <Def label="Customer">{payment.order.customer?.email ?? payment.order.customer?.name ?? "Guest"}</Def>
              <Def label="Store">
                <Link
                  to={`/merchants/${payment.order.storeId}`}
                  className="rounded-control text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent"
                >
                  {payment.order.storeId.slice(0, 12)}
                </Link>
              </Def>
              <Def label="Paid at">{payment.paidAt ? formatDateTime(payment.paidAt) : "—"}</Def>
              <Def label="Verified at">{payment.verifiedAt ? formatDateTime(payment.verifiedAt) : "—"}</Def>
              <Def label="Settlement">
                {payment.order.settlementBatch
                  ? `${humanize(payment.order.settlementBatch.status)} · ${payment.order.settlementBatch.id.slice(0, 10)}`
                  : payment.order.settlementStatus}
              </Def>
              <Def label="Failure reason">{payment.failureReason ?? "—"}</Def>
            </dl>
            {paymentOrderDetail.data ? (
              <OrderProducts order={paymentOrderDetail.data} loading={paymentOrderDetail.isPending} />
            ) : paymentOrderDetail.isPending ? (
              <div className="mt-6 border-t border-ui-border pt-4" aria-busy="true">
                <p className="text-sm font-medium text-ui-text">Products ordered</p>
                <TableSkeleton rows={2} cols={4} />
              </div>
            ) : null}
          </>
        ) : null}
      </Dialog>
    </div>
  );
};
