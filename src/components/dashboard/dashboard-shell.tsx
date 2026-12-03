"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity, Bell, Bot, CalendarDays, CheckCheck, ChevronDown,
  CircleHelp, Inbox, LayoutDashboard, ListTodo, LogOut, Menu,
  Settings, ShieldCheck, Sparkles, X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Assistant", href: "/assistant", icon: Bot },
  { label: "Inbox", href: "/inbox", icon: Inbox },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Tasks", href: "/tasks", icon: ListTodo },
  { label: "Approvals", href: "/approvals", icon: ShieldCheck },
];

function initials(email: string) {
  return email ? email.slice(0, 2).toUpperCase() : "PP";
}

export default function DashboardShell({
  children,
  email,
}: {
  children: ReactNode;
  email: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLoggingOut(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/40">
            <Sparkles size={19} />
          </div>
          <div>
            <div className="text-[15px] font-bold tracking-wide text-white">RUUP</div>
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">Personal operations</div>
          </div>
        </Link>
        <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <div className="px-4 pt-7">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                  active
                    ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-inset ring-indigo-400/20"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.label === "Approvals" && (
                  <span className="ml-auto rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">3</span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4">
        <div className="mb-3 rounded-2xl border border-indigo-400/15 bg-gradient-to-br from-indigo-500/15 to-violet-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-indigo-300">
            <Activity size={15} />
            <span className="text-[11px] font-semibold">Your staff is ready</span>
          </div>
          <p className="text-xs leading-5 text-slate-400">Connect your Google account to let RUUP help manage your day.</p>
          <Link href="/settings" className="mt-3 inline-flex text-xs font-semibold text-indigo-300 hover:text-indigo-200">Set up integrations →</Link>
        </div>
        <Link href="/settings" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-slate-400 hover:bg-white/[0.06] hover:text-white">
          <Settings size={17} /> Settings
        </Link>
        <button className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-slate-400 hover:bg-white/[0.06] hover:text-white">
          <CircleHelp size={17} /> Help & support
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] bg-[#111827] lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-[#111827] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden" aria-label="Open navigation">
              <Menu size={19} />
            </button>
            <div>
              <p className="text-xs font-medium text-slate-400">Workspace / <span className="text-slate-600">{navigation.find(n => pathname.startsWith(n.href) && n.href !== "/dashboard")?.label ?? "Overview"}</span></p>
              <p className="hidden text-sm font-semibold text-slate-800 sm:block">Good to see you again</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-500 ring-2 ring-white" />
            </button>
            <div className="relative">
              <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials(email)}</div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[150px] truncate text-xs font-semibold text-slate-800">{email || "RUUP user"}</p>
                  <p className="text-[10px] text-slate-400">Personal workspace</p>
                </div>
                <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  <Link href="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><Settings size={15} /> Settings</Link>
                  <button onClick={logout} disabled={loggingOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"><LogOut size={15} /> {loggingOut ? "Signing out..." : "Log out"}</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-7 lg:p-9">
          {children}
        </main>
        <footer className="px-7 pb-6 text-center text-[11px] text-slate-400">RUUP · Your personal operations assistant</footer>
      </div>
    </div>
  );
}
