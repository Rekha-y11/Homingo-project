import {
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    Inbox,
    LayoutDashboard,
    ListChecks,
    Sparkles,
} from "lucide-react";
import LogoutButton from "@/components/logout-button";

const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, active: true },
    { label: "Tasks", icon: ListChecks, active: false },
    { label: "Inbox", icon: Inbox, active: false, count: 3 },
    { label: "Calendar", icon: CalendarDays, active: false },
    { label: "Approvals", icon: ClipboardCheck, active: false },
];

const stats = [
    { label: "Tasks today", value: "8", note: "3 completed", color: "text-indigo-600" },
    { label: "In progress", value: "4", note: "2 due today", color: "text-violet-600" },
    { label: "Upcoming", value: "12", note: "Next 7 days", color: "text-sky-600" },
    { label: "New approvals", value: "3", note: "Needs review", color: "text-emerald-600" },
];

const priorities = [
    ["Review campaign strategy", "Marketing", "10:00 AM"],
    ["Send weekly product update", "Product", "11:30 AM"],
    ["Prepare board meeting notes", "Operations", "2:00 PM"],
];

function Logo() {
    return (
        <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                <Sparkles size={18} fill="currentColor" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">RUUP</span>
        </div>
    );
}

export default function DashboardPage() {
    return (
        <main className="min-h-screen bg-slate-100 text-slate-900">
            <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 md:flex">
                <div className="px-2">
                    <Logo />
                </div>

                <nav className="mt-10 space-y-1">
                    {navigation.map((item) => (
                        <button
                            key={item.label}
                            type="button"
                            className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                                item.active
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                            }`}
                        >
                            <item.icon size={18} />
                            <span>{item.label}</span>
                            {item.count && (
                                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-indigo-600 px-1 text-[11px] text-white">
                                    {item.count}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>

                <div className="mt-auto">
                    <LogoutButton />
                </div>
            </aside>

            <section className="md:pl-64">
                <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
                    <div className="md:hidden">
                        <Logo />
                    </div>
                    <div className="hidden md:block">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Workspace</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-800">Personal dashboard</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            aria-label="Inbox"
                            className="relative grid h-10 w-10 place-items-center rounded-full text-slate-500 hover:bg-slate-50"
                        >
                            <Inbox size={19} />
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-indigo-600" />
                        </button>
                        <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                            AM
                        </div>
                    </div>
                </header>

                <div className="mx-auto max-w-6xl p-5 md:p-8">
                    <div className="mb-8">
                        <p className="text-sm text-slate-500">Monday, December 2</p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
                            Good morning, Alex
                        </h1>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {stats.map((stat) => (
                            <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                                <p className={`mt-3 text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                                <p className="mt-2 text-xs text-slate-400">{stat.note}</p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-900">Today&apos;s priorities</h2>
                                    <p className="mt-1 text-sm text-slate-400">Focus on what matters most</p>
                                </div>
                                <button type="button" className="text-sm font-semibold text-indigo-600">
                                    View all
                                </button>
                            </div>

                            <div className="mt-5 space-y-3">
                                {priorities.map(([title, category, time]) => (
                                    <button
                                        key={title}
                                        type="button"
                                        className="flex w-full items-center gap-4 rounded-xl border border-slate-100 p-4 text-left transition hover:border-indigo-100 hover:bg-indigo-50/30"
                                    >
                                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white">
                                            <CheckCircle2 size={17} className="text-slate-300" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-800">{title}</p>
                                            <p className="mt-1 text-xs text-slate-400">{category}</p>
                                        </div>
                                        <span className="ml-auto shrink-0 text-xs font-medium text-slate-500">{time}</span>
                                    </button>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-lg">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500">
                                <Sparkles size={18} fill="currentColor" />
                            </div>
                            <h2 className="mt-5 text-lg font-bold">AI Assistant</h2>
                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                I found 3 tasks you may want to prioritize before noon.
                            </p>
                            <button
                                type="button"
                                className="mt-6 flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-slate-900"
                            >
                                Open assistant
                                <ArrowRight size={15} />
                            </button>
                        </section>
                    </div>
                </div>
            </section>
        </main>
    );
}
