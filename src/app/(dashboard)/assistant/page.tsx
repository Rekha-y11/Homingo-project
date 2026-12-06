"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    Bot,
    CalendarDays,
    Mail,
    Send,
    Sparkles,
    ListTodo,
    Plus,
    User,
    Paperclip,
} from "lucide-react";

type Message = {
    role: "assistant" | "user";
    text: string;
    approvalRequests?: { id: string; title: string }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

const welcomeMessage: Message = {
    role: "assistant",
    text: "Hi! I'm your RUUP assistant. I can help organize your work, plan your schedule and prepare actions for your approval. What would you like to take care of?",
};

const suggestions = [
    { icon: Mail, title: "Summarize my inbox", prompt: "Help me summarize the important emails in my inbox." },
    { icon: CalendarDays, title: "Plan my day", prompt: "Help me plan my day around my calendar." },
    { icon: ListTodo, title: "Create a task", prompt: "Create a medium-priority task called 'Review my priorities'." },
];

export default function AssistantPage() {
    const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, busy]);

    async function sendMessage(value = input) {
        const text = value.trim();
        if (!text || busy) return;
        const conversation = [...messages, { role: "user" as const, text }];
        setMessages(conversation);
        setInput("");
        setBusy(true);
        setError("");

        try {
            const response = await fetch("/api/assistant/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversation.slice(-24).map(({ role, text: messageText }) => ({
                        role,
                        text: messageText,
                    })),
                }),
            });
            const result: unknown = await response.json();
            if (!response.ok || !isRecord(result) || typeof result.response !== "string") {
                const message =
                    isRecord(result) && typeof result.error === "string"
                        ? result.error
                        : "Unable to get a response from RUUP.";
                throw new Error(message);
            }

            const assistantText = result.response;
            const approvalRequests = Array.isArray(result.approvalRequests)
                ? result.approvalRequests.filter(
                      (item): item is { id: string; title: string } =>
                          typeof item === "object" &&
                          item !== null &&
                          "id" in item &&
                          typeof item.id === "string" &&
                          "title" in item &&
                          typeof item.title === "string"
                  )
                : [];

            setMessages(old => [
                ...old,
                {
                    role: "assistant",
                    text: assistantText,
                    approvalRequests,
                },
            ]);
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to get a response from RUUP."
            );
        } finally {
            setBusy(false);
        }
    }

    return <div className="mx-auto flex min-h-[calc(100vh-190px)] max-w-5xl flex-col">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600"><Sparkles size={14} /> RUUP AI</div><h1 className="text-3xl font-semibold tracking-tight">Assistant</h1><p className="mt-2 text-sm text-slate-500">Your personal chief of staff, ready when you are.</p></div><button disabled={busy} onClick={() => { setMessages([{ role: "assistant", text: "New conversation started. What can I help you with?" }]); setError(""); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><Plus size={15} /> New chat</button></div>
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white"><Bot size={21} /></div><div className="flex-1"><p className="text-sm font-semibold">RUUP Assistant</p><p className="flex items-center gap-1.5 text-[11px] text-emerald-600"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Gemini assistant · Task actions require approval</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-semibold text-indigo-600">AI workspace</span></div>
            <div className="flex-1 space-y-5 overflow-y-auto bg-[#fbfcff] p-5 sm:p-7">
                {messages.map((m, i) => <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}><div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${m.role === "user" ? "bg-slate-200 text-slate-600" : "bg-indigo-600 text-white"}`}>{m.role === "user" ? <User size={15} /> : <Sparkles size={15} />}</div><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${m.role === "user" ? "rounded-tr-md bg-indigo-600 text-white" : "rounded-tl-md border border-slate-100 bg-white text-slate-700 shadow-sm"}`}><p className="whitespace-pre-wrap">{m.text}</p>{m.approvalRequests?.map(request => <Link key={request.id} href="/approvals" className="mt-3 inline-flex rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">Review “{request.title}” in Approvals</Link>)}</div></div>)}
                {busy && <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white"><Sparkles size={15} /></div><div className="rounded-2xl bg-white px-4 py-3 text-xs text-slate-400 shadow-sm">RUUP is thinking...</div></div>}
                <div ref={bottomRef} />
            </div>
            {messages.length === 1 && <div className="border-t border-slate-100 bg-white px-5 py-4"><p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Try asking</p><div className="grid gap-2 sm:grid-cols-3">{suggestions.map(s => { const Icon = s.icon; return <button key={s.title} onClick={() => sendMessage(s.prompt)} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-left text-xs font-medium text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50"><Icon size={16} className="shrink-0 text-indigo-500" />{s.title}</button>; })}</div></div>}
            <form onSubmit={e => { e.preventDefault(); void sendMessage(); }} className="border-t border-slate-100 bg-white p-4 sm:p-5">{error && <div role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"><AlertCircle size={14} className="mt-0.5 shrink-0" />{error}</div>}<div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50"><button type="button" title="Attachments coming soon" className="rounded-xl p-2 text-slate-400"><Paperclip size={18} /></button><textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} rows={1} maxLength={4000} placeholder="Ask RUUP to help with something..." className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm outline-none placeholder:text-slate-400" /><button disabled={!input.trim() || busy} className="rounded-xl bg-indigo-600 p-3 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send size={17} /></button></div><p className="mt-2 text-center text-[10px] text-slate-400">RUUP can read connected Gmail and Calendar when relevant. Task requests need your approval before a task is created.</p></form>
        </div>
    </div>;
}
