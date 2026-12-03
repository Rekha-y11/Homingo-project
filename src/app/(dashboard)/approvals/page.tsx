"use client";

import { useMemo, useState } from "react";
import { Check, CheckCheck, Clock3, Mail, CalendarDays, X, ShieldCheck, ChevronDown } from "lucide-react";

type Approval = { id: number; type: "email" | "calendar"; title: string; detail: string; date: string; status: "pending" | "approved" | "rejected" };
const initial: Approval[] = [
    { id: 1, type: "email", title: "Send project update email", detail: "To: hackathon-team@example.com · Subject: RUUP progress update", date: "Today, 10:15 AM", status: "pending" },
    { id: 2, type: "calendar", title: "Create project review meeting", detail: "Tomorrow · 2:00 PM – 2:45 PM · Google Calendar", date: "Today, 9:42 AM", status: "pending" },
    { id: 3, type: "email", title: "Send meeting confirmation", detail: "To: mentor@example.com · Subject: Meeting confirmation", date: "Yesterday, 6:20 PM", status: "pending" },
    { id: 4, type: "calendar", title: "Block focus time", detail: "Friday · 10:00 AM – 11:30 AM", date: "Yesterday, 4:10 PM", status: "approved" },
];

export default function ApprovalsPage() {
    const [items, setItems] = useState(initial);
    const [filter, setFilter] = useState("all");
    const [expanded, setExpanded] = useState<number | null>(1);
    const visible = useMemo(() => items.filter(i => filter === "all" || i.status === filter), [items, filter]);
    const pending = items.filter(i => i.status === "pending").length;

    function update(id: number, status: "approved" | "rejected") {
        setItems(old => old.map(item => item.id === id ? { ...item, status } : item));
    }

    return <div className="space-y-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600"><ShieldCheck size={15} /> Permission center</div><h1 className="text-3xl font-semibold tracking-tight">Approvals</h1><p className="mt-2 text-sm text-slate-500">Review actions before RUUP does anything on your behalf.</p></div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3"><p className="text-2xl font-semibold text-amber-800">{pending}</p><p className="text-xs text-amber-700">Waiting for your review</p></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">{["all", "pending", "approved", "rejected"].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize ${filter === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{f}</button>)}</div>
            <p className="text-xs text-slate-400">{visible.length} actions</p>
        </div>
        <div className="space-y-3">
            {visible.map(item => {
                const Icon = item.type === "email" ? Mail : CalendarDays;
                return <article key={item.id} className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <button onClick={() => setExpanded(expanded === item.id ? null : item.id)} className="flex w-full items-center gap-4 p-5 text-left">
                        <div className={`rounded-xl p-3 ${item.type === "email" ? "bg-sky-50 text-sky-600" : "bg-violet-50 text-violet-600"}`}><Icon size={20} /></div>
                        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold text-slate-800">{item.title}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${item.status === "pending" ? "bg-amber-50 text-amber-700" : item.status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{item.status}</span></div><p className="mt-1 truncate text-xs text-slate-500">{item.detail}</p><p className="mt-2 text-[11px] text-slate-400">{item.date}</p></div>
                        <ChevronDown size={17} className={`shrink-0 text-slate-400 transition ${expanded === item.id ? "rotate-180" : ""}`} />
                    </button>
                    {expanded === item.id && <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Action details</p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}. This is a sample preview. In the connected version, RUUP will show the exact message or event details before execution.</p>
                        {item.status === "pending" ? <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => update(item.id, "approved")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"><Check size={15} /> Approve action</button><button onClick={() => update(item.id, "rejected")} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"><X size={15} /> Reject</button></div> : <div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><CheckCheck size={15} /> This request has been {item.status}.</div>}
                    </div>}
                </article>;
            })}
            {visible.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><Clock3 className="mx-auto text-slate-300" size={28} /><p className="mt-3 text-sm font-semibold">Nothing here</p><p className="mt-1 text-xs text-slate-400">No actions match this filter.</p></div>}
        </div>
        <p className="text-xs leading-5 text-slate-400">Demo mode: approving or rejecting changes only this page&apos;s local sample state. It does not send emails or create calendar events.</p>
    </div>;
}
