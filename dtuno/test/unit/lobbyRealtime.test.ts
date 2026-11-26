import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyGameChanges, notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";

type RealtimeGlobal = typeof globalThis & { lobbyRealtimeServer?: unknown };

function fakeServer() {
    const emit = vi.fn();
    const to = vi.fn(() => ({ emit }));
    (globalThis as RealtimeGlobal).lobbyRealtimeServer = { to };
    return { to, emit };
}

describe("lobby realtime notifications", () => {
    afterEach(() => {
        delete (globalThis as RealtimeGlobal).lobbyRealtimeServer;
    });

    // The room names are the ones server.mjs joins sockets to.
    it("sends lobby changes to the shared lobbies room and the lobby's own room", () => {
        const { to, emit } = fakeServer();

        notifyLobbyChanges("lobby-1");

        expect(to).toHaveBeenCalledExactlyOnceWith(["lobbies", "lobby:lobby-1"]);
        expect(emit).toHaveBeenCalledExactlyOnceWith("lobbies:changed");
    });

    it("sends game moves only to the lobby's own room", () => {
        const { to, emit } = fakeServer();

        notifyGameChanges("lobby-1");

        expect(to).toHaveBeenCalledExactlyOnceWith("lobby:lobby-1");
        expect(emit).toHaveBeenCalledExactlyOnceWith("lobbies:changed");
    });

    it("logs instead of throwing when the WebSocket server is not running", () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        expect(() => notifyLobbyChanges("lobby-1")).not.toThrow();
        expect(consoleError).toHaveBeenCalledOnce();
    });
});
