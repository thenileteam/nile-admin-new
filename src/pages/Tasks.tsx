import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, Plus, RefreshCw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "@/api/client";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  createTask,
  fetchTasks,
  updateTask,
  type Task,
} from "@/api/ops";
import {
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  StatusChip,
  Textarea,
} from "@/components/primitives";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/status";

const PAGE_SIZE = 25;

const EMPTY_FORM = { title: "", description: "", priority: "MEDIUM", dueDate: "" };

type FormErrors = { title?: string; description?: string };

const ListSkeleton = () => (
  <div role="status" aria-label="Loading tasks">
    <span className="sr-only">Loading tasks…</span>
    <div className="divide-y divide-ui-border">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-9 w-36 rounded-control" />
        </div>
      ))}
    </div>
  </div>
);

const assigneeName = (task: Task) => {
  const assignee = task.assignee;
  if (!assignee) return "";
  const name = [assignee.firstName, assignee.lastName].filter(Boolean).join(" ").trim();
  return name || "Team member";
};

const isOverdue = (task: Task) => {
  if (!task.dueDate) return false;
  const status = task.status?.toUpperCase();
  if (status === "DONE" || status === "CANCELLED") return false;
  const due = new Date(task.dueDate).getTime();
  if (Number.isNaN(due)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today.getTime();
};

export const Tasks = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [pendingStatus, setPendingStatus] = useState<{ task: Task; status: string } | null>(null);

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const hasFilters = Boolean(q || status);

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

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const query = useQuery({
    queryKey: ["tasks", page, q, status],
    queryFn: () =>
      fetchTasks({
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
        search: q || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: () =>
      createTask({
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: form.dueDate || null,
      }),
    onSuccess: () => {
      toast.success("Task created");
      setForm(EMPTY_FORM);
      setErrors({});
      setCreateOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const update = useMutation({
    mutationFn: (input: { id: string; status?: string; priority?: string }) =>
      updateTask(input.id, { status: input.status, priority: input.priority }),
    onSuccess: () => {
      toast.success("Task updated");
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (create.isPending) return;
    setCreateOpen(false);
    setErrors({});
  };

  const submitCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!form.title.trim()) nextErrors.title = "Enter a task title.";
    if (!form.description.trim()) nextErrors.description = "Add a short description so the team knows what to do.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    create.mutate();
  };

  const confirmStatusChange = () => {
    if (!pendingStatus) return;
    const { task, status: nextStatus } = pendingStatus;
    update.mutate(
      { id: task.id, status: nextStatus },
      {
        onSuccess: () => setPendingStatus(null),
        onError: () => setPendingStatus(null),
      },
    );
  };

  const rows = query.data?.tasks ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Tasks"
        description="The internal task list shared by the team."
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Refresh
            </Button>
            <Button icon={Plus} onClick={openCreate}>
              New task
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ui-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Search" className="min-w-0 sm:max-w-xs sm:flex-1">
              <SearchInput
                label="Search tasks"
                placeholder="Title or description"
                value={q}
                onCommit={(next) => setParams({ q: next || null })}
              />
            </Field>
            <Field label="Status" className="sm:w-44">
              <Select value={status} onChange={(event) => setParams({ status: event.target.value || null })}>
                <option value="">Any status</option>
                {TASK_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {statusLabel(option)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>

        {hasFilters || pagination ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border px-5 py-2.5">
            <p className="text-xs text-ui-muted">
              {pagination
                ? `${pagination.total?.toLocaleString() ?? "—"} ${pagination.total === 1 ? "task matches" : "tasks match"}${hasFilters ? "" : " in total"}.`
                : "Filtering tasks."}
            </p>
          </div>
        ) : null}

        {query.isPending ? (
          <ListSkeleton />
        ) : query.isError ? (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title={hasFilters ? "No tasks matched" : "No tasks yet"}
            description={
              hasFilters
                ? "Try a shorter search term, or choose any status."
                : "Create one to get started."
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button variant="secondary" size="sm" icon={Plus} onClick={openCreate}>
                  New task
                </Button>
              )
            }
          />
        ) : (
          <ul className={cn("divide-y divide-ui-border transition-opacity", query.isPlaceholderData && "opacity-60")}>
            {rows.map((task) => {
              const overdue = isOverdue(task);
              const assignee = assigneeName(task);
              return (
                <li
                  key={task.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip kind="priority" status={task.priority} dot={false} />
                      <p className="text-sm font-medium text-ui-text">{task.title}</p>
                      {overdue ? (
                        <StatusChip tone="warning" dot={false}>
                          Overdue
                        </StatusChip>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-ui-muted">{task.description}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ui-muted">
                      <span>Created {formatDate(task.createdAt)}</span>
                      {task.dueDate ? (
                        <>
                          <span aria-hidden>·</span>
                          <span>Due {formatDate(task.dueDate)}</span>
                        </>
                      ) : null}
                      {assignee ? (
                        <>
                          <span aria-hidden>·</span>
                          <span>Assigned to {assignee}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center sm:pl-4">
                    <Select
                      aria-label={`Status for ${task.title}`}
                      className="w-36"
                      value={task.status}
                      disabled={update.isPending}
                      onChange={(event) =>
                        setPendingStatus({ task, status: event.target.value })
                      }
                    >
                      {TASK_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {statusLabel(option)}
                        </option>
                      ))}
                    </Select>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {pagination && rows.length > 0 ? (
          <Pagination
            label="Tasks"
            page={pagination.currentPage}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={PAGE_SIZE}
            onChange={(next) => setParams({ page: String(next) })}
          />
        ) : null}
      </Card>

      <Dialog
        open={createOpen}
        onClose={closeCreate}
        title="New task"
        description="Add a task for the team. Title and description are required."
        size="lg"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" onClick={closeCreate} disabled={create.isPending}>
              Cancel
            </Button>
            <Button type="submit" form="create-task-form" loading={create.isPending}>
              Create task
            </Button>
          </div>
        }
      >
        <form id="create-task-form" noValidate className="space-y-4" onSubmit={submitCreate}>
          <Field label="Title" required error={errors.title}>
            <Input
              value={form.title}
              autoFocus
              aria-invalid={Boolean(errors.title) || undefined}
              onChange={(event) => {
                setForm({ ...form, title: event.target.value });
                if (errors.title) setErrors({ ...errors, title: undefined });
              }}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Priority">
              <Select
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              >
                {TASK_PRIORITIES.map((option) => (
                  <option key={option} value={option}>
                    {statusLabel(option)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Due date" hint="Optional.">
              <Input
                type="date"
                value={form.dueDate}
                onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
              />
            </Field>
          </div>

          <Field label="Description" required error={errors.description}>
            <Textarea
              value={form.description}
              aria-invalid={Boolean(errors.description) || undefined}
              onChange={(event) => {
                setForm({ ...form, description: event.target.value });
                if (errors.description) setErrors({ ...errors, description: undefined });
              }}
            />
          </Field>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingStatus)}
        onClose={() => {
          if (!update.isPending) setPendingStatus(null);
        }}
        title={
          pendingStatus
            ? `Change "${pendingStatus.task.title}" to ${statusLabel(pendingStatus.status)}?`
            : "Change task status?"
        }
        description="The status changes for everyone on the team. You can change it again at any time."
        confirmLabel={pendingStatus ? `Set to ${statusLabel(pendingStatus.status)}` : "Change status"}
        tone="default"
        loading={update.isPending}
        onConfirm={confirmStatusChange}
      />
    </div>
  );
};
