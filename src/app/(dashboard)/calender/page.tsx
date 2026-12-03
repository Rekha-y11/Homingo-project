"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Clock3, MapPin, X } from "lucide-react";

type EventItem = { id: number; title: string; date: string; time: string; kind: "Meeting" | "Focus time" | "Personal"; location: string };
const today = new Date();
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const seed = (offset: number, title: string, time: string, kind: EventItem["kind"], location: string): EventItem => { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset); return { id: offset + 100, title, date: iso(d), time, kind, location }; };

export default function CalendarPage() {
    const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selected, setSelected] = useState(iso(today));
    const [events, setEvents] = useState<EventItem[]>([
        seed(0, "RUUP team sync", "11:30 AM", "Meeting", "Google Meet"),
        seed(0, "Focus: API implementation", "2:00 PM", "Focus time", "Personal"),
        seed(1, "Mentor feedback session", "10:00 AM", "Meeting", "Online"),
        seed(3, "Hackathon demo preparation", "3:30 PM", "Focus time", "Workspace"),
        seed(6, "Project review", "12:00 PM", "Meeting", "Online"),
    ]);
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState("");
    const [time, setTime] = useState("10:00 AM");
    const year = month.getFullYear(), m = month.getMonth();
    const days = useMemo(() => {
        const first = new Date(year, m, 1).getDay();
        const count = new Date(year, m + 1, 0).getDate();
        const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
        while (cells.length % 7) cells.push(null);
        return cells;
    }, [year, m]);
    const selectedEvents = events.filter(e => e.date === selected);
    const monthName = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    function addEvent(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;
        setEvents(old => [...old, { id: Date.now(), title: title.trim(), date: selected, time, kind: "Meeting", location: "Personal calendar" }]);
        setTitle(""); setShowForm(false);
    }

    return <div className="space-y-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600"><CalendarDays size={14} /> Make time count</div><h1 className="text-3xl font-semibold tracking-tight">Calendar</h1><p className="mt-2 text-sm text-slate-500">See what&apos;s ahead and make space for focused work.</p></div><button onClick={() => setShowForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"><Plus size={17} /> Add event</button></div>
        {showForm && <form onSubmit={addEvent} className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-white p-4 sm:flex-row sm:items-end"><label className="flex-1 text-xs text-slate-500">Event title<input value={title} onChange={e => setTitle(e.target.value)} required placeholder="Meeting with..." className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm" /></label><label className="text-xs text-slate-500">Time<input value={time} onChange={e => setTime(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm" /></label><button className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">Save</button><button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 p-2.5 text-slate-500"><X size={16} /></button></form>}
        <div className="grid gap-5 xl:grid-cols-[1.5fr_0.8fr]">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-6 flex items-center justify-between"><div><h2 className="text-lg font-semibold">{monthName}</h2><p className="mt-1 text-xs text-slate-400">Select a day to see your schedule</p></div><div className="flex gap-1"><button onClick={() => setMonth(new Date(year, m - 1, 1))} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" aria-label="Previous month"><ChevronLeft size={17} /></button><button onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(iso(today)); }} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Today</button><button onClick={() => setMonth(new Date(year, m + 1, 1))} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" aria-label="Next month"><ChevronRight size={17} /></button></div></div>
                <div className="grid grid-cols-7 gap-1">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <div key={d} className="pb-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">{d}</div>)}{days.map((day, i) => { const date = day ? iso(new Date(year, m, day)) : ""; const has = events.some(e => e.date === date); const isToday = date === iso(today); return <button key={i} disabled={!day} onClick={() => setSelected(date)} className={`relative flex min-h-[58px] flex-col items-center rounded-xl py-2 text-sm transition sm:min-h-[76px] ${!day ? "cursor-default" : "hover:bg-indigo-50"} ${selected === date ? "bg-indigo-600 font-semibold text-white hover:bg-indigo-700" : isToday ? "bg-indigo-50 font-semibold text-indigo-700" : "text-slate-700"}`}><span>{day ?? ""}</span>{has && <span className={`mt-2 h-1.5 w-1.5 rounded-full ${selected === date ? "bg-white" : "bg-violet-500"}`} />}</button>; })}</div>
                <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-[11px] text-slate-400"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" /> Events</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-indigo-500" /> Selected day</span></div>
            </section>
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="mb-5"><p className="text-xs font-medium text-slate-400">YOUR SCHEDULE</p><h2 className="mt-1 text-lg font-semibold">{new Date(`${selected}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2></div><div className="space-y-3">{selectedEvents.length ? selectedEvents.map(event => <div key={event.id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${event.kind === "Meeting" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700"}`}>{event.kind}</span><button onClick={() => setEvents(old => old.filter(e => e.id !== event.id))} className="text-slate-300 hover:text-rose-500" aria-label="Delete event"><X size={15} /></button></div><h3 className="mt-3 text-sm font-semibold">{event.title}</h3><p className="mt-2 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={13} />{event.time}</p><p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><MapPin size={13} />{event.location}</p></div>) : <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center"><CalendarDays className="mx-auto text-slate-300" size={26} /><p className="mt-3 text-sm font-medium text-slate-600">Nothing scheduled</p><p className="mt-1 text-xs text-slate-400">Enjoy the breathing room.</p></div>}</div></section>
        </div>
        <p className="text-xs text-slate-400">Demo mode: sample events are local only. Google Calendar synchronization is not connected yet.</p>
    </div>;
}
