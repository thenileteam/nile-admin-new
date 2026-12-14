import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  LifeBuoy,
  RefreshCw,
  ShoppingCart,
  Store,
  Users,
  Wallet,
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
import { adminName, useAuth } from "@/auth/store";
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

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

/** Smooth line through the points, drawn as cubic segments. */
const smoothPath = (points: Array<{ x: number; y: number }>) => {
  if (points.length < 2) return points.length ? `M ${points[0].x} ${points[0].y}` : "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return path;
};

/* -------------------------------------------------------------------------- */
/* Blocks                                                                     */
/* -------------------------------------------------------------------------- */

/** Compact statistic card with its own loading and error states. */
const Metric = ({
  icon: Icon,
  label,
  value,
  hint,
  loading,
  failed,
  retry,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm text-ui-muted">{label}</p>
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-ui-success-tint text-ui-action">
        <Icon className="h-4 w-4" />
      </span>
    </div>
    {loading ? (
      <Skeleton className="mt-3 h-8 w-28" />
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

/** One thing to do, as a row with its own loading, clear and error states. */
const ActionRow = ({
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
    <li className="flex items-center gap-4 px-5 py-4">
      <span
        aria-hidden
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          clear ? "bg-ui-success-tint text-ui-success" : "bg-ui-bg text-ui-muted",
        )}
      >
        {clear ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ui-text">{title}</p>
        {loading ? (
          <Skeleton className="mt-1.5 h-3 w-40" />
        ) : failed ? (
          <p className="mt-0.5 text-sm text-ui-danger-text">Couldn&apos;t load</p>
        ) : (
          <p className="mt-0.5 text-sm text-ui-muted">{clear ? emptyText : body}</p>
        )}
      </div>
      {loading ? null : failed ? (
        <Button variant="secondary" size="sm" onClick={retry} className="shrink-0">
          Try again
        </Button>
      ) : clear ? null : (
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-lg font-semibold tabular-nums text-ui-text">{formatNumber(count)}</span>
          <Link
            to={to}
            aria-label={linkLabel}
            className="inline-flex items-center gap-1 rounded-control text-sm font-medium text-ui-action hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ui-surface"
          >
            <span className="hidden sm:inline">Open</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </span>
      )}
    </li>
  );
};

/** One label/value row for the platform panel. */
const PlatformRow = ({
  icon: Icon,
  label,
  value,
  error,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  error?: string;
}) => (
  <div className="flex items-center justify-between gap-4 px-5 py-3.5">
    <dt className="flex items-center gap-2.5 text-sm text-ui-muted">
      <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-ui-bg text-ui-muted">
        <Icon className="h-3.5 w-3.5" />
      </span>
      {label}
    </dt>
    <dd className={cn("text-sm font-medium tabular-nums", error ? "text-ui-danger-text" : "text-ui-text")}>
      {error ?? value}
    </dd>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Home                                                                       */
/* -------------------------------------------------------------------------- */

export const Overview = () => {
  const user = useAuth((state) => state.user);
  const firstName = user?.firstName?.trim() || adminName(user).split(" ")[0] || "Admin";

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

  // Points for the area chart.
  const chartW = 720;
  const chartH = 220;
  const padX = 8;
  const padTop = 16;
  const padBottom = 12;
  const chartPeak = peak * 1.15;
  const points = trend.map((point, index) => ({
    x: trend.length > 1 ? padX + (index * (chartW - padX * 2)) / (trend.length - 1) : chartW / 2,
    y: chartH - padBottom - (Number(point.orders ?? 0) / chartPeak) * (chartH - padTop - padBottom),
    value: Number(point.orders ?? 0),
    date: point.date,
  }));
  const linePath = smoothPath(points);
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${chartH - padBottom} L ${points[0].x} ${chartH - padBottom} Z`
    : "";
  const gridValues = [peak, peak * 0.66, peak * 0.33, 0];

  const paidShare =
    analytics && Number(analytics.absoluteValue) > 0
      ? percent(Number(analytics.grossProcessedValue ?? 0), Number(analytics.absoluteValue))
      : 0;
  const donutR = 52;
  const donutC = 2 * Math.PI * donutR;

  const settlementTotal = (pendingSettlements.data ?? []).reduce(
    (sum, batch) => sum + Number(batch.totalPaidOut ?? 0),
    0,
  );
  const pendingSettlementCount = pendingSettlements.data?.length;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description="Here is what needs attention first, then how the platform is doing."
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
      {/* Key numbers                                                        */}
      {/* ------------------------------------------------------------------ */}

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={Banknote}
          label="Total order value"
          value={formatMoney(analytics?.absoluteValue)}
          hint="All orders, all time"
          loading={orders.isPending}
          failed={orders.isError}
          retry={() => void orders.refetch()}
        />
        <Metric
          icon={ShoppingCart}
          label="Total orders"
          value={formatNumber(analytics?.totalOrders)}
          hint={`${analytics?.paidOrderRate?.toFixed(1) ?? "—"}% paid`}
          loading={orders.isPending}
          failed={orders.isError}
          retry={() => void orders.refetch()}
        />
        <Metric
          icon={CreditCard}
          label="Active subscriptions"
          value={formatNumber(activeSubscriptions(subscriptions.data?.statusCounts))}
          hint={`${formatMoney(subscriptions.data?.activeSubscriptionValue ?? 0)} per period`}
          loading={subscriptions.isPending}
          failed={subscriptions.isError}
          retry={() => void subscriptions.refetch()}
        />
        <Metric
          icon={Store}
          label="Total stores"
          value={formatNumber(subscriptions.data?.totalStores)}
          hint="Registered merchant stores"
          loading={subscriptions.isPending}
          failed={subscriptions.isError}
          retry={() => void subscriptions.refetch()}
        />
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Activity and money                                                 */}
      {/* ------------------------------------------------------------------ */}

      <section aria-label="Activity" className="grid gap-4 lg:grid-cols-3">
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

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="mt-5 h-auto w-full"
                role="img"
                aria-label={`Orders per day for the last ${trend.length} days`}
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="overview-orders-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" className="stop-ui-action" stopOpacity="0.28" />
                    <stop offset="100%" className="stop-ui-action" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {gridValues.map((value) => {
                  const y = chartH - padBottom - (value / chartPeak) * (chartH - padTop - padBottom);
                  return (
                    <line
                      key={value}
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      className="stroke-ui-border"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                    />
                  );
                })}
                <path d={areaPath} fill="url(#overview-orders-fill)" />
                <path d={linePath} fill="none" className="stroke-ui-action" strokeWidth="2.5" strokeLinecap="round" />
                {points.map((point) => (
                  <circle
                    key={point.date}
                    cx={point.x}
                    cy={point.y}
                    r="3.5"
                    className="fill-ui-surface stroke-ui-action"
                    strokeWidth="2"
                  >
                    <title>{`${shortDate(point.date)}, ${formatNumber(point.value)} orders`}</title>
                  </circle>
                ))}
              </svg>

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
              <div className="relative mx-auto h-36 w-36">
                <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90" role="img" aria-label={`${paidShare}% of order value was paid`}>
                  <circle cx="70" cy="70" r={donutR} fill="none" className="stroke-ui-bg" strokeWidth="12" />
                  <circle
                    cx="70"
                    cy="70"
                    r={donutR}
                    fill="none"
                    className="stroke-ui-action"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={donutC}
                    strokeDashoffset={donutC - (Math.min(100, Math.max(0, paidShare)) / 100) * donutC}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-page font-semibold tabular-nums text-ui-text">{paidShare}%</span>
                  <span className="text-xs text-ui-muted">Paid share</span>
                </div>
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
      {/* Needs action and platform                                          */}
      {/* ------------------------------------------------------------------ */}

      <section aria-label="Needs action and platform" className="grid items-start gap-4 lg:grid-cols-5">
        <Panel
          className="lg:col-span-3"
          title="Needs action"
          description="Counts update when you refresh. Open a row to act on it."
        >
          <ul className="divide-y divide-ui-border">
            <ActionRow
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
            <ActionRow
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
            <ActionRow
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
          </ul>
        </Panel>

        <div className="lg:col-span-2">
          <Panel title="Platform" description="Accounts, tickets and money held.">
            <dl className="divide-y divide-ui-border">
              <PlatformRow
                icon={Users}
                label="Platform users"
                value={users.isPending ? "Loading…" : formatNumber(users.data)}
                error={users.isError ? "Couldn't load" : undefined}
              />
              <PlatformRow
                icon={LifeBuoy}
                label="Support tickets"
                value={ticketTotal.isPending ? "Loading…" : formatNumber(ticketTotal.data)}
                error={ticketTotal.isError ? "Couldn't load" : undefined}
              />
              <PlatformRow
                icon={Wallet}
                label="Shipping wallet float"
                value={wallet.isPending ? "Loading…" : formatMoney(wallet.data?.totalWalletBalance)}
                error={wallet.isError ? "Couldn't load" : undefined}
              />
              <PlatformRow
                icon={Banknote}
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
        </div>
      </section>
    </div>
  );
};
