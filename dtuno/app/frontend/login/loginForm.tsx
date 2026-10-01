"use client";

import { signIn, signOut } from "next-auth/react";
import { useState } from "react";

type SessionData = {
    user?: { id?: string; email?: string | null; name?: string | null };
} | null;

export default function LoginForm({ session }: { session: SessionData }) {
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

            if (result?.error) {
                setError("Invalid username or password");
                return;
            }

            window.location.reload();
        } finally {
            setLoading(false);
        }
    }

    if (session?.user) {
        return (
            <div className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h1 className="text-2xl font-bold text-center">Signed in</h1>
                <p className="text-center text-zinc-600 dark:text-zinc-400">
                    {session.user.email}
                </p>
                <dl className="space-y-2 rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-800/50">
                    <div>
                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">User ID</dt>
                        <dd className="break-all font-mono">{session.user.id}</dd>
                    </div>
                    <div>
                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Session</dt>
                        <dd className="break-all font-mono text-xs">
                            JWT session cookie issued by the server (encrypted, httpOnly).
                        </dd>
                    </div>
                </dl>
                <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                    Sign out
                </button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h1 className="mb-1 text-2xl font-bold text-center">
                {isRegister ? "Create account" : "Sign in"}
            </h1>
            <p className="mb-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                {isRegister ? "Register to start playing" : "Welcome back"}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label htmlFor="username" className="text-sm font-medium">
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-700"
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="password" className="text-sm font-medium">
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-700"
                    />
                </div>

                {isRegister && (
                    <div className="space-y-1">
                        <label htmlFor="confirmPassword" className="text-sm font-medium">
                            Confirm password
                        </label>
                        <input
                            id="confirmPassword"
                            type="password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-700"
                        />
                    </div>
                )}

                {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/50 dark:text-red-400">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                    {loading ? "Please wait…" : isRegister ? "Register" : "Sign in"}
                </button>
            </form>

            <button
                onClick={() => {
                    setIsRegister((v) => !v);
                    setError(null);
                }}
                className="mt-4 w-full text-center text-sm text-zinc-500 hover:underline dark:text-zinc-400"
            >
                {isRegister ? "Already have an account? Sign in" : "Need an account? Register"}
            </button>
        </div>
    );
}
