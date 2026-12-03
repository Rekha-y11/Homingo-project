"use client";

import { useMemo, useState } from "react";
import { Search, Star, Paperclip, Mail, MailOpen, Archive, ChevronLeft } from "lucide-react";

type EmailItem = { id: number; sender: string; address: string; subject: string; preview: string; body: string; time: string; unread: boolean; starred: boolean };
const seed: EmailItem[] = [
    { id: 1, sender: "Hackathon Team", address: "team@example.com", subject: "RUUP – today's progress and next steps", preview: "Hey everyone, sharing the updated checklist for today's build...", body: "Hey everyone,\n\nSharing the updated checklist for today's build. Please make sure the authentication flow and dashboard pages are ready for integration testing. Let's sync at 4 PM and review what is still pending.\n\nThanks,\nHackathon Team", time: "10:24 AM", unread: true, starred: true },
    { id: 2, sender: "Project Mentor", address: "mentor@example.com", subject: "Feedback on your project direction", preview: "I had a look at your idea. The approval workflow is a strong point...", body: "Hi,\n\nI had a look at your idea. The approval workflow is a strong point. Make sure the demo clearly explains how the user stays in control of sensitive actions.\n\nBest,\nMentor", time: "9:10 AM", unread: true, starred: false },
    { id: 3, sender: "Supabase", address: "noreply@supabase.com", subject: "Your project is ready", preview: "Your new project has been created successfully...", body: "Your Supabase project has been created successfully. You can now configure authentication, database policies and integrations.", time: "Yesterday", unread: false, starred: false },
    { id: 4, sender: "Google Calendar", address: "calendar-notification@google.com", subject: "Upcoming event reminder", preview: "Reminder: Project review tomorrow at 2:00 PM...", body: "This is a reminder for your upcoming project review tomorrow at 2:00 PM.", time: "Yesterday", unread: false, starred: false },
];

export default function InboxPage() {
    const [emails, setEmails] = useState(seed);
    const [selected, setSelected] = useState<number | null>(1);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const current = emails.find(e => e.id === selected);
    const visible = useMemo(() => emails.filter(e => (filter === "all" || (filter === "unread" && e.unread) || (filter === "starred" && e.starred)) && `${e.sender} ${e.subject} ${e.preview}`.toLowerCase().includes(query.toLowerCase())), [emails, filter, query]);

    function openEmail(id: number) { setSelected(id); setEmails(old => old.map(e => e.id === id ? { ...e, unread: false } : e)); }

    return <div className="space-y-7">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600"><Mail size={14} /> Stay in the loop</div><h1 className="text-3xl font-semibold tracking-tight">Inbox</h1><p className="mt-2 text-sm text-slate-500">A calmer place to review the messages that matter.</p></div>
        <div className="grid min-h-[650px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:grid-cols-[340px_1fr]">
            <section className={`${selected ? "hidden lg:block" : ""} border-r border-slate-100`}>
                <div className="border-b border-slate-100 p-4"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search inbox..." className="w-full rounded-xl bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-indigo-100" /></div><div className="mt-3 flex gap-1">{["all", "unread", "starred"].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold capitalize ${filter === f ? "bg-indigo-50 text-indigo-700" : "text-slate-400 hover:bg-slate-50"}`}>{f}</button>)}</div></div>
                <div className="divide-y divide-slate-100">{visible.map(email => <button key={email.id} onClick={() => openEmail(email.id)} className={`w-full p-4 text-left transition hover:bg-slate-50 ${selected === email.id ? "bg-indigo-50/60" : ""}`}><div className="flex items-center justify-between gap-2"><span className={`truncate text-xs ${email.unread ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>{email.sender}</span><span className="shrink-0 text-[10px] text-slate-400">{email.time}</span></div><div className="mt-2 flex items-center gap-2"><p className={`truncate text-xs ${email.unread ? "font-semibold text-slate-800" : "text-slate-600"}`}>{email.subject}</p>{email.starred && <Star size={12} className="shrink-0 fill-amber-400 text-amber-400" />}</div><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-400">{email.preview}</p></button>)}{visible.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No matching emails.</p>}</div>
            </section>
            <section className={`${selected ? "" : "hidden lg:flex"} min-w-0 flex-col`}>
                {current ? <><div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-6"><button onClick={() => setSelected(null)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 lg:hidden"><ChevronLeft size={16} /> Inbox</button><div className="ml-auto flex gap-1"><button onClick={() => setEmails(old => old.map(e => e.id === current.id ? { ...e, starred: !e.starred } : e))} className={`rounded-lg p-2 hover:bg-slate-100 ${current.starred ? "text-amber-500" : "text-slate-400"}`} aria-label="Toggle star"><Star size={17} className={current.starred ? "fill-amber-400" : ""} /></button><button onClick={() => setEmails(old => old.filter(e => e.id !== current.id))} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Archive email"><Archive size={17} /></button></div></div><article className="flex-1 p-5 sm:p-8"><div className="flex items-start gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700">{current.sender.slice(0, 1)}</div><div className="min-w-0 flex-1"><h2 className="text-lg font-semibold leading-7 text-slate-900">{current.subject}</h2><p className="mt-2 text-xs font-semibold text-slate-700">{current.sender}</p><p className="mt-0.5 text-[11px] text-slate-400">{current.address} · {current.time}</p></div></div><div className="mt-8 whitespace-pre-line text-sm leading-7 text-slate-600">{current.body}</div></article><div className="border-t border-slate-100 px-5 py-4 text-[11px] text-slate-400 sm:px-8"><span className="inline-flex items-center gap-2"><MailOpen size={14} /> Sample email preview · Replies and attachments are not connected</span></div></> : <div className="flex flex-1 flex-col items-center justify-center p-10 text-center"><Mail size={32} className="text-slate-300" /><p className="mt-4 text-sm font-semibold text-slate-600">Select a message</p><p className="mt-1 text-xs text-slate-400">Choose an email from your inbox to read it here.</p></div>}
            </section>
        </div>
        <p className="text-xs text-slate-400">Demo mode: sample messages only. Real Gmail data will be fetched securely through the Google integration.</p>
    </div>;
}
