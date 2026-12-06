"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    CalendarDays,
    Check,
    CheckCheck,
    ChevronDown,
    Clock3,
    FileText,
    LoaderCircle,
    Mail,
    RefreshCw,
    ShieldCheck,
    X,
} from "lucide-react";

type Approval = {
    id: string;
    task_id: string | null;
    action_type: string;
    action_payload: unknown;
    status: string;
    approved_at: string | null;
    expires_at: string | null;
    created_at: string;
};

type Filter = "all" | "pending" | "approved" | "rejected" | "expired";
type Decision = "approved" | "rejected";

const filters: Filter[] = ["all", "pending", "approved", "rejected", "expired"];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getPayloadEntries(payload: unknown): [string, unknown][] {
    if (isRecord(payload)) return Object.entries(payload);
    if (Array.isArray(payload)) {
        return payload.map((value, index) => [`Item ${index + 1}`, value]);
    }
    return payload === null || payload === undefined ? [] : [["Details", payload]];
}

function formatValue(value: unknown) {
    if (typeof value === "string") return value;
    if (value === null) return "None";
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return JSON.stringify(value, null, 2) ?? String(value);
}

function formatAction(actionType: string) {
    return actionType
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}

function formatDate(value: string | null) {
    if (!value) return "No expiration";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Invalid date"
        : date.toLocaleString([], {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
          });
}

function getStatus(approval: Approval): string {
    if (
        approval.status === "pending" &&
        approval.expires_at &&
        Date.parse(approval.expires_at) <= Date.now()
    ) {
        return "expired";
    }
    return approval.status;
}

function getStatusStyle(status: string) {
    if (status === "pending") return "bg-amber-50 text-amber-700";
    if (status === "approved") return "bg-emerald-50 text-emerald-700";
    if (status === "rejected") return "bg-rose-50 text-rose-700";
    if (status === "expired") return "bg-slate-100 text-slate-500";
    return "bg-slate-100 text-slate-600";
}

function getActionIcon(actionType: string) {
    const action = actionType.toLowerCase();
    if (action.includes("email") || action.includes("gmail")) return Mail;
    if (action.includes("calendar") || action.includes("event")) return CalendarDays;
    return FileText;
}

