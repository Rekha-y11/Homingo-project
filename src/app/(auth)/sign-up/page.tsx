"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
    const supabase = createClient();
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function handleSignup(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        const { data, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: name },
                emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
            },
        });

        setLoading(false);
        if (authError) {
            setError(authError.message);
        } else if (data.session) {
            router.replace("/dashboard");
            router.refresh();
        } else {
            setSuccess("Account created. Check your email to verify your account.");
        }
    }

    return (
        <main className="grid min-h-screen bg-slate-50 lg:grid-cols-[1.08fr_0.92fr]">
            <section className="relative hidden overflow-hidden bg-slate-950 p-12 lg:flex lg:flex-col lg:justify-between">
                <div className="absolute -right-24 top-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
                <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
                <div className="relative flex items-center gap-2.5 text-white">
                    <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500">
                        <Sparkles size={18} fill="currentColor" />
                    </div>
                    <span className="text-xl font-bold">RUUP</span>
                </div>
                <div className="relative max-w-xl">
                    <p className="mb-5 text-sm font-semibold uppercase tracking-[0.22em] text-indigo-300">
                        Your AI operations workspace
                    </p>
                    <h1 className="text-5xl font-semibold leading-[1.08] text-white">
                        Turn busywork into <span className="text-indigo-400">momentum.</span>
                    </h1>
                    <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
                        Plan work, stay on top of approvals, and let your AI assistant handle the details.
                    </p>
                </div>
                <div className="relative flex items-center gap-3 text-sm text-slate-400">
                    <CheckCircle2 size={17} className="text-emerald-400" />
                    Secure, private and built for modern teams
                </div>
            </section>

            <section className="flex items-center justify-center px-6 py-10">
                <div className="w-full max-w-md">
                    <div className="mb-10 lg:hidden">
                        <div className="flex items-center gap-2.5">
                            <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white">
                                <Sparkles size={18} fill="currentColor" />
                            </div>
                            <span className="text-xl font-bold tracking-tight text-slate-900">RUUP</span>
                        </div>
                    </div>
                    <div className="mb-8">
                        <p className="mb-2 text-sm font-semibold text-indigo-600">GET STARTED</p>
                        <h2 className="text-3xl font-bold text-slate-950">Create your account</h2>
                        <p className="mt-2 text-slate-500">Start organizing work with your AI assistant.</p>
                    </div>

                    <form onSubmit={handleSignup} className="space-y-4">
                        <label className="block">
                            <span className="mb-2 block text-sm font-medium text-slate-700">Full name</span>
                            <input
                                type="text"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Alex Morgan"
                                autoComplete="name"
                                required
                                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                            />
                        </label>
                        <label className="block">
                            <span className="mb-2 block text-sm font-medium text-slate-700">Email address</span>
                            <input
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="you@company.com"
                                autoComplete="email"
                                required
                                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                            />
                        </label>
                        <label className="block">
                            <span className="mb-2 block text-sm font-medium text-slate-700">Password</span>
                            <input
                                type="password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="At least 8 characters"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                            />
                        </label>

                        {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
                        {success && <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}

                        <button
                            type="submit"
                            disabled={loading}
                            className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Creating account..." : "Create account"}
                            {!loading && <ArrowRight size={17} className="transition group-hover:translate-x-0.5" />}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-slate-500">
                        Already have an account?{" "}
                        <Link href="/login" className="font-semibold text-indigo-600">
                            Log in
                        </Link>
                    </p>
                </div>
            </section>
        </main>
    );
}
