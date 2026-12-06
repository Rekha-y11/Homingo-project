"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock3,
    MapPin,
    Plus,
    X,
} from "lucide-react";

type EventItem = {
    id: string;
    title: string;
    start: string;
    end: string;
    allDay: boolean;
    location: string;
};

const today = new Date();
const iso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function eventDate(event: EventItem) {
    return event.allDay ? event.start : iso(new Date(event.start));
}

function eventTime(event: EventItem) {
    return event.allDay
        ? "All day"
        : new Date(event.start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function CalendarPage() {
    const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selected, setSelected] = useState(iso(today));
    const [events, setEvents] = useState<EventItem[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState("");
    const [time, setTime] = useState("10:00");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const days = useMemo(() => {
        const firstWeekday = new Date(year, monthIndex, 1).getDay();
        const dayCount = new Date(year, monthIndex + 1, 0).getDate();
        const cells: (number | null)[] = [
            ...Array(firstWeekday).fill(null),
            ...Array.from({ length: dayCount }, (_, index) => index + 1),
        ];
        while (cells.length % 7) cells.push(null);
        return cells;
    }, [year, monthIndex]);
    const selectedEvents = events.filter(event => eventDate(event) === selected);
    const monthName = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    useEffect(() => {
        const controller = new AbortController();
        async function loadEvents() {
            setLoading(true);
            setError("");

            try {
                const start = new Date(year, monthIndex, 1).toISOString();
                const end = new Date(year, monthIndex + 1, 1).toISOString();
                const params = new URLSearchParams({ start, end });
                const response = await fetch(`/api/google/calendar?${params}`, {
                    signal: controller.signal,
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Unable to load Google Calendar events.");
                }
                setEvents(result.events);
            } catch (requestError) {
                if (requestError instanceof DOMException && requestError.name === "AbortError") {
                    return;
                }
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Unable to load Google Calendar events."
                );
                setEvents([]);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadEvents();
        return () => controller.abort();
    }, [year, monthIndex]);

    async function addEvent(event: FormEvent) {
        event.preventDefault();
        const startDate = new Date(`${selected}T${time}:00`);
        if (!title.trim() || Number.isNaN(startDate.getTime())) return;

        setSaving(true);
        setError("");
        try {
            const response = await fetch("/api/google/calendar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: title.trim(),
                    start: startDate.toISOString(),
                    end: new Date(startDate.getTime() + 30 * 60_000).toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
                }),
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to create the calendar event.");
            }

            setEvents(old => [...old, result.event]);
            setTitle("");
            setShowForm(false);
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to create the calendar event."
            );
        } finally {
            setSaving(false);
        }
    }

    async function removeEvent(eventId: string) {
        setError("");
        try {
            const params = new URLSearchParams({ eventId });
            const response = await fetch(`/api/google/calendar?${params}`, { method: "DELETE" });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to delete the calendar event.");
            }
            setEvents(old => old.filter(event => event.id !== eventId));
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to delete the calendar event."
            );
        }
    }

    return (
        <div className="space-y-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600">
                        <CalendarDays size={14} /> Make time count
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        See what&apos;s ahead and make space for focused work.
                    </p>
                </div>
                <button
                    onClick={() => setShowForm(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    <Plus size={17} /> Add event
                </button>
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
            {showForm && (
                <form
                    onSubmit={event => void addEvent(event)}
                    className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-white p-4 sm:flex-row sm:items-end"
                >
                    <label className="flex-1 text-xs text-slate-500">
                        Event title
                        <input
                            value={title}
                            onChange={event => setTitle(event.target.value)}
                            required
                            maxLength={200}
                            placeholder="Meeting with..."
                            className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                        />
                    </label>
                    <label className="text-xs text-slate-500">
                        Time
                        <input
                            type="time"
                            value={time}
                            onChange={event => setTime(event.target.value)}
                            required
                            className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                        />
                    </label>
                    <button
                        disabled={saving}
                        className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                        {saving ? "Saving..." : "Save"}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="rounded-lg border border-slate-200 p-2.5 text-slate-500"
                        aria-label="Cancel adding event"
                    >
                        <X size={16} />
                    </button>
                </form>
            )}
            <div className="grid gap-5 xl:grid-cols-[1.5fr_0.8fr]">
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">{monthName}</h2>
                            <p className="mt-1 text-xs text-slate-400">Select a day to see your schedule</p>
                        </div>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
                                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
                                aria-label="Previous month"
                            >
                                <ChevronLeft size={17} />
                            </button>
                            <button
                                onClick={() => {
                                    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                                    setSelected(iso(today));
                                }}
                                className="rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
                                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
                                aria-label="Next month"
                            >
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                            <div
                                key={day}
                                className="pb-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400"
                            >
                                {day}
                            </div>
                        ))}
                        {days.map((day, index) => {
                            const date = day ? iso(new Date(year, monthIndex, day)) : "";
                            const hasEvents = events.some(event => eventDate(event) === date);
                            const isToday = date === iso(today);
                            return (
                                <button
                                    key={index}
                                    disabled={!day}
                                    onClick={() => setSelected(date)}
                                    className={`relative flex min-h-14.5 flex-col items-center rounded-xl py-2 text-sm transition sm:min-h-19 ${
                                        !day
                                            ? "cursor-default"
                                            : "hover:bg-indigo-50"
                                    } ${
                                        selected === date
                                            ? "bg-indigo-600 font-semibold text-white hover:bg-indigo-700"
                                            : isToday
                                              ? "bg-indigo-50 font-semibold text-indigo-700"
                                              : "text-slate-700"
                                    }`}
                                >
                                    <span>{day ?? ""}</span>
                                    {hasEvents && (
                                        <span
                                            className={`mt-2 h-1.5 w-1.5 rounded-full ${
                                                selected === date ? "bg-white" : "bg-violet-500"
                                            }`}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-violet-500" /> Events
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-indigo-500" /> Selected day
                        </span>
                    </div>
                </section>
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="mb-5">
                        <p className="text-xs font-medium text-slate-400">YOUR SCHEDULE</p>
                        <h2 className="mt-1 text-lg font-semibold">
                            {new Date(`${selected}T12:00:00`).toLocaleDateString("en-US", {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                            })}
                        </h2>
                    </div>
                    <div className="space-y-3">
                        {loading ? (
                            <p className="py-8 text-center text-xs text-slate-400">Loading events...</p>
                        ) : selectedEvents.length ? (
                            selectedEvents.map(event => (
                                <div key={event.id} className="rounded-xl border border-slate-100 p-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-semibold text-sky-700">
                                            Event
                                        </span>
                                        <button
                                            onClick={() => void removeEvent(event.id)}
                                            className="text-slate-300 hover:text-rose-500"
                                            aria-label={`Delete ${event.title}`}
                                        >
                                            <X size={15} />
                                        </button>
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold">{event.title}</h3>
                                    <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                                        <Clock3 size={13} /> {eventTime(event)}
                                    </p>
                                    <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                                        <MapPin size={13} /> {event.location}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                                <CalendarDays className="mx-auto text-slate-300" size={26} />
                                <p className="mt-3 text-sm font-medium text-slate-600">Nothing scheduled</p>
                                <p className="mt-1 text-xs text-slate-400">Enjoy the breathing room.</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
            <p className="text-xs text-slate-400">
                Events are synced with your connected Google Calendar.
            </p>
        </div>
    );
}
