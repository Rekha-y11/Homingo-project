"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Archive, ChevronLeft, Mail, MailOpen, Search, Star } from "lucide-react";

type EmailItem = {
    id: string;
    sender: string;
    address: string;
    subject: string;
    preview: string;
    body: string;
    internalDate: string | null;
    unread: boolean;
    starred: boolean;
};

function formatEmailTime(value: string | null) {
    if (!value) return "";
    const date = new Date(Number(value));
    if (Number.isNaN(date.getTime())) return "";
    const today = new Date();
    const isToday =
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate();

    return isToday
        ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function InboxPage() {
    const [emails, setEmails] = useState<EmailItem[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const current = emails.find(email => email.id === selected);
    const visible = useMemo(() => emails, [emails]);

    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({ query, filter });
                const response = await fetch(`/api/google/gmail?${params}`, {
                    signal: controller.signal,
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Unable to load Gmail messages.");
                }

                setEmails(result.emails);
                setSelected(previous =>
                    previous && result.emails.some((email: EmailItem) => email.id === previous)
                        ? previous
                        : null
                );
            } catch (requestError) {
                if (requestError instanceof DOMException && requestError.name === "AbortError") {
                    return;
                }
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Unable to load Gmail messages."
                );
                setEmails([]);
                setSelected(null);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 200);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, filter]);

    async function updateEmail(messageId: string, action: "read" | "unread" | "star" | "unstar" | "archive") {
        setError("");
        const response = await fetch("/api/google/gmail", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messageId, action }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Unable to update the Gmail message.");
        }

        if (action === "archive") {
            setEmails(old => old.filter(email => email.id !== messageId));
            setSelected(old => (old === messageId ? null : old));
        } else {
            setEmails(old =>
                old.map(email =>
                    email.id !== messageId
                        ? email
                        : {
                              ...email,
                              unread: action === "read" ? false : action === "unread" ? true : email.unread,
                              starred: action === "star" ? true : action === "unstar" ? false : email.starred,
                          }
                )
            );
        }
    }

    async function openEmail(email: EmailItem) {
        setSelected(email.id);
        if (!email.unread) return;

        try {
            await updateEmail(email.id, "read");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to mark the message as read.");
        }
    }

    async function handleAction(action: "star" | "unstar" | "archive") {
        if (!current) return;
        try {
            await updateEmail(current.id, action);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to update the message.");
        }
    }

    return (
        <div className="space-y-7">
            <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600">
                    <Mail size={14} /> Stay in the loop
                </div>
                <h1 className="text-3xl font-semibold tracking-tight">Inbox</h1>
                <p className="mt-2 text-sm text-slate-500">
                    A calmer place to review the messages that matter.
                </p>
            </div>
            {error && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <span>{error}</span>
                    {(error.toLowerCase().includes("connect") || error.toLowerCase().includes("reconnect")) && (
                        <Link href="/api/google/connect" className="font-semibold underline">
                            Connect Google
                        </Link>
                    )}
                </div>
            )}
            <div className="grid min-h-162.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:grid-cols-[340px_1fr]">
                <section className={`${selected ? "hidden lg:block" : ""} border-r border-slate-100`}>
                    <div className="border-b border-slate-100 p-4">
                        <div className="relative">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                value={query}
                                onChange={event => setQuery(event.target.value)}
                                placeholder="Search inbox..."
                                className="w-full rounded-xl bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>
                        <div className="mt-3 flex gap-1">
                            {["all", "unread", "starred"].map(item => (
                                <button
                                    key={item}
                                    onClick={() => setFilter(item)}
                                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold capitalize ${
                                        filter === item
                                            ? "bg-indigo-50 text-indigo-700"
                                            : "text-slate-400 hover:bg-slate-50"
                                    }`}
                                >
                                    {item}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {visible.map(email => (
                            <button
                                key={email.id}
                                onClick={() => void openEmail(email)}
                                className={`w-full p-4 text-left transition hover:bg-slate-50 ${
                                    selected === email.id ? "bg-indigo-50/60" : ""
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className={`truncate text-xs ${email.unread ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>
                                        {email.sender}
                                    </span>
                                    <span className="shrink-0 text-[10px] text-slate-400">
                                        {formatEmailTime(email.internalDate)}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <p className={`truncate text-xs ${email.unread ? "font-semibold text-slate-800" : "text-slate-600"}`}>
                                        {email.subject}
                                    </p>
                                    {email.starred && (
                                        <Star size={12} className="shrink-0 fill-amber-400 text-amber-400" />
                                    )}
                                </div>
                                <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-400">
                                    {email.preview}
                                </p>
                            </button>
                        ))}
                        {!loading && visible.length === 0 && !error && (
                            <p className="p-8 text-center text-xs text-slate-400">No matching emails.</p>
                        )}
                        {loading && (
                            <p className="p-8 text-center text-xs text-slate-400">Loading messages...</p>
                        )}
                    </div>
                </section>
                <section className={`${selected ? "" : "hidden lg:flex"} min-w-0 flex-col`}>
                    {current ? (
                        <>
                            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-6">
                                <button
                                    onClick={() => setSelected(null)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 lg:hidden"
                                >
                                    <ChevronLeft size={16} /> Inbox
                                </button>
                                <div className="ml-auto flex gap-1">
                                    <button
                                        onClick={() => void handleAction(current.starred ? "unstar" : "star")}
                                        className={`rounded-lg p-2 hover:bg-slate-100 ${current.starred ? "text-amber-500" : "text-slate-400"}`}
                                        aria-label={current.starred ? "Remove star" : "Star email"}
                                    >
                                        <Star size={17} className={current.starred ? "fill-amber-400" : ""} />
                                    </button>
                                    <button
                                        onClick={() => void handleAction("archive")}
                                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                                        aria-label="Archive email"
                                    >
                                        <Archive size={17} />
                                    </button>
                                </div>
                            </div>
                            <article className="flex-1 p-5 sm:p-8">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700">
                                        {current.sender.slice(0, 1)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-lg font-semibold leading-7 text-slate-900">{current.subject}</h2>
                                        <p className="mt-2 text-xs font-semibold text-slate-700">{current.sender}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            {current.address} · {formatEmailTime(current.internalDate)}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-8 whitespace-pre-line text-sm leading-7 text-slate-600">
                                    {current.body || current.preview}
                                </div>
                            </article>
                            <div className="border-t border-slate-100 px-5 py-4 text-[11px] text-slate-400 sm:px-8">
                                <span className="inline-flex items-center gap-2">
                                    <MailOpen size={14} /> Live Gmail message · Replies and attachments are not available
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                            <Mail size={32} className="text-slate-300" />
                            <p className="mt-4 text-sm font-semibold text-slate-600">Select a message</p>
                            <p className="mt-1 text-xs text-slate-400">
                                Choose an email from your inbox to read it here.
                            </p>
                        </div>
                    )}
                </section>
            </div>
            <p className="text-xs text-slate-400">Messages are fetched securely from your connected Gmail account.</p>
        </div>
    );
}
