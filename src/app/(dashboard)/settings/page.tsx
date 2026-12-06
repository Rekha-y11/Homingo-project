"use client";

import { useEffect, useState } from "react";
import {
    UserRound,
    Mail,
    Shield,
    Bell,
    Link2,
    CheckCircle2,
    ExternalLink,
    Save,
    Unplug,
} from "lucide-react";

type ConnectedAccount = { provider: string; email: string };
type NotificationPreferences = {
    approvals: boolean;
    reminders: boolean;
    digest: boolean;
};

export default function SettingsPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [saved, setSaved] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [notifications, setNotifications] = useState<NotificationPreferences>(() => {
        if (typeof window === "undefined") {
            return { approvals: true, reminders: true, digest: false };
        }
        try {
            const stored = window.localStorage.getItem("ruup-notifications");
            return stored
                ? { approvals: true, reminders: true, digest: false, ...JSON.parse(stored) }
                : { approvals: true, reminders: true, digest: false };
        } catch {
            window.localStorage.removeItem("ruup-notifications");
            return { approvals: true, reminders: true, digest: false };
        }
    });
    const [googleAccount, setGoogleAccount] = useState<ConnectedAccount | null>(null);
    const [loadingGoogle, setLoadingGoogle] = useState(true);
    const [disconnecting, setDisconnecting] = useState(false);
    const [integrationError, setIntegrationError] = useState("");

    useEffect(() => {
        async function loadConnectedAccount() {
            const googleStatus = new URLSearchParams(window.location.search).get("google");
            if (googleStatus === "missing_refresh_token") {
                setIntegrationError(
                    "Google did not provide ongoing access. Please reconnect and approve the requested permissions."
                );
            } else if (googleStatus === "cancelled") {
                setIntegrationError("Google connection was cancelled.");
            }

            try {
                const response = await fetch("/api/connected-accounts");
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Unable to load connected accounts.");
                }

                setGoogleAccount(
                    result.accounts.find((account: ConnectedAccount) => account.provider === "google") ?? null
                );
            } catch (error) {
                setIntegrationError(
                    error instanceof Error ? error.message : "Unable to load connected accounts."
                );
            } finally {
                setLoadingGoogle(false);
            }
        }

        void loadConnectedAccount();
    }, []);

    useEffect(() => {
        async function loadProfile() {
            try {
                const response = await fetch("/api/profile");
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || "Unable to load profile.");
                setName(result.profile.name);
                setEmail(result.profile.email);
            } catch (error) {
                setProfileError(error instanceof Error ? error.message : "Unable to load profile.");
            }
        }

        void loadProfile();
    }, []);

    async function saveProfile(event: React.FormEvent) {
        event.preventDefault();
        setSavingProfile(true);
        setProfileError("");

        try {
            const response = await fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to save profile.");
            setName(result.profile.name);
            setSaved(true);
            window.setTimeout(() => setSaved(false), 2500);
        } catch (error) {
            setProfileError(error instanceof Error ? error.message : "Unable to save profile.");
        } finally {
            setSavingProfile(false);
        }
    }

    function updateNotification(key: keyof typeof notifications, checked: boolean) {
        setNotifications(old => {
            const next = { ...old, [key]: checked };
            window.localStorage.setItem("ruup-notifications", JSON.stringify(next));
            return next;
        });
    }

    async function disconnectGoogle() {
        setDisconnecting(true);
        setIntegrationError("");

        try {
            const response = await fetch("/api/connected-accounts", { method: "DELETE" });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Unable to disconnect Google account.");
            }
            setGoogleAccount(null);
            if (result.warning) setIntegrationError(result.warning);
        } catch (error) {
            setIntegrationError(
                error instanceof Error ? error.message : "Unable to disconnect Google account."
            );
        } finally {
            setDisconnecting(false);
        }
    }

    const googleConnected = Boolean(googleAccount);

    return (
        <div className="space-y-7">
            <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Shield size={14} /> Your workspace
                </div>
                <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
                <p className="mt-2 text-sm text-slate-500">
                    Manage your account, connected services and preferences.
                </p>
            </div>
            <div className="grid gap-5 xl:grid-cols-[220px_1fr]">
                <nav className="h-fit rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
                    {[
                        { icon: UserRound, label: "Profile", id: "profile" },
                        { icon: Link2, label: "Integrations", id: "integrations" },
                        { icon: Bell, label: "Notifications", id: "notifications" },
                        { icon: Shield, label: "Privacy & security", id: "privacy" },
                    ].map(({ icon: Icon, label, id }) => (
                        <a
                            key={id}
                            href={`#${id}`}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                        >
                            <Icon size={16} /> {label}
                        </a>
                    ))}
                </nav>
                <div className="space-y-5">
                    <section
                        id="profile"
                        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-5">
                            <h2 className="font-semibold">Profile information</h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Your personal details and account identity.
                            </p>
                        </div>
                        <form onSubmit={saveProfile} className="max-w-xl space-y-4">
                            <label className="block text-xs font-medium text-slate-600">
                                Full name
                                <input
                                    value={name}
                                    onChange={event => setName(event.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-300"
                                />
                            </label>
                            <label className="block text-xs font-medium text-slate-600">
                                Email address
                                <div className="relative mt-1.5">
                                    <Mail
                                        size={15}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        type="email"
                                        value={email}
                                        readOnly
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm text-slate-500 outline-none"
                                    />
                                </div>
                            </label>
                            <button disabled={savingProfile} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                                <Save size={14} /> {savingProfile ? "Saving..." : "Save changes"}
                            </button>
                            {saved && (
                                <span className="ml-3 text-xs font-medium text-emerald-600">
                                    Profile changes saved.
                                </span>
                            )}
                            {profileError && <p role="alert" className="text-xs text-rose-600">{profileError}</p>}
                        </form>
                    </section>

                    <section
                        id="integrations"
                        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-5">
                            <h2 className="font-semibold">Connected services</h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Give RUUP access to the tools you use every day.
                            </p>
                        </div>
                        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-blue-600 shadow-sm ring-1 ring-slate-100">
                                    G
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Google Workspace</p>
                                    <p className="mt-1 text-xs text-slate-400">Gmail and Google Calendar</p>
                                    <span
                                        className={`mt-2 inline-flex items-center gap-1 text-[10px] font-semibold ${
                                            googleConnected ? "text-emerald-600" : "text-slate-400"
                                        }`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                googleConnected ? "bg-emerald-500" : "bg-slate-300"
                                            }`}
                                        />
                                        {loadingGoogle
                                            ? "Checking connection..."
                                            : googleConnected
                                              ? `Connected${googleAccount?.email ? ` · ${googleAccount.email}` : ""}`
                                              : "Not connected"}
                                    </span>
                                </div>
                            </div>
                            {googleConnected ? (
                                <button
                                    onClick={disconnectGoogle}
                                    disabled={disconnecting}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <Unplug size={14} />
                                    {disconnecting ? "Disconnecting..." : "Disconnect"}
                                </button>
                            ) : (
                                <a
                                    href="/api/google/connect"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
                                >
                                    Connect Google <ExternalLink size={13} />
                                </a>
                            )}
                        </div>
                        {integrationError && (
                            <p role="alert" className="mt-3 text-xs text-rose-600">
                                {integrationError}
                            </p>
                        )}
                        <p className="mt-3 text-[11px] leading-5 text-slate-400">
                            Gmail and Calendar access is handled on the server. You can revoke access here at any time.
                        </p>
                    </section>

                    <section
                        id="notifications"
                        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-5">
                            <h2 className="font-semibold">Notifications</h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Choose which updates RUUP should surface.
                            </p>
                        </div>
                        <div className="space-y-4">
                            {[
                                { key: "approvals", title: "Approval requests", desc: "When an action needs your permission." },
                                { key: "reminders", title: "Task reminders", desc: "When a task is approaching its due date." },
                                { key: "digest", title: "Daily summary", desc: "A daily overview of your schedule and priorities." },
                            ].map(item => (
                                <label key={item.key} className="flex items-center justify-between gap-4">
                                    <span>
                                        <span className="block text-sm font-medium text-slate-700">{item.title}</span>
                                        <span className="mt-1 block text-xs text-slate-400">{item.desc}</span>
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={notifications[item.key as keyof typeof notifications]}
                                        onChange={event => updateNotification(item.key as keyof typeof notifications, event.target.checked)}
                                        className="h-4 w-4 accent-indigo-600"
                                    />
                                </label>
                            ))}
                        </div>
                    </section>

                    <section
                        id="privacy"
                        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
                    >
                        <div className="flex items-start gap-3">
                            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                                <Shield size={18} />
                            </div>
                            <div>
                                <h2 className="font-semibold">Privacy & security</h2>
                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                    Google credentials are encrypted at rest and never sent to the browser. Email sending is not enabled; future sending actions will require approval.
                                </p>
                                <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700">
                                    <CheckCircle2 size={15} /> Approval-first design
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
