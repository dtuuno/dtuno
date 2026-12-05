"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
} from "@/src/backend/services/authentication/passwordPolicy";

export default function LoginForm() {
    const router = useRouter();
    const [isRegister, setIsRegister] = useState(false);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);

        if (isRegister && password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);

        try {
            if (isRegister) {
                const res = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password }),
                });

                const data = (await res.json().catch(() => ({}))) as { error?: string };

                if (!res.ok) {
                    setError(data.error ?? "Registration failed");
                    return;
                }
            }

            const result = await signIn("credentials", {
                username,
                password,
                redirect: false,
            });

            if (result?.status === 429) {
                setError("Too many authentication attempts. Try again later.");
                return;
            }

            if (result?.error) {
                setError("Invalid username or password");
                return;
            }

            // The form only renders on "/", so re-rendering the page with the
            // new session shows the lobby home without leaving the base URL.
            router.refresh();
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="relative z-10 w-full max-w-sm rounded-3xl border border-white/10 bg-slate-950/70 p-8 shadow-2xl shadow-black/30">
            <span
                aria-hidden="true"
                className="mx-auto mb-5 grid size-12 rotate-[-8deg] place-items-center rounded-xl border border-white/30 bg-gradient-to-br from-red-500 via-rose-600 to-red-800 text-xs font-black tracking-tight shadow-lg shadow-red-950/50"
            >
                UNO
            </span>
            <h1 className="mb-1 text-center text-2xl font-black tracking-tight text-white">
                {isRegister ? "Create account" : "Sign in"}
            </h1>
            <p className="mb-6 text-center text-sm text-slate-400">
                {isRegister ? "Register to start playing" : "Welcome back"}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label htmlFor="username" className="text-sm font-semibold text-slate-200">
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-300/40"
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="password" className="text-sm font-semibold text-slate-200">
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={isRegister ? PASSWORD_MIN_LENGTH : undefined}
                        maxLength={isRegister ? PASSWORD_MAX_LENGTH : undefined}
                        aria-describedby={isRegister ? "passwordHint" : undefined}
                        className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-300/40"
                    />
                    {isRegister && (
                        <p id="passwordHint" className="text-xs text-slate-500">
                            {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters. A few
                            unrelated words work well.
                        </p>
                    )}
                </div>

                {isRegister && (
                    <div className="space-y-1">
                        <label htmlFor="confirmPassword" className="text-sm font-semibold text-slate-200">
                            Confirm password
                        </label>
                        <input
                            id="confirmPassword"
                            type="password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-300/40"
                        />
                    </div>
                )}

                {error && (
                    <p className="rounded-xl border border-red-400/20 bg-red-950/50 px-4 py-3 text-sm text-red-200">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-rose-500 disabled:opacity-50"
                >
                    {loading ? "Please wait…" : isRegister ? "Register" : "Sign in"}
                </button>
            </form>

            <button
                onClick={() => {
                    setIsRegister((v) => !v);
                    setError(null);
                }}
                className="mt-4 w-full text-center text-sm text-slate-400 transition hover:text-white hover:underline"
            >
                {isRegister ? "Already have an account? Sign in" : "Need an account? Register"}
            </button>
        </div>
    );
}
