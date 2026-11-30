"use client";

import { signOut } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import type { LobbyEntity } from "@/src/backend/model/lobbyEntity";
import { useAppState } from "../state/appState";

type View = "home" | "browse" | "room";
type Action = "create" | "join" | "leave" | "delete" | "refresh" | "start";
type ApiError = {
    error?: {
        code?: string;
        message?: string;
    };
};

class LobbyRequestError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = "LobbyRequestError";
    }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...init?.headers },
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
        const payload = data as ApiError | null;
        throw new LobbyRequestError(
            payload?.error?.message ?? "The lobby request could not be completed.",
            response.status,
        );
    }
    return data as T;
}

function formatError(error: unknown): string {
    if (error instanceof LobbyRequestError && error.status === 401) {
        return "Your session has expired. Sign in again to continue.";
    }
    return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function PlayerBadge({
    username,
    isOwner,
}: {
    username: string;
    isOwner: boolean;
}) {
    return (
        <li className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-400 to-red-700 text-sm font-black text-white shadow-lg shadow-red-950/30">
                {username.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-white">{username}</span>
            {isOwner && (
                <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-200">
                    Host
                </span>
            )}
        </li>
    );
}

function PlayerSlots({ lobby }: { lobby: LobbyEntity }) {
    return (
        <ul className="grid gap-2 sm:grid-cols-2">
            {lobby.members.map((member) => (
                <PlayerBadge
                    key={member.id}
                    username={member.username}
                    isOwner={member.id === lobby.owner.id}
                />
            ))}
            {Array.from({ length: lobby.capacity - lobby.memberCount }, (_, index) => (
                <li
                    key={`open-seat-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 px-4 py-3 text-sm text-slate-500"
                >
                    <span className="grid size-9 place-items-center rounded-full border border-dashed border-white/15 text-lg">
                        +
                    </span>
                    Open seat
                </li>
            ))}
        </ul>
    );
}

export default function LobbyDashboard({
    username,
    userId,
}: {
    username: string;
    userId: string;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const { state, dispatch } = useAppState();
    const { lobby, lobbies } = state;
    const view: View = pathname === "/lobbies"
        ? "browse"
        : pathname.startsWith("/lobbies/")
            ? "room"
            : "home";
    const routeLobbyId = view === "room" ? pathname.split("/")[2] : undefined;
    const [action, setAction] = useState<Action | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [syncStatus, setSyncStatus] = useState<"connecting" | "current" | "reconnecting">("connecting");
    const [newLobbyName, setNewLobbyName] = useState("");
    const currentLobbyId = routeLobbyId ?? lobby?.id;

    function setView(nextView: View, lobbyId?: string, replace = false) {
        const selectedLobbyId = lobbyId ?? lobby?.id ?? routeLobbyId;
        const target = nextView === "browse"
            ? "/lobbies"
            : nextView === "room" && selectedLobbyId
                ? `/lobbies/${encodeURIComponent(selectedLobbyId)}`
                : "/";

        if (replace) {
            router.replace(target);
        } else {
            router.push(target);
        }
    }

    const loadAvailableLobbies = useCallback(async () => {
        const result = await requestJson<{ lobbies: LobbyEntity[] }>("/api/lobbies", {
            cache: "no-store",
        });
        dispatch({ type: "lobbies/set", lobbies: result.lobbies });
    }, [dispatch]);

    useEffect(() => {
        let active = true;
        const lobbyRequest = routeLobbyId
            ? requestJson<{ lobby: LobbyEntity }>(
                `/api/lobbies/${encodeURIComponent(routeLobbyId)}`,
                { cache: "no-store" },
            ).then(({ lobby: currentLobby }) => currentLobby)
            : requestJson<{ lobby: LobbyEntity | null }>("/api/lobbies/me", { cache: "no-store" })
                .then(({ lobby: currentLobby }) => currentLobby);

        lobbyRequest
            .then((currentLobby) => {
                if (active) {
                    dispatch({ type: "lobby/set", lobby: currentLobby });
                    setLoading(false);
                }
            })
            .catch((loadError: unknown) => {
                if (active) {
                    setError(formatError(loadError));
                    if (routeLobbyId && loadError instanceof LobbyRequestError && loadError.status === 404) {
                        router.replace("/lobbies");
                    }
                    setLoading(false);
                }
            });
        return () => {
            active = false;
        };
    }, [dispatch, routeLobbyId, router]);

    useEffect(() => {
        if (loading || (view !== "room" && view !== "browse")) {
            return;
        }

        let active = true;
        let requestInProgress = false;
        let syncQueued = false;
        let retryTimeout: number | undefined;

        async function syncView() {
            if (!active) {
                return;
            }
            if (requestInProgress) {
                syncQueued = true;
                return;
            }

            requestInProgress = true;
            try {
                if (view === "browse") {
                    const result = await requestJson<{ lobbies: LobbyEntity[] }>("/api/lobbies", {
                        cache: "no-store",
                    });
                    if (active) {
                        dispatch({ type: "lobbies/set", lobbies: result.lobbies });
                    }
                } else if (currentLobbyId) {
                    try {
                        const result = await requestJson<{ lobby: LobbyEntity }>(
                            `/api/lobbies/${encodeURIComponent(currentLobbyId)}`,
                            { cache: "no-store" },
                        );
                        if (active) {
                            dispatch({ type: "lobby/set", lobby: result.lobby });
                        }

                        const gameResult = await requestJson<{ game: unknown | null }>(
                            `/api/lobbies/${encodeURIComponent(currentLobbyId)}/game`,
                            { cache: "no-store" },
                        );
                        if (active && gameResult.game) {
                            router.replace(`/game/${encodeURIComponent(currentLobbyId)}`);
                            return;
                        }
                    } catch (requestError) {
                        if (!(requestError instanceof LobbyRequestError) || requestError.status !== 404) {
                            throw requestError;
                        }

                        const result = await requestJson<{ lobby: LobbyEntity | null }>(
                            "/api/lobbies/me",
                            { cache: "no-store" },
                        );
                        if (active) {
                            dispatch({ type: "lobby/set", lobby: result.lobby });
                            router.replace(
                                result.lobby
                                    ? `/lobbies/${encodeURIComponent(result.lobby.id)}`
                                    : "/",
                            );
                            if (!result.lobby) {
                                setError("This lobby is no longer available.");
                            }
                        }
                    }
                }

                if (active) {
                    setSyncStatus("current");
                }
            } catch (syncError) {
                if (active) {
                    setSyncStatus("reconnecting");
                    if (syncError instanceof LobbyRequestError && syncError.status === 401) {
                        setError(formatError(syncError));
                    }
                }
            } finally {
                requestInProgress = false;
                if (syncQueued) {
                    syncQueued = false;
                    void syncView();
                }
            }
        }

        const socket = io({
            autoConnect: false,
            transports: ["websocket"],
            auth: (callback) => {
                void requestJson<{ token: string }>("/api/lobbies/socket-token", {
                    method: "POST",
                }).then(
                    ({ token }) => callback({ token }),
                    (tokenError: unknown) => {
                        if (active && tokenError instanceof LobbyRequestError && tokenError.status === 401) {
                            setError(formatError(tokenError));
                        }
                        callback({ token: "" });
                    },
                );
            },
        });
        socket.on("connect", () => {
            setSyncStatus("current");
            void syncView();
        });
        socket.on("disconnect", () => {
            if (active) {
                setSyncStatus("reconnecting");
            }
        });
        socket.on("connect_error", () => {
            if (!active) {
                return;
            }
            setSyncStatus("reconnecting");
            if (!socket.active) {
                retryTimeout = window.setTimeout(() => socket.connect(), 2000);
            }
        });
        socket.on("lobbies:changed", () => void syncView());
        socket.connect();

        return () => {
            active = false;
            if (retryTimeout !== undefined) {
                window.clearTimeout(retryTimeout);
            }
            socket.disconnect();
        };
    }, [currentLobbyId, dispatch, loading, router, view]);

    async function runAction(nextAction: Action, task: () => Promise<void>) {
        setAction(nextAction);
        setError(null);
        try {
            await task();
        } catch (actionError) {
            setError(formatError(actionError));
        } finally {
            setAction(null);
        }
    }

    async function handleSignOut() {
        if (lobby) {
            try {
                await requestJson<void>(
                    `/api/lobbies/${encodeURIComponent(lobby.id)}/members/me`,
                    { method: "DELETE" },
                );
            } catch (leaveError) {
                console.error("Could not leave the lobby before signing out.", leaveError);
            }
        }
        await signOut({ redirect: false });
        dispatch({ type: "app/reset" });
        router.replace("/");
    }

    function openLobbyBrowser() {
        void runAction("refresh", async () => {
            await loadAvailableLobbies();
            setView("browse");
        });
    }

    function createLobby() {
        void runAction("create", async () => {
            const result = await requestJson<{ lobby: LobbyEntity }>("/api/lobbies", {
                method: "POST",
                body: JSON.stringify({ name: newLobbyName }),
            });
            setNewLobbyName("");
            dispatch({ type: "lobby/set", lobby: result.lobby });
            setView("room", result.lobby.id);
        });
    }

    function startGame() {
        if (!lobby) return;
        void runAction("start", async () => {
            await requestJson<{ game: unknown }>(
                `/api/lobbies/${encodeURIComponent(lobby.id)}/game`,
                { method: "POST", body: JSON.stringify({ action: "start" }) },
            );
            router.push(`/game/${encodeURIComponent(lobby.id)}`);
        });
    }

    function joinLobby(lobbyId: string) {
        void runAction("join", async () => {
            const result = await requestJson<{ lobby: LobbyEntity }>(
                `/api/lobbies/${encodeURIComponent(lobbyId)}/members`,
                { method: "POST" },
            );
            dispatch({ type: "lobby/set", lobby: result.lobby });
            setView("room", result.lobby.id);
        });
    }

    function leaveLobby() {
        if (!lobby) return;
        void runAction("leave", async () => {
            await requestJson<void>(
                `/api/lobbies/${encodeURIComponent(lobby.id)}/members/me`,
                { method: "DELETE" },
            );
            dispatch({ type: "lobby/set", lobby: null });
            setView("home", undefined, true);
        });
    }

    function goHome() {
        if (!lobby) {
            setView("home");
            return;
        }
        if (!window.confirm(`Do you want to leave "${lobby.name}"?`)) {
            return;
        }
        leaveLobby();
    }

    function deleteLobby() {
        if (!lobby) return;
        void runAction("delete", async () => {
            await requestJson<void>(`/api/lobbies/${encodeURIComponent(lobby.id)}`, {
                method: "DELETE",
            });
            dispatch({ type: "lobby/set", lobby: null });
            setView("home", undefined, true);
        });
    }

    const isBusy = action !== null || loading;

    return (
        <main className="relative flex min-h-screen flex-1 flex-col overflow-hidden bg-[#080b17] text-white">
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div className="absolute -left-40 -top-52 size-[32rem] rounded-full bg-red-700/15 blur-[110px]" />
                <div className="absolute -right-32 top-1/3 size-[28rem] rounded-full bg-indigo-600/15 blur-[120px]" />
                <div className="absolute bottom-[-20rem] left-1/3 size-[34rem] rounded-full bg-rose-800/10 blur-[120px]" />
            </div>

            <header className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-10">
                <button
                    type="button"
                    onClick={goHome}
                    aria-label="Back to home"
                    className="flex items-center gap-3 transition hover:opacity-80"
                >
                    <span className="grid size-10 rotate-[-8deg] place-items-center rounded-xl border border-white/30 bg-gradient-to-br from-red-500 via-rose-600 to-red-800 text-xs font-black tracking-tight shadow-lg shadow-red-950/50">
                        UNO
                    </span>
                    <span className="text-sm font-extrabold uppercase tracking-[0.24em] text-slate-200">
                        Lobbies
                    </span>
                </button>
                <div className="flex items-center gap-3">
                    {view !== "home" && (
                        <button
                            type="button"
                            onClick={goHome}
                            aria-label="Back to home"
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-white/25 hover:bg-white/5 hover:text-white"
                        >
                            ← Home
                        </button>
                    )}
                    <span className="hidden text-sm text-slate-400 sm:inline">
                        Playing as <strong className="text-slate-100">{username}</strong>
                    </span>
                    <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-white/25 hover:bg-white/5 hover:text-white"
                    >
                        Sign out
                    </button>
                </div>
            </header>

            <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-14">
                <div className="mb-9 max-w-2xl">
                    <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.32em] text-rose-300">
                        UNO
                    </p>
                    <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl">
                        Lobbies
                    </h1>
                    <p className="mt-4 max-w-lg text-base leading-7 text-slate-400">
                        Create a lobby with a name of your own, or join one that has space
                        available. Each lobby supports up to four players.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-red-400/20 bg-red-950/50 px-4 py-3 text-sm text-red-200"
                    >
                        <span>{error}</span>
                        {error.includes("session has expired") && (
                            <button
                                type="button"
                                onClick={() => void handleSignOut()}
                                className="shrink-0 font-bold underline underline-offset-4"
                            >
                                Sign in
                            </button>
                        )}
                    </div>
                )}

                {loading ? (
                    <section
                        aria-label="Loading your lobby"
                        className="grid min-h-64 place-items-center rounded-3xl border border-white/10 bg-white/[0.03]"
                    >
                        <div className="flex items-center gap-3 text-sm font-semibold text-slate-400">
                            <span className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-rose-400" />
                            Loading lobby…
                        </div>
                    </section>
                ) : view === "room" && lobby ? (
                    <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 shadow-2xl shadow-black/30">
                        <div className="flex flex-col justify-between gap-5 border-b border-white/10 bg-gradient-to-r from-red-950/60 via-slate-900/70 to-indigo-950/40 p-6 sm:flex-row sm:items-center sm:p-8">
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-300">
                                        Waiting
                                    </span>
                                </div>
                                <h2 className="truncate text-2xl font-black tracking-tight sm:text-3xl">
                                    {lobby.name}
                                </h2>
                                <p className="mt-2 text-sm text-slate-400">
                                    Hosted by {lobby.owner.username}
                                </p>
                            </div>
                            <div className="flex items-end gap-3">
                                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-center">
                                    <p className="text-2xl font-black tabular-nums">
                                        {lobby.memberCount}
                                        <span className="text-slate-500">/{lobby.capacity}</span>
                                    </p>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                        Players
                                    </p>
                                </div>
                                <span
                                    className="text-xs text-slate-400"
                                    aria-live="polite"
                                >
                                    {syncStatus === "current"
                                        ? "Live updates"
                                        : syncStatus === "connecting"
                                          ? "Connecting…"
                                          : "Reconnecting…"}
                                </span>
                            </div>
                        </div>

                        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_280px]">
                            <div>
                                <div className="mb-4 flex items-center justify-between">
                                    <h3 className="text-sm font-extrabold uppercase tracking-[0.16em] text-slate-300">
                                        Players
                                    </h3>
                                    <span className="text-xs text-slate-500">
                                        {lobby.memberCount}/{lobby.capacity} players
                                    </span>
                                </div>
                                <PlayerSlots lobby={lobby} />
                            </div>

                            <aside className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                <div className="flex-1">
                                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500">
                                        Game controls
                                    </p>
                                    <button
                                        type="button"
                                        onClick={startGame}
                                        disabled={isBusy || lobby.memberCount < 2 || lobby.owner.id !== userId}
                                        title={lobby.memberCount < 2 ? "At least two players are required" : undefined}
                                        className="mt-4 w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-3 text-sm font-black text-white transition hover:from-rose-500 hover:to-red-500 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-white/50"
                                    >
                                        {action === "start" ? "Starting…" : lobby.owner.id === userId ? "Start game" : "Waiting for host"}
                                    </button>
                                    <p className="mt-3 text-xs leading-5 text-slate-500">
                                        {lobby.memberCount < 2
                                            ? "Invite at least one more player. Games support 2–4 players."
                                            : "The lobby host can start a game with the players currently here."}
                                    </p>
                                </div>
                                <div className="mt-6 grid gap-2">
                                    {lobby.owner.id === userId && (
                                        <button
                                            type="button"
                                            onClick={deleteLobby}
                                            disabled={isBusy}
                                            className="rounded-xl border border-red-400/20 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
                                        >
                                            {action === "delete" ? "Deleting…" : "Delete lobby"}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={leaveLobby}
                                        disabled={isBusy}
                                        className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                                    >
                                        {action === "leave" ? "Leaving…" : "Leave lobby"}
                                    </button>
                                </div>
                            </aside>
                        </div>
                    </section>
                ) : view === "browse" ? (
                    <section className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/30 sm:p-8">
                        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div>
                                <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.24em] text-rose-300">
                                    Available lobbies
                                </p>
                                <h2 className="text-2xl font-black sm:text-3xl">
                                    Join a lobby
                                </h2>
                                <p className="mt-2 text-sm text-slate-400">
                                    Choose a lobby with available space. Full lobbies are not listed.
                                </p>
                                <p className="mt-2 text-xs text-slate-500" aria-live="polite">
                                    {syncStatus === "current"
                                        ? "List updates automatically"
                                        : "Reconnecting…"}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        void runAction("refresh", loadAvailableLobbies)
                                    }
                                    disabled={isBusy}
                                    className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/5 disabled:opacity-50"
                                >
                                    {action === "refresh" ? "Refreshing…" : "Refresh"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setView("home")}
                                    className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold text-slate-400 transition hover:bg-white/5 hover:text-white"
                                >
                                    Back
                                </button>
                            </div>
                        </div>

                        {lobbies.length === 0 ? (
                            <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 text-center">
                                <div>
                                    <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-white/5 text-2xl">
                                        ♠
                                    </span>
                                    <h3 className="font-bold text-slate-200">No available lobbies</h3>
                                    <p className="mt-2 text-sm text-slate-500">
                                        Create a lobby to make it available for other players.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setView("home")}
                                        className="mt-5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-rose-500"
                                    >
                                        Create a lobby
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <ul className="grid gap-3 md:grid-cols-2">
                                {lobbies.map((availableLobby) => (
                                    <li
                                        key={availableLobby.id}
                                        className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-rose-300/20 hover:bg-white/[0.05]"
                                    >
                                        <div>
                                            <div className="mb-4 flex items-center justify-between gap-4">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/80 to-violet-700/80 font-black">
                                                        {availableLobby.owner.username
                                                            .slice(0, 1)
                                                            .toUpperCase()}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-extrabold text-white">
                                                            {availableLobby.name}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            Hosted by {availableLobby.owner.username}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="shrink-0 rounded-lg bg-white/5 px-3 py-2 text-sm font-black tabular-nums text-slate-200">
                                                    {availableLobby.memberCount}/{availableLobby.capacity}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {availableLobby.members.map((member) => (
                                                    <span
                                                        key={member.id}
                                                        className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-400"
                                                    >
                                                        {member.username}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => joinLobby(availableLobby.id)}
                                            disabled={isBusy}
                                            className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-rose-100 disabled:opacity-50"
                                        >
                                            {action === "join" ? "Joining…" : "Join this lobby"}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ) : (
                    <div className="grid gap-4">
                        {lobby && (
                            <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-300/20 bg-emerald-950/30 p-5 sm:flex-row sm:items-center">
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-300">
                                        Your lobby
                                    </p>
                                    <p className="mt-1 truncate text-lg font-black text-white">
                                        {lobby.name}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {lobby.memberCount}/{lobby.capacity} players · hosted by{" "}
                                        {lobby.owner.username}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setView("room")}
                                    className="shrink-0 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-black text-emerald-950 transition hover:bg-emerald-400"
                                >
                                    Return to lobby
                                </button>
                            </section>
                        )}
                        <section className="grid gap-4 sm:grid-cols-2">
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    createLobby();
                                }}
                                className="group relative flex min-h-56 flex-col overflow-hidden rounded-3xl border border-rose-300/20 bg-gradient-to-br from-red-900/70 via-rose-950/60 to-slate-950 p-7 text-left shadow-xl shadow-red-950/20 transition hover:-translate-y-1 hover:border-rose-300/40"
                            >
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-7 -top-8 rotate-12 text-[11rem] font-black leading-none text-white/[0.04] transition group-hover:text-white/[0.08]"
                                >
                                    +
                                </span>
                                <span className="relative grid size-12 place-items-center rounded-2xl bg-rose-400/15 text-3xl font-light text-rose-200 ring-1 ring-rose-200/20">
                                    +
                                </span>
                                <span className="relative mt-8 block text-xl font-black">
                                    Create a lobby
                                </span>
                                <span className="relative mt-2 block max-w-xs text-sm leading-6 text-rose-100/60">
                                    Give it a name. You will be its owner, with space for three
                                    more players.
                                </span>
                                <input
                                    type="text"
                                    value={newLobbyName}
                                    onChange={(event) => setNewLobbyName(event.target.value)}
                                    maxLength={40}
                                    placeholder="Lobby name, e.g. Friday night UNO"
                                    aria-label="Lobby name"
                                    className="relative mt-5 w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm font-semibold text-white outline-none transition placeholder:font-normal placeholder:text-rose-100/30 focus:border-rose-300/40"
                                />
                                <button
                                    type="submit"
                                    disabled={isBusy}
                                    className="relative mt-3 w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-rose-500 disabled:opacity-50"
                                >
                                    {action === "create" ? "Creating…" : "Create lobby"}
                                </button>
                            </form>
                            <button
                                type="button"
                                onClick={openLobbyBrowser}
                                disabled={isBusy}
                                className="group relative min-h-56 overflow-hidden rounded-3xl border border-indigo-300/15 bg-gradient-to-br from-indigo-950/80 via-slate-900/80 to-slate-950 p-7 text-left shadow-xl shadow-indigo-950/20 transition hover:-translate-y-1 hover:border-indigo-300/35 disabled:opacity-50"
                            >
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-5 -top-9 rotate-[-10deg] text-[11rem] font-black leading-none text-indigo-100/[0.04] transition group-hover:text-indigo-100/[0.08]"
                                >
                                    ♠
                                </span>
                                <span className="relative grid size-12 place-items-center rounded-2xl bg-indigo-300/10 text-2xl text-indigo-200 ring-1 ring-indigo-200/15">
                                    ♠
                                </span>
                                <span className="relative mt-8 block text-xl font-black">
                                    {action === "refresh" ? "Loading…" : "Join a lobby"}
                                </span>
                                <span className="relative mt-2 block max-w-xs text-sm leading-6 text-indigo-100/55">
                                    View the public lobby list and join a lobby with open space.
                                </span>
                            </button>
                        </section>
                    </div>
                )}

                <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-600 sm:flex-row">
                    <span>UNO lobbies</span>
                    <span>Maximum 4 players per lobby</span>
                </footer>
            </div>
        </main>
    );
}
