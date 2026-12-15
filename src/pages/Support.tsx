import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Inbox, RefreshCw, Send } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "@/api/client";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  fetchSupportTicket,
  fetchSupportTickets,
  replyToTicket,
  updateTicketStatus,
} from "@/api/ops";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  StatusChip,
  Textarea,
} from "@/components/primitives";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 20;
const STATUS_VALUES = ["ALL", ...TICKET_STATUSES] as const;

const ListSkeleton = () => (
  <div role="status" aria-label="Loading tickets">
    <span className="sr-only">Loading tickets…</span>
    <div className="divide-y divide-ui-border">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="space-y-2 px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  </div>
);

const ThreadSkeleton = () => (
  <div role="status" aria-label="Loading ticket">
    <span className="sr-only">Loading ticket…</span>
    <div className="space-y-3 border-b border-ui-border px-5 py-4">
      <Skeleton className="h-5 w-64" />
      <Skeleton className="h-3 w-48" />
      <div className="grid gap-3 pt-2 sm:grid-cols-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
    <div className="space-y-3 px-5 py-4">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-5/6" />
    </div>
  </div>
);

export const Support = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reply, setReply] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  const q = searchParams.get("q") ?? "";
  const statusParam = searchParams.get("status");
  const rawStatus = statusParam ?? "OPEN";
  const status = (STATUS_VALUES as readonly string[]).includes(rawStatus) ? rawStatus : "OPEN";
  const apiStatus = status === "ALL" ? undefined : status;
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const selected = searchParams.get("ticket");
  const hasFilters = Boolean(q || statusParam !== null);

  const setParams = (changes: Record<string, string | null>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (!value) next.delete(key);
          else next.set(key, value);
        }
        if (!("page" in changes)) next.delete("page");
        // A new filter starts a new view, so the open thread closes with it.
        if (!("ticket" in changes) && ("q" in changes || "status" in changes)) next.delete("ticket");
        return next;
      },
      { replace: true },
    );
  };

  // Selecting a ticket keeps the filters and the page where they are.
  const setSelected = (id: string | null) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (id) next.set("ticket", id);
        else next.delete("ticket");
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const tickets = useQuery({
    queryKey: ["support", page, q, apiStatus ?? "ALL"],
    queryFn: () =>
      fetchSupportTickets({
        page,
        limit: PAGE_SIZE,
        status: apiStatus,
        search: q || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const ticket = useQuery({
    queryKey: ["support", "ticket", selected],
    queryFn: () => fetchSupportTicket(selected as string),
    enabled: Boolean(selected),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["support"] });
  };

  const sendReply = useMutation({
    mutationFn: () => replyToTicket(selected as string, reply.trim()),
    onSuccess: () => {
      setReply("");
      toast.success("Reply sent to the merchant");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const changeStatus = useMutation({
    mutationFn: (input: { status: string; priority?: string }) =>
      updateTicketStatus(selected as string, input),
    onSuccess: () => {
      toast.success("Ticket updated");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = tickets.data?.tickets ?? [];
  const pagination = tickets.data?.pagination;
  const current = ticket.data?.ticket;
  const messages = ticket.data?.messages ?? [];
  const refreshing = tickets.isFetching || (Boolean(selected) && ticket.isFetching);

  const changeTicketStatus = (nextStatus: string) => {
    if (!current || nextStatus === current.status) return;
    if (nextStatus === "CLOSED") {
      setConfirmClose(true);
      return;
    }
    changeStatus.mutate({ status: nextStatus });
  };

  const changeTicketPriority = (nextPriority: string) => {
    if (!current || nextPriority === current.priority) return;
    changeStatus.mutate({ status: current.status, priority: nextPriority });
  };

  const confirmCloseTicket = () => {
    changeStatus.mutate(
      { status: "CLOSED" },
      {
        onSuccess: () => setConfirmClose(false),
        onError: () => setConfirmClose(false),
      },
    );
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Support"
        description="Merchant tickets, replies and status."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => {
              void tickets.refetch();
              if (selected) void ticket.refetch();
            }}
          >
            Refresh
          </Button>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-5">
        <Card className={cn("overflow-hidden xl:col-span-2", selected && "hidden xl:block")}>
          <div className="flex flex-col gap-3 border-b border-ui-border px-5 py-4 sm:flex-row sm:items-end xl:flex-col xl:items-stretch">
            <Field label="Search" className="min-w-0 sm:flex-1 xl:flex-none">
              <SearchInput
                label="Search tickets"
                placeholder="Ticket number, issue or email"
                value={q}
                onCommit={(next) => setParams({ q: next || null })}
              />
            </Field>
            <Field label="Status" className="sm:w-40 xl:w-full">
              <Select value={status} onChange={(event) => setParams({ status: event.target.value })}>
                <option value="ALL">Any status</option>
                {TICKET_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {statusLabel(option)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {hasFilters ? (
            <div className="flex items-center justify-between gap-3 border-b border-ui-border px-5 py-2.5">
              <p className="text-xs text-ui-muted">
                {pagination
                  ? `${pagination.total?.toLocaleString() ?? "—"} ${pagination.total === 1 ? "ticket matches" : "tickets match"}.`
                  : "Filtering tickets."}
              </p>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}

          {tickets.isPending ? (
            <ListSkeleton />
          ) : tickets.isError ? (
            <ErrorState message={errorMessage(tickets.error)} onRetry={() => void tickets.refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={q ? "No tickets matched" : status === "ALL" ? "No tickets yet" : "No tickets in this view"}
              description={
                q
                  ? "Try a shorter search term, or choose any status."
                  : status === "ALL"
                    ? "Tickets appear here when a merchant asks for help."
                    : "Choose any status to see every ticket."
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
            <ul
              className={cn(
                "divide-y divide-ui-border transition-opacity",
                tickets.isPlaceholderData && "opacity-60",
              )}
            >
              {rows.map((row) => {
                const active = selected === row.id;
                const urgent = row.priority === "HIGH" || row.priority === "URGENT";
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      aria-current={active ? "true" : undefined}
                      onClick={() => setSelected(row.id)}
                      className={cn(
                        "relative w-full px-5 py-4 text-left transition-colors hover:bg-ui-bg",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-accent",
                        active && "bg-ui-bg",
                      )}
                    >
                      {active ? (
                        <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-ui-action" />
                      ) : null}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ui-muted">{row.ticketNumber}</p>
                          <p className="mt-0.5 truncate text-sm font-medium text-ui-text">{row.issueLabel}</p>
                        </div>
                        <StatusChip status={row.status} className="shrink-0" />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ui-muted">
                        <span>{row.categoryLabel}</span>
                        <span aria-hidden>·</span>
                        <span>{formatRelative(row.createdAt)}</span>
                        {row.submittedEmail ? (
                          <>
                            <span aria-hidden>·</span>
                            <span className="max-w-full truncate">{row.submittedEmail}</span>
                          </>
                        ) : null}
                        {urgent ? <StatusChip kind="priority" status={row.priority} dot={false} /> : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {pagination && rows.length > 0 ? (
            <Pagination
              label="Support tickets"
              page={pagination.currentPage}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={PAGE_SIZE}
              onChange={(next) => setParams({ page: String(next) })}
            />
          ) : null}
        </Card>

        <Card className={cn("overflow-hidden xl:col-span-3", !selected && "hidden xl:block")}>
          {!selected ? (
            <EmptyState
              icon={Inbox}
              title="Select a ticket"
              description="Open a ticket to read the thread and reply."
            />
          ) : ticket.isPending ? (
            <ThreadSkeleton />
          ) : ticket.isError ? (
            <ErrorState message={errorMessage(ticket.error)} onRetry={() => void ticket.refetch()} />
          ) : current ? (
            <div>
              <header className="border-b border-ui-border px-5 py-4">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="mb-3 inline-flex items-center gap-1.5 rounded-control text-sm font-medium text-ui-muted transition-colors hover:text-ui-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent xl:hidden"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  All tickets
                </button>

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-ui-text">
                      {current.ticketNumber} · {current.issueLabel}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ui-muted">
                      <span>{current.categoryLabel}</span>
                      <span aria-hidden>·</span>
                      <span>Submitted {formatDateTime(current.createdAt)}</span>
                      {current.submittedEmail ? (
                        <>
                          <span aria-hidden>·</span>
                          <span className="max-w-full truncate">{current.submittedEmail}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusChip status={current.status} />
                    <StatusChip kind="priority" status={current.priority} dot={false} />
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Status">
                    <Select
                      value={current.status}
                      disabled={changeStatus.isPending}
                      onChange={(event) => changeTicketStatus(event.target.value)}
                    >
                      {TICKET_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {statusLabel(option)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Priority">
                    <Select
                      value={current.priority}
                      disabled={changeStatus.isPending}
                      onChange={(event) => changeTicketPriority(event.target.value)}
                    >
                      {TICKET_PRIORITIES.map((option) => (
                        <option key={option} value={option}>
                          {statusLabel(option)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <p className="mt-2 text-xs text-ui-muted">
                  Changes apply when you pick them. Closing a ticket asks you to confirm first.
                </p>
              </header>

              <div className="space-y-3 bg-ui-bg/60 px-5 py-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-ui-muted">No messages on this ticket yet.</p>
                ) : (
                  messages.map((message) => (
                    <article
                      key={message.id}
                      className="rounded-card border border-ui-border bg-ui-surface px-3.5 py-3 shadow-panel"
                    >
                      <header className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-ui-text">
                          {message.authorName || (message.authorRole ? statusLabel(message.authorRole) : "Message")}
                        </p>
                        <time
                          className="text-xs text-ui-muted"
                          dateTime={message.createdAt}
                          title={formatDateTime(message.createdAt)}
                        >
                          {formatRelative(message.createdAt)}
                        </time>
                      </header>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-ui-text">{message.body}</p>
                    </article>
                  ))
                )}
              </div>

              <form
                className="border-t border-ui-border px-5 py-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (reply.trim() && !sendReply.isPending) sendReply.mutate();
                }}
              >
                <Field label="Reply to merchant" hint="The merchant sees this reply on their ticket.">
                  <Textarea
                    placeholder="Write a reply to the merchant…"
                    value={reply}
                    disabled={sendReply.isPending}
                    onChange={(event) => setReply(event.target.value)}
                  />
                </Field>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs tabular-nums text-ui-muted">
                    {reply.trim().length} {reply.trim().length === 1 ? "character" : "characters"}
                  </p>
                  <Button type="submit" icon={Send} loading={sendReply.isPending} disabled={!reply.trim()}>
                    Send reply
                  </Button>
                </div>
              </form>
            </div>
          ) : null}
        </Card>
      </div>

      <ConfirmDialog
        open={confirmClose}
        onClose={() => {
          if (!changeStatus.isPending) setConfirmClose(false);
        }}
        title={current ? `Close ${current.ticketNumber}?` : "Close this ticket?"}
        description="The ticket moves to Closed and leaves the open queue. You can reopen it later by changing its status."
        confirmLabel="Close ticket"
        loading={changeStatus.isPending}
        onConfirm={confirmCloseTicket}
      />
    </div>
  );
};
