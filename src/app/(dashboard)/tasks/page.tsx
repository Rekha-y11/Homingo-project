"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Plus, Search, CalendarDays, CheckCircle2, Circle, Flag, Trash2, X } from "lucide-react";

type Task = { id: number; title: string; description: string; due: string; priority: "High" | "Medium" | "Low"; done: boolean };
const starter: Task[] = [
    { id: 1, title: "Finalize RUUP database schema", description: "Review tables, relationships and RLS policies", due: "Today", priority: "High", done: false },
    { id: 2, title: "Connect Supabase authentication", description: "Test signup, login and protected routes", due: "Today", priority: "High", done: true },
    { id: 3, title: "Build assistant chat interface", description: "Create the first version of the chat experience", due: "Tomorrow", priority: "Medium", done: false },
    { id: 4, title: "Prepare hackathon presentation", description: "Add architecture diagram and demo flow", due: "Friday", priority: "Low", done: false },
];

export default function TasksPage() {
    const [tasks, setTasks] = useState(starter);
    const [filter, setFilter] = useState("all");
    const [query, setQuery] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState("");
    const [priority, setPriority] = useState<"High" | "Medium" | "Low">("Medium");
    const [due, setDue] = useState("Today");
    const visible = useMemo(() => tasks.filter(t => (filter === "all" || (filter === "completed" ? t.done : !t.done)) && t.title.toLowerCase().includes(query.toLowerCase())), [tasks, filter, query]);
    const completed = tasks.filter(t => t.done).length;

    function addTask(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;
        setTasks(old => [{ id: Date.now(), title: title.trim(), description: "Added from RUUP tasks", due, priority, done: false }, ...old]);
        setTitle("");
        setShowForm(false);
    }

    return <div className="space-y-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600"><CheckCircle2 size={14} /> Stay on top of it</div><h1 className="text-3xl font-semibold tracking-tight">Tasks</h1><p className="mt-2 text-sm text-slate-500">Keep your priorities clear and your day moving.</p></div><button onClick={() => setShowForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/15 hover:bg-indigo-700"><Plus size={17} /> Add task</button></div>
        <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-400">Total tasks</p><p className="mt-2 text-3xl font-semibold">{tasks.length.toString().padStart(2, "0")}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-400">Completed</p><p className="mt-2 text-3xl font-semibold text-emerald-600">{completed.toString().padStart(2, "0")}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-400">Remaining</p><p className="mt-2 text-3xl font-semibold text-indigo-600">{(tasks.length - completed).toString().padStart(2, "0")}</p></div></div>
        {showForm && <form onSubmit={addTask} className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Create a task</h2><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to get done?" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400" /><div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-xs text-slate-500">Priority<select value={priority} onChange={e => setPriority(e.target.value as typeof priority)} className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-700"><option>High</option><option>Medium</option><option>Low</option></select></label><label className="text-xs text-slate-500">Due<select value={due} onChange={e => setDue(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-700"><option>Today</option><option>Tomorrow</option><option>Friday</option><option>Next week</option></select></label><div className="flex items-end"><button className="w-full rounded-lg bg-indigo-600 p-2.5 text-sm font-semibold text-white">Save task</button></div></div></form>}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center"><div className="flex gap-1 rounded-xl bg-slate-100 p-1">{["all", "active", "completed"].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize ${filter === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>{f}</button>)}</div><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-indigo-300 sm:w-56" /></div></div>
            <div className="divide-y divide-slate-100">{visible.map(task => <div key={task.id} className="flex items-start gap-3 p-5"><button onClick={() => setTasks(old => old.map(t => t.id === task.id ? { ...t, done: !t.done } : t))} className={`mt-0.5 ${task.done ? "text-emerald-500" : "text-slate-300 hover:text-indigo-500"}`} aria-label="Toggle task completion">{task.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}</button><div className="min-w-0 flex-1"><p className={`text-sm font-semibold ${task.done ? "text-slate-400 line-through" : "text-slate-800"}`}>{task.title}</p><p className="mt-1 text-xs text-slate-400">{task.description}</p><div className="mt-3 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-1 text-[11px] text-slate-400"><CalendarDays size={13} />{task.due}</span><span className={`inline-flex items-center gap-1 text-[11px] font-medium ${task.priority === "High" ? "text-rose-600" : task.priority === "Medium" ? "text-amber-600" : "text-slate-400"}`}><Flag size={12} />{task.priority} priority</span></div></div><button onClick={() => setTasks(old => old.filter(t => t.id !== task.id))} className="rounded-lg p-2 text-slate-300 hover:bg-rose-50 hover:text-rose-500" aria-label="Delete task"><Trash2 size={16} /></button></div>)}
                {visible.length === 0 && <div className="p-12 text-center text-sm text-slate-400">No tasks found.</div>}</div>
        </div>
        <p className="text-xs text-slate-400">Demo mode: changes are held in page state and are not saved to Supabase yet.</p>
    </div>;
}
