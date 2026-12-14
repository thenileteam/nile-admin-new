import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  LifeBuoy,
  RefreshCw,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { fetchAdminOrders, fetchSupportTickets } from "@/api/ops";
import {
  fetchOrderAnalytics,
  fetchSubscriptionAnalytics,
  fetchSupportTicketCount,
  fetchUserCount,
  fetchWalletAnalytics,
} from "@/api/overview";
import { fetchPendingSettlements } from "@/api/settlements";
import {
  Button,
  Card,
  LinkButton,
  PageHeader,
  Panel,
  Skeleton,
  EmptyState,
  ErrorState,
} from "@/components/primitives";
import { cn } from "@/lib/cn";
import { formatMoney, formatNumber, formatRelative } from "@/lib/format";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const activeSubscriptions = (statusCounts?: Record<string, number>) =>
  Number(statusCounts?.ACTIVE ?? statusCounts?.active ?? 0);

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

const shortDate = (iso?: string) => {
  if (!iso) return "—";
  const date = parseISO(iso);
  return Number.isNaN(date.getTime()) ? "—" : format(date, "d MMM");
};

/* -------------------------------------------------------------------------- */
/* Blocks                                                                     */
/* -------------------------------------------------------------------------- */

/** A card that states one thing to do, with its own loading, clear and error states. */
const ActionCard = ({
  icon: Icon,
  title,
  count,
  loading,
  failed,
  retry,
  emptyText,
  body,
  linkLabel,
  to,
}: {
  icon: LucideIcon;
  title: string;
  count?: number;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  emptyText: string;
  body: string;
  linkLabel: string;
  to: string;
}) => {
  const clear = !loading && !failed && count === 0;

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-card",
            clear ? "bg-ui-success-tint text-ui-success" : "bg-ui-bg text-ui-muted",
          )}
        >
          {clear ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
        </span>
        <p className="text-xs font-medium text-ui-muted">{title}</p>
      </div>

      {loading ? (
        <>
          <Skeleton className="mt-4 h-7 w-16" />
          <Skeleton className="mt-2 h-3 w-28" />
        </>
      ) : failed ? (
        <div className="mt-4 flex flex-col items-start gap-2">
          <p className="text-sm text-ui-danger-text">Couldn&apos;t load</p>
          <Button variant="secondary" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-3 text-page font-semibold tabular-nums text-ui-text">
            {count === undefined ? "—" : formatNumber(count)}
          </p>
          <p className="mt-1 text-sm text-ui-muted">{clear ? emptyText : body}</p>
          {clear ? null : (
            <Link
              to={to}
              className="mt-auto inline-flex items-center gap-2 self-start rounded-control pt-4 text-sm font-medium text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ui-surface"
            >
              {linkLabel}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </>
      )}
    </Card>
  );
};

/** Headline number with its own states. */
const Metric = ({
  label,
  value,
  hint,
  loading,
  failed,
  retry,
}: {
  label: string;
  value: string;
  hint?: string;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) => (
  <Card className="p-5">
    <p className="text-xs font-medium text-ui-muted">{label}</p>
    {loading ? (
      <Skeleton className="mt-3 h-7 w-28" />
    ) : failed ? (
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-sm text-ui-danger-text">Couldn&apos;t load</p>
        <Button variant="ghost" size="sm" onClick={retry}>
          Retry
        </Button>
      </div>
    ) : (
      <p className="mt-1 text-page font-semibold tabular-nums text-ui-text">{value}</p>
    )}
    {hint && !failed && !loading ? <p className="mt-1 text-xs text-ui-muted">{hint}</p> : null}
  </Card>
);

/** One label/value row that reads its own query. */
const PlatformRow = ({
  label,
  value,
  error,
}: {
  label: string;
  value: string;
  error?: string;
}) => (
  <div className="flex items-center justify-between gap-4 px-5 py-3">
    <dt className="text-sm text-ui-muted">{label}</dt>
    <dd className={cn("text-sm font-medium tabular-nums", error ? "text-ui-danger-text" : "text-ui-text")}>
      {error ?? value}
    </dd>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Home                                                                       */
/* -------------------------------------------------------------------------- */

export const Overview = () => {
  const orders = useQuery({ queryKey: ["overview", "orders"], queryFn: () => fetchOrderAnalytics() });
  const subscriptions = useQuery({ queryKey: ["overview", "subscriptions"], queryFn: fetchSubscriptionAnalytics });
  const wallet = useQuery({ queryKey: ["overview", "wallet"], queryFn: fetchWalletAnalytics });
  const ticketTotal = useQuery({ queryKey: ["overview", "tickets"], queryFn: fetchSupportTicketCount });
  const users = useQuery({ queryKey: ["overview", "users"], queryFn: fetchUserCount });

  // What needs action. Each count asks for one row, so the response stays small.
  const pendingOrders = useQuery({
    queryKey: ["overview", "pending-orders"],
    queryFn: () => fetchAdminOrders({ status: "PENDING", page: 1, limit: 1 }),
  });
  const pendingSettlements = useQuery({
    queryKey: ["overview", "pending-settlements"],
    queryFn: fetchPendingSettlements,
  });
  const openTickets = useQuery({
    queryKey: ["overview", "open-tickets"],
    queryFn: () => fetchSupportTickets({ status: "OPEN", page: 1, limit: 1 }),
  });

  const analytics = orders.data;
  const all = [orders, subscriptions, wallet, ticketTotal, users, pendingOrders, pendingSettlements, openTickets];
  const isRefreshing = all.some((query) => query.isFetching);
  const lastUpdated = Math.max(0, ...all.map((query) => query.dataUpdatedAt ?? 0));
  const refreshAll = () => {
    void Promise.all(all.map((query) => query.refetch()));
  };

  const trend = analytics?.trends?.slice(-14) ?? [];
  const peak = Math.max(1, ...trend.map((point) => Number(point.orders ?? 0)));
  const trendTotal = trend.reduce((sum, point) => sum + Number(point.orders ?? 0), 0);
  const trendAverage = trend.length ? Math.round(trendTotal / trend.length) : 0;
  const paidShare =
    analytics && Number(analytics.absoluteValue) > 0
      ? percent(Number(analytics.grossProcessedValue ?? 0), Number(analytics.absoluteValue))
      : 0;

  const settlementTotal = (pendingSettlements.data ?? []).reduce(
    (sum, batch) => sum + Number(batch.totalPaidOut ?? 0),
    0,
  );
  const pendingSettlementCount = pendingSettlements.data?.length;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        title="Home"
        description="What needs attention first, then how the platform is doing."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} loading={isRefreshing} onClick={refreshAll}>
              Refresh
            </Button>
            <LinkButton to="/orders">Review orders</LinkButton>
          </>
        }
      />

      {/* ------------------------------------------------------------------ */}
      {/* Needs action                                                       */}
      {/* ------------------------------------------------------------------ */}

      <section aria-labelledby="needs-action">
        <h2 id="needs-action" className="mb-4 text-lg font-semibold text-ui-text">
          Needs action
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <ActionCard
            icon={ShoppingCart}
            title="Orders waiting"
            count={pendingOrders.data?.pagination?.total}
            loading={pendingOrders.isPending}
            failed={pendingOrders.isError}
            retry={() => void pendingOrders.refetch()}
            emptyText="Nothing is waiting."
            body="Unconfirmed orders hold up the merchant."
            linkLabel="Open orders"
            to="/orders"
          />

          <ActionCard
            icon={Banknote}
            title="Settlements to approve"
            count={pendingSettlementCount}
            loading={pendingSettlements.isPending}
            failed={pendingSettlements.isError}
            retry={() => void pendingSettlements.refetch()}
            emptyText="Every batch is approved."
            body={`${formatMoney(settlementTotal)} waiting to be paid out.`}
            linkLabel="Open settlements"
            to="/settlements"
          />

          <ActionCard
            icon={LifeBuoy}
            title="Open support tickets"
            count={openTickets.data?.pagination?.total}
            loading={openTickets.isPending}
            failed={openTickets.isError}
            retry={() => void openTickets.refetch()}
            emptyText="No merchant is waiting for a reply."
            body="Merchants are waiting for a reply."
            linkLabel="Open support"
            to="/support"
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Key numbers                                                        */}
      {/* ------------------------------------------------------------------ */}

      <section aria-labelledby="key-numbers">
        <h2 id="key-numbers" className="mb-4 text-lg font-semibold text-ui-text">
          Key numbers
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Total order value"
            value={formatMoney(analytics?.absoluteValue)}
            hint="All orders, all time"
            loading={orders.isPending}
            failed={orders.isError}
            retry={() => void orders.refetch()}
          />
          <Metric
            label="Total orders"
            value={formatNumber(analytics?.totalOrders)}
            hint={`${analytics?.paidOrderRate?.toFixed(1) ?? "—"}% paid`}
            loading={orders.isPending}
            failed={orders.isError}
            retry={() => void orders.refetch()}
          />
          <Metric
            label="Active subscriptions"
            value={formatNumber(activeSubscriptions(subscriptions.data?.statusCounts))}
            hint={`${formatMoney(subscriptions.data?.activeSubscriptionValue ?? 0)} per period`}
            loading={subscriptions.isPending}
            failed={subscriptions.isError}
            retry={() => void subscriptions.refetch()}
          />
          <Metric
            label="Total stores"
            value={formatNumber(subscriptions.data?.totalStores)}
            hint="Registered merchant stores"
            loading={subscriptions.isPending}
            failed={subscriptions.isError}
            retry={() => void subscriptions.refetch()}
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Activity                                                           */}
      {/* ------------------------------------------------------------------ */}

      <section aria-labelledby="activity" className="grid gap-4 lg:grid-cols-3">
        <h2 id="activity" className="sr-only">
          Activity
        </h2>

        <Panel
          className="lg:col-span-2"
          title="Orders, last 14 days"
          description="Orders created each day."
          action={<span className="text-xs text-ui-muted">Daily</span>}
        >
          {orders.isPending ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : orders.isError ? (
            <ErrorState message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} />
          ) : trend.length === 0 ? (
            <EmptyState title="No orders in this period" description="Orders appear here as they arrive." />
          ) : (
            <div className="px-5 pb-5 pt-4">
              <dl className="grid grid-cols-3 gap-3">
                {[
                  { term: "Total", value: formatNumber(trendTotal) },
                  { term: "Daily average", value: formatNumber(trendAverage) },
                  { term: "Peak day", value: formatNumber(peak) },
                ].map((item) => (
                  <div key={item.term}>
                    <dt className="text-xs text-ui-muted">{item.term}</dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-ui-text">{item.value}</dd>
                  </div>
                ))}
              </dl>

              <div
                className="mt-5 flex h-40 items-end gap-1"
                role="img"
                aria-label={`Orders per day for the last ${trend.length} days`}
              >
                {trend.map((point) => {
                  const value = Number(point.orders ?? 0);
                  const height = value === 0 ? 2 : Math.max(4, Math.round((value / peak) * 100));
                  return (
                    <div
                      key={point.date}
                      title={`${shortDate(point.date)}, ${formatNumber(value)} orders`}
                      className="group flex h-full flex-1 items-end"
                    >
                      <span
                        className="w-full rounded-t bg-ui-accent/70 transition-colors group-hover:bg-ui-action"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex justify-between text-xs tabular-nums text-ui-muted">
                <span>{shortDate(trend[0]?.date)}</span>
                <span>{shortDate(trend[Math.floor(trend.length / 2)]?.date)}</span>
                <span>{shortDate(trend[trend.length - 1]?.date)}</span>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Money" description="Share of order value that was paid.">
          {orders.isPending ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : orders.isError ? (
            <ErrorState message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} />
          ) : Number(analytics?.absoluteValue ?? 0) === 0 ? (
            <EmptyState title="No order value yet" description="Paid, refunded and net value appear here." />
          ) : (
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-ui-muted">Paid share</span>
                <span className="text-page font-semibold tabular-nums text-ui-text">{paidShare}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-ui-bg">
                <div
                  className="h-full rounded-full bg-ui-accent"
                  style={{ width: `${Math.min(100, Math.max(0, paidShare))}%` }}
                />
              </div>

              <dl className="mt-5 space-y-3">
                {[
                  { term: "Paid value", value: analytics?.grossProcessedValue, dot: "bg-ui-success" },
                  { term: "Refunded value", value: analytics?.refundedValue, dot: "bg-ui-warning" },
                  { term: "Net processed", value: analytics?.netProcessedValue, dot: "bg-ui-action" },
                  { term: "Average paid order", value: analytics?.averageOrderValue, dot: "bg-ui-border" },
                ].map((item) => (
                  <div key={item.term} className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-sm text-ui-muted">
                      <span aria-hidden className={cn("h-2 w-2 rounded-full", item.dot)} />
                      {item.term}
                    </dt>
                    <dd className="text-sm font-medium tabular-nums text-ui-text">{formatMoney(item.value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Panel>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Platform                                                           */}
      {/* ------------------------------------------------------------------ */}

      <section>
        <Panel title="Platform" description="Accounts, tickets and money held.">
          <dl className="divide-y divide-ui-border">
            <PlatformRow
              label="Platform users"
              value={users.isPending ? "Loading…" : formatNumber(users.data)}
              error={users.isError ? "Couldn't load" : undefined}
            />
            <PlatformRow
              label="Support tickets"
              value={ticketTotal.isPending ? "Loading…" : formatNumber(ticketTotal.data)}
              error={ticketTotal.isError ? "Couldn't load" : undefined}
            />
            <PlatformRow
              label="Shipping wallet float"
              value={wallet.isPending ? "Loading…" : formatMoney(wallet.data?.totalWalletBalance)}
              error={wallet.isError ? "Couldn't load" : undefined}
            />
            <PlatformRow
              label="Lifetime wallet funding"
              value={wallet.isPending ? "Loading…" : formatMoney(wallet.data?.totalLifetimeFunded)}
              error={wallet.isError ? "Couldn't load" : undefined}
            />
          </dl>
          {wallet.isError || users.isError || ticketTotal.isError ? (
            <div className="flex items-center justify-between gap-3 border-t border-ui-border px-5 py-3">
              <p className="text-xs text-ui-muted">Some figures did not load.</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  void wallet.refetch();
                  void users.refetch();
                  void ticketTotal.refetch();
                }}
              >
                Try again
              </Button>
            </div>
          ) : null}
        </Panel>

        <p className="mt-3 text-xs text-ui-muted">
          {lastUpdated === 0
            ? "Not loaded yet."
            : Date.now() - lastUpdated < 60_000
              ? "Updated just now."
              : `Updated ${formatRelative(new Date(lastUpdated).toISOString())}.`}
        </p>
      </section>
    </div>
  );
};
