"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    Circle,
    ClipboardCheck,
    Inbox,
    ListTodo,
    LoaderCircle,
    Sparkles,
} from "lucide-react";

type TaskItem = {
    id: string;
    title: string;
    status: "pending" | "in_progress" | "completed" | "cancelled";
    priority: "low" | "medium" | "high";
    due_at: string | null;
};

type ApprovalItem = {
    id: string;
    status: "pending" | "approved" | "rejected" | "expired";
};

function isToday(value: string) {
    const date = new Date(value);
    const today = new Date();
    return (
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate()
    );
}

function isOverdue(task: TaskItem) {
    return Boolean(
        task.due_at &&
        task.status !== "completed" &&
        task.status !== "cancelled" &&
        new Date(task.due_at).getTime() < Date.now()
    );
}

function formatDueAt(value: string | null) {
    if (!value) return "No due date";
    return new Date(value).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

export default function DashboardPage() {
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
    const [profileName, setProfileName] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadDashboard() {
            setLoading(true);
            setError("");

            try {
                const [tasksResponse, approvalsResponse, profileResponse] = await Promise.all([
                    fetch("/api/tasks", { signal: controller.signal }),
                    fetch("/api/approvals", { signal: controller.signal }),
                    fetch("/api/profile", { signal: controller.signal }),
                ]);

                const [tasksResult, approvalsResult, profileResult] = await Promise.all([
                    tasksResponse.json(),
                    approvalsResponse.json(),
                    profileResponse.json(),
                ]);

                if (!tasksResponse.ok) throw new Error(tasksResult.error || "Unable to load tasks.");
                if (!approvalsResponse.ok) throw new Error(approvalsResult.error || "Unable to load approvals.");
                if (!profileResponse.ok) throw new Error(profileResult.error || "Unable to load profile.");

                setTasks(tasksResult.tasks);
                setApprovals(approvalsResult.approvals);
                setProfileName(profileResult.profile.name);
            } catch (requestError) {
                if (requestError instanceof DOMException && requestError.name === "AbortError") return;
                setError(requestError instanceof Error ? requestError.message : "Unable to load dashboard.");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadDashboard();
        return () => controller.abort();
    }, []);

    const activeTasks = tasks.filter(
        task => task.status !== "completed" && task.status !== "cancelled"
    );
    const completedToday = tasks.filter(
        task => task.status === "completed" && task.due_at && isToday(task.due_at)
    ).length;
    const pendingApprovals = approvals.filter(approval => approval.status === "pending").length;
    const dueToday = activeTasks.filter(task => task.due_at && isToday(task.due_at)).length;
    const overdue = activeTasks.filter(isOverdue).length;

    const priorities = useMemo(
        () =>
            [...activeTasks]
                .sort((left, right) => {
                    const rank = { high: 0, medium: 1, low: 2 };
                    if (rank[left.priority] !== rank[right.priority]) {
                        return rank[left.priority] - rank[right.priority];
                    }
                    if (left.due_at && right.due_at) {
                        return new Date(left.due_at).getTime() - new Date(right.due_at).getTime();
                    }
                    return left.due_at ? -1 : right.due_at ? 1 : 0;
                })
                .slice(0, 5),
        [activeTasks]
    );

    const firstName = profileName.trim().split(/\s+/)[0];
    const greeting = firstName ? `Good to see you, ${firstName}` : "Welcome to RUUP";
    const stats = [
        { label: "Active tasks", value: activeTasks.length, note: overdue ? `${overdue} overdue` : "Nothing overdue", color: "text-indigo-600" },
        { label: "Due today", value: dueToday, note: completedToday ? `${completedToday} completed today` : "On today's schedule", color: "text-violet-600" },
        { label: "Completed", value: tasks.filter(task => task.status === "completed").length, note: "All time", color: "text-sky-600" },
        { label: "New approvals", value: pendingApprovals, note: pendingApprovals ? "Needs review" : "No pending requests", color: "text-emerald-600" },
    ];

    return (
        <div className="space-y-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm text-slate-500">
                        {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
                    </p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{greeting}</h1>
                </div>
                <Link href="/tasks" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
                    <ListTodo size={16} /> Manage tasks
                </Link>
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex min-h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400">
                    <LoaderCircle size={20} className="mr-2 animate-spin" /> Loading your workspace...
                </div>
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {stats.map(stat => (
                            <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                                <p className={`mt-3 text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                                <p className="mt-2 text-xs text-slate-400">{stat.note}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-900">Priority tasks</h2>
                                    <p className="mt-1 text-sm text-slate-400">Your next work items</p>
                                </div>
                                <Link href="/tasks" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">View all</Link>
                            </div>

                            <div className="mt-5 space-y-3">
                                {priorities.length ? priorities.map(task => (
                                    <Link
                                        key={task.id}
                                        href="/tasks"
                                        className="flex w-full items-center gap-4 rounded-xl border border-slate-100 p-4 text-left transition hover:border-indigo-100 hover:bg-indigo-50/30"
                                    >
                                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white">
                                            {task.status === "completed" ? (
                                                <CheckCircle2 size={17} className="text-emerald-500" />
                                            ) : (
                                                <Circle size={17} className={task.priority === "high" ? "text-rose-400" : "text-slate-300"} />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-800">{task.title}</p>
                                            <p className="mt-1 text-xs capitalize text-slate-400">{task.priority} priority</p>
                                        </div>
                                        <span className={`ml-auto shrink-0 text-xs font-medium ${isOverdue(task) ? "text-rose-600" : "text-slate-500"}`}>
                                            {formatDueAt(task.due_at)}
                                        </span>
                                    </Link>
                                )) : (
                                    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                                        <CheckCircle2 size={22} className="mx-auto text-emerald-500" />
                                        <p className="mt-2 text-sm font-medium text-slate-600">No active tasks</p>
                                        <Link href="/tasks" className="mt-2 inline-block text-xs font-semibold text-indigo-600">Create a task</Link>
                                    </div>
                                )}
                            </div>
                        </section>

                        <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-lg">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500">
                                <Sparkles size={18} />
                            </div>
                            <h2 className="mt-5 text-lg font-bold">AI Assistant</h2>
                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                {pendingApprovals
                                    ? `${pendingApprovals} action${pendingApprovals === 1 ? "" : "s"} waiting for your approval.`
                                    : "Ask RUUP to summarize email, plan your schedule or prepare an approved task."}
                            </p>
                            <Link href="/assistant" className="mt-6 flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-slate-900">
                                Open assistant <ArrowRight size={15} />
                            </Link>
                        </section>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <Link href="/inbox" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-100">
                            <Inbox size={18} className="text-indigo-500" /> Open inbox
                        </Link>
                        <Link href="/calendar" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-100">
                            <CalendarDays size={18} className="text-violet-500" /> View calendar
                        </Link>
                        <Link href="/approvals" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-100">
                            <ClipboardCheck size={18} className="text-emerald-500" /> Review approvals
                        </Link>
                    </div>
                </>
            )}
        </div>
    );
}