export default function ApprovalsPage() {
    const [items, setItems] = useState<Approval[]>([]);
    const [filter, setFilter] = useState<Filter>("pending");
    const [expanded, setExpanded] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadApprovals() {
            setLoading(true);
            setError("");

            try {
                const response = await fetch("/api/approvals", {
                    signal: controller.signal,
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Unable to load approvals.");
                }
                setItems(result.approvals);
                setExpanded(current =>
                    current && result.approvals.some((approval: Approval) => approval.id === current)
                        ? current
                        : result.approvals[0]?.id ?? null
                );
            } catch (requestError) {
                if (
                    requestError instanceof DOMException &&
                    requestError.name === "AbortError"
                ) {
                    return;
                }
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Unable to load approvals."
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadApprovals();
        return () => controller.abort();
    }, [reloadKey]);

    const visible = useMemo(
        () =>
            items.filter(item => {
                const status = getStatus(item);
                return filter === "all" || status === filter;
            }),
        [items, filter]
    );
    const pendingCount = items.filter(item => getStatus(item) === "pending").length;
    const expiredCount = items.filter(item => getStatus(item) === "expired").length;

    async function decide(approval: Approval, decision: Decision) {
        setProcessingId(approval.id);
        setError("");

        try {
            const endpoint =
                decision === "approved"
                    ? `/api/approvals/${approval.id}/approve`
                    : `/api/approvals/${approval.id}/reject`;
            const response = await fetch(endpoint, { method: "POST" });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || `Unable to ${decision} this request.`);
            }

            setItems(old =>
                old.map(item =>
                    item.id === approval.id
                        ? {
                              ...item,
                              status: decision,
                              task_id: result.approval?.task_id ?? item.task_id,
                              approved_at:
                                  decision === "approved"
                                      ? result.approval?.approved_at ?? new Date().toISOString()
                                      : item.approved_at,
                          }
                        : item
                )
            );
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : `Unable to ${decision} this request.`
            );
        } finally {
            setProcessingId(null);
        }
    }

    return (
        <div className="space-y-7">
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600">
                        <ShieldCheck size={15} /> Permission center
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">Approvals</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Review action requests. Approving a task request creates the task.
                    </p>
                </div>
                <div className="flex gap-3">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3">
                        <p className="text-2xl font-semibold text-amber-800">{pendingCount}</p>
                        <p className="text-xs text-amber-700">Waiting for review</p>
                    </div>
                    {expiredCount > 0 && (
                        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3">
                            <p className="text-2xl font-semibold text-slate-600">{expiredCount}</p>
                            <p className="text-xs text-slate-500">Expired</p>
                        </div>
                    )}
                </div>
            </header>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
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
                <div className="flex items-center gap-3">
                    <p className="text-xs text-slate-400">{visible.length} requests</p>
                    <button
                        onClick={() => setReloadKey(key => key + 1)}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {visible.map(approval => {
                    const status = getStatus(approval);
                    const Icon = getActionIcon(approval.action_type);
                    const entries = getPayloadEntries(approval.action_payload);
                    const canDecide = status === "pending";
                    const busy = processingId === approval.id;

                    return (
                        <article
                            key={approval.id}
                            className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"
                        >
                            <button
                                onClick={() =>
                                    setExpanded(current =>
                                        current === approval.id ? null : approval.id
                                    )
                                }
                                aria-expanded={expanded === approval.id}
                                className="flex w-full items-center gap-4 p-5 text-left"
                            >
                                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                    <Icon size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-sm font-semibold text-slate-800">
                                            {formatAction(approval.action_type)}
                                        </h2>
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${getStatusStyle(status)}`}
                                        >
                                            {status}
                                        </span>
                                    </div>
                                    <p className="mt-1 truncate text-xs text-slate-500">
                                        {entries.length
                                            ? entries
                                                  .slice(0, 2)
                                                  .map(([key, value]) => `${key}: ${formatValue(value)}`)
                                                  .join(" · ")
                                            : "No additional action details"}
                                    </p>
                                    <p className="mt-2 text-[11px] text-slate-400">
                                        Requested {formatDate(approval.created_at)}
                                    </p>
                                </div>
                                <ChevronDown
                                    size={17}
                                    className={`shrink-0 text-slate-400 transition ${
                                        expanded === approval.id ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {expanded === approval.id && (
                                <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Action details
                                        </p>
                                        {approval.task_id && (
                                            approval.action_type === "create_task" ? (
                                                <Link
                                                    href="/tasks"
                                                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                                                >
                                                    Open created task
                                                </Link>
                                            ) : (
                                                <span className="text-[11px] text-slate-400">
                                                    Related task: {approval.task_id}
                                                </span>
                                            )
                                        )}
                                    </div>

                                    {entries.length ? (
                                        <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100">
                                            {entries.map(([key, value]) => (
                                                <div
                                                    key={key}
                                                    className="grid gap-1 px-3 py-3 sm:grid-cols-[150px_1fr] sm:gap-4"
                                                >
                                                    <dt className="text-xs font-medium capitalize text-slate-500">
                                                        {key.replace(/[_-]+/g, " ")}
                                                    </dt>
                                                    <dd className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                                        {formatValue(value)}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    ) : (
                                        <p className="mt-3 text-sm text-slate-500">
                                            No additional payload was stored for this request.
                                        </p>
                                    )}

                                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                        {status === "approved" && approval.approved_at && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <CheckCheck size={14} /> Approved{" "}
                                                {formatDate(approval.approved_at)}
                                            </span>
                                        )}
                                        {approval.expires_at && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Clock3 size={14} />
                                                {status === "expired" ? "Expired" : "Expires"}{" "}
                                                {formatDate(approval.expires_at)}
                                            </span>
                                        )}
                                    </div>

                                    {canDecide ? (
                                        <div className="mt-5 flex flex-wrap gap-2">
                                            <button
                                                onClick={() => void decide(approval, "approved")}
                                                disabled={busy}
                                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {busy ? (
                                                    <LoaderCircle size={15} className="animate-spin" />
                                                ) : (
                                                    <Check size={15} />
                                                )}
                                                Approve request
                                            </button>
                                            <button
                                                onClick={() => void decide(approval, "rejected")}
                                                disabled={busy}
                                                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <X size={15} /> Reject
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                                            {status === "expired" ? (
                                                <Clock3 size={15} />
                                            ) : (
                                                <CheckCheck size={15} />
                                            )}
                                            {status === "expired"
                                                ? "This request can no longer be approved."
                                                : `Decision recorded: ${status}.`}
                                        </div>
                                    )}
                                </div>
                            )}
                        </article>
                    );
                })}

                {!loading && !error && visible.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                        <Clock3 className="mx-auto text-slate-300" size={28} />
                        <p className="mt-3 text-sm font-semibold text-slate-700">Nothing here</p>
                        <p className="mt-1 text-xs text-slate-400">
                            No {filter === "all" ? "" : `${filter} `}requests match this filter.
                        </p>
                    </div>
                )}
                {loading && (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-400">
                        <LoaderCircle size={16} className="animate-spin" /> Loading approvals...
                    </div>
                )}
            </div>

            <p className="text-xs leading-5 text-slate-400">
                Approving a create-task request creates its task. Other action types only record the decision until their execution is implemented.
            </p>
        </div>
    );
}
