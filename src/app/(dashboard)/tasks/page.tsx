"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    Flag,
    ListTodo,
    LoaderCircle,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";

type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
type Priority = "high" | "medium" | "low";
type TaskItem = {
    id: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: Priority;
    due_at: string | null;
    created_at: string;
    updated_at: string;
};

const filters = ["all", "active", "completed"] as const;
type Filter = (typeof filters)[number];

function localDateTime(value: string | null) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
}

function formatDueAt(value: string | null) {
    if (!value) return "No due date";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Invalid due date";
    return date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function isOverdue(task: TaskItem) {
    return (
        task.due_at !== null &&
        task.status !== "completed" &&
        task.status !== "cancelled" &&
        new Date(task.due_at).getTime() < Date.now()
    );
}

function statusLabel(status: TaskStatus) {
    return status.replace("_", " ");
}

export default function TasksPage() {
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [filter, setFilter] = useState<Filter>("all");
    const [query, setQuery] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<Priority>("medium");
    const [dueAt, setDueAt] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadTasks() {
            setLoading(true);
            setError("");
            try {
                const response = await fetch("/api/tasks", { signal: controller.signal });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Unable to load tasks.");
                }
                setTasks(result.tasks);
            } catch (requestError) {
                if (requestError instanceof DOMException && requestError.name === "AbortError") {
                    return;
                }
                setError(
                    requestError instanceof Error ? requestError.message : "Unable to load tasks."
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadTasks();
        return () => controller.abort();
    }, [reloadKey]);

    const visibleTasks = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return tasks.filter(task => {
            const matchesFilter =
                filter === "all" ||
                (filter === "active" && task.status !== "completed" && task.status !== "cancelled") ||
                (filter === "completed" && task.status === "completed");
            const matchesQuery =
                !normalizedQuery ||
                `${task.title} ${task.description ?? ""}`.toLowerCase().includes(normalizedQuery);
            return matchesFilter && matchesQuery;
        });
    }, [tasks, filter, query]);
    const completedCount = tasks.filter(task => task.status === "completed").length;
    const activeCount = tasks.filter(
        task => task.status !== "completed" && task.status !== "cancelled"
    ).length;
    const overdueCount = tasks.filter(isOverdue).length;

    function openCreateForm() {
        setEditingTask(null);
        setTitle("");
        setDescription("");
        setPriority("medium");
        setDueAt("");
        setShowForm(true);
        setError("");
    }

    function openEditForm(task: TaskItem) {
        setEditingTask(task);
        setTitle(task.title);
        setDescription(task.description ?? "");
        setPriority(task.priority);
        setDueAt(localDateTime(task.due_at));
        setShowForm(true);
        setError("");
    }

    function closeForm() {
        setShowForm(false);
        setEditingTask(null);
    }

    async function saveTask(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!title.trim()) return;

        setSaving(true);
        setError("");
        const payload = {
            title: title.trim(),
            description: description.trim() || null,
            priority,
            dueAt: dueAt ? new Date(dueAt).toISOString() : null,
        };

        try {
            const response = await fetch(
                editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",
                {
                    method: editingTask ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }
            );
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to save task.");
            }

            if (editingTask) {
                setTasks(old =>
                    old.map(task => (task.id === result.task.id ? result.task : task))
                );
            } else {
                setTasks(old => [result.task, ...old]);
            }
            closeForm();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to save task.");
        } finally {
            setSaving(false);
        }
    }

    async function updateTask(task: TaskItem, updates: Partial<Pick<TaskItem, "status">>) {
        setProcessingId(task.id);
        setError("");
        try {
            const response = await fetch(`/api/tasks/${task.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to update task.");
            }
            setTasks(old => old.map(item => (item.id === task.id ? result.task : item)));
        } catch (requestError) {
            setError(
                requestError instanceof Error ? requestError.message : "Unable to update task."
            );
        } finally {
            setProcessingId(null);
        }
    }

    async function deleteTask(task: TaskItem) {
        setProcessingId(task.id);
        setError("");
        try {
            const response = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to delete task.");
            }
            setTasks(old => old.filter(item => item.id !== task.id));
            if (editingTask?.id === task.id) closeForm();
        } catch (requestError) {
            setError(
                requestError instanceof Error ? requestError.message : "Unable to delete task."
            );
        } finally {
            setProcessingId(null);
        }
    }

    return (
        <div className="space-y-7">
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        <CheckCircle2 size={14} /> Stay on top of it
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">Tasks</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Keep your priorities clear and your day moving.
                    </p>
                </div>
                <button
                    onClick={openCreateForm}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/15 hover:bg-indigo-700"
                >
                    <Plus size={17} /> Add task
                </button>
            </header>

            {error && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                    <span>{error}</span>
                    {!tasks.length && (
                        <button
                            onClick={() => setReloadKey(key => key + 1)}
                            className="font-semibold underline"
                        >
                            Try again
                        </button>
                    )}
                </div>
            )}

            <section aria-label="Task summary" className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-400">Total tasks</p>
                    <p className="mt-2 text-3xl font-semibold">
                        {tasks.length.toString().padStart(2, "0")}
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-400">In progress</p>
                    <p className="mt-2 text-3xl font-semibold text-indigo-600">
                        {activeCount.toString().padStart(2, "0")}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                        {completedCount} completed
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-400">Overdue</p>
                    <p className={`mt-2 text-3xl font-semibold ${overdueCount ? "text-rose-600" : "text-emerald-600"}`}>
                        {overdueCount.toString().padStart(2, "0")}
                    </p>
                </div>
            </section>

            {showForm && (
                <form
                    onSubmit={saveTask}
                    className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm"
                >
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold">
                                {editingTask ? "Edit task" : "Create a task"}
                            </h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Add the details and keep your next step visible.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeForm}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            aria-label="Close task form"
                        >
                            <X size={18} />
                        </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                            Task title
                            <input
                                autoFocus
                                value={title}
                                onChange={event => setTitle(event.target.value)}
                                maxLength={200}
                                required
                                placeholder="What needs to get done?"
                                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
                            />
                        </label>
                        <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                            Description
                            <textarea
                                value={description}
                                onChange={event => setDescription(event.target.value)}
                                maxLength={5000}
                                rows={3}
                                placeholder="Add helpful details (optional)"
                                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
                            />
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                            Priority
                            <select
                                value={priority}
                                onChange={event => setPriority(event.target.value as Priority)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-700"
                            >
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                            Due date
                            <input
                                type="datetime-local"
                                value={dueAt}
                                onChange={event => setDueAt(event.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-700"
                            />
                        </label>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={closeForm}
                            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {saving && <LoaderCircle size={14} className="animate-spin" />}
                            {saving ? "Saving..." : editingTask ? "Save changes" : "Create task"}
                        </button>
                    </div>
                </form>
            )}

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
                    <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
                        {filters.map(item => (
                            <button
                                key={item}
                                onClick={() => setFilter(item)}
                                className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize ${
                                    filter === item
                                        ? "bg-white text-slate-900 shadow-sm"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                {item}
                            </button>
                        ))}
                    </div>
                    <div className="relative">
                        <Search
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            value={query}
                            onChange={event => setQuery(event.target.value)}
                            placeholder="Search tasks..."
                            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-indigo-300 sm:w-64"
                        />
                    </div>
                </div>

                <div className="divide-y divide-slate-100">
                    {visibleTasks.map(task => {
                        const overdue = isOverdue(task);
                        return (
                            <article
                                key={task.id}
                                className="flex items-start gap-3 p-5 transition hover:bg-slate-50/60"
                            >
                                <button
                                    onClick={() =>
                                        void updateTask(task, {
                                            status: task.status === "completed" ? "pending" : "completed",
                                        })
                                    }
                                    disabled={processingId === task.id}
                                    className={`mt-0.5 shrink-0 ${
                                        task.status === "completed"
                                            ? "text-emerald-500"
                                            : "text-slate-300 hover:text-indigo-500"
                                    }`}
                                    aria-label={
                                        task.status === "completed"
                                            ? `Reopen ${task.title}`
                                            : `Complete ${task.title}`
                                    }
                                >
                                    {processingId === task.id ? (
                                        <LoaderCircle size={21} className="animate-spin" />
                                    ) : task.status === "completed" ? (
                                        <CheckCircle2 size={21} />
                                    ) : (
                                        <Circle size={21} />
                                    )}
                                </button>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2
                                            className={`text-sm font-semibold ${
                                                task.status === "completed"
                                                    ? "text-slate-400 line-through"
                                                    : "text-slate-800"
                                            }`}
                                        >
                                            {task.title}
                                        </h2>
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
                                                task.status === "completed"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : task.status === "in_progress"
                                                      ? "bg-indigo-50 text-indigo-700"
                                                      : task.status === "cancelled"
                                                        ? "bg-slate-100 text-slate-500"
                                                        : "bg-amber-50 text-amber-700"
                                            }`}
                                        >
                                            {statusLabel(task.status)}
                                        </span>
                                    </div>
                                    {task.description && (
                                        <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-500">
                                            {task.description}
                                        </p>
                                    )}
                                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                                        <span
                                            className={`inline-flex items-center gap-1 text-[11px] ${
                                                overdue ? "font-medium text-rose-600" : "text-slate-400"
                                            }`}
                                        >
                                            {overdue ? <Clock3 size={13} /> : <CalendarDays size={13} />}
                                            {overdue ? "Overdue · " : ""}
                                            {formatDueAt(task.due_at)}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                                task.priority === "high"
                                                    ? "text-rose-600"
                                                    : task.priority === "medium"
                                                      ? "text-amber-600"
                                                      : "text-slate-400"
                                            }`}
                                        >
                                            <Flag size={12} />
                                            {task.priority} priority
                                        </span>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <select
                                        aria-label={`Set status for ${task.title}`}
                                        value={task.status}
                                        disabled={processingId === task.id}
                                        onChange={event =>
                                            void updateTask(task, {
                                                status: event.target.value as TaskStatus,
                                            })
                                        }
                                        className="max-w-32 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] capitalize text-slate-600"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="in_progress">In progress</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                    <button
                                        onClick={() => openEditForm(task)}
                                        className="rounded-lg p-2 text-slate-300 hover:bg-indigo-50 hover:text-indigo-600"
                                        aria-label={`Edit ${task.title}`}
                                    >
                                        <Pencil size={15} />
                                    </button>
                                    <button
                                        onClick={() => void deleteTask(task)}
                                        disabled={processingId === task.id}
                                        className="rounded-lg p-2 text-slate-300 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50"
                                        aria-label={`Delete ${task.title}`}
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </article>
                        );
                    })}

                    {!loading && visibleTasks.length === 0 && (
                        <div className="p-12 text-center">
                            <ListTodo className="mx-auto text-slate-300" size={30} />
                            <p className="mt-3 text-sm font-semibold text-slate-700">
                                {tasks.length ? "No tasks match this view" : "Your task list is clear"}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                                {tasks.length
                                    ? "Try another filter or search term."
                                    : "Create a task to keep your next step on track."}
                            </p>
                        </div>
                    )}
                    {loading && (
                        <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-400">
                            <LoaderCircle size={16} className="animate-spin" /> Loading tasks...
                        </div>
                    )}
                </div>
            </section>
            <p className="text-xs text-slate-400">
                Tasks are saved to your account and only visible to you.
            </p>
        </div>
    );
}
