interface LobbyRealtimeServer {
    to(room: string | string[]): {
        emit(event: "lobbies:changed"): unknown;
    };
}

type LobbyRealtimeGlobal = typeof globalThis & {
    lobbyRealtimeServer?: LobbyRealtimeServer;
};

// server.mjs joins sockets to these rooms; keep the names in sync with it.
export const LOBBIES_ROOM = "lobbies";

export function lobbyRoom(lobbyId: string): string {
    return `lobby:${lobbyId}`;
}

/** For changes that affect the lobby list: create, join, leave, delete and start. */
export function notifyLobbyChanges(lobbyId: string): void {
    emitChange([LOBBIES_ROOM, lobbyRoom(lobbyId)]);
}

/** For moves in a running game, which only that lobby's members need to see. */
export function notifyGameChanges(lobbyId: string): void {
    emitChange(lobbyRoom(lobbyId));
}

function emitChange(rooms: string | string[]): void {
    const server = (globalThis as LobbyRealtimeGlobal).lobbyRealtimeServer;
    if (!server) {
        console.error("Lobby change notification could not be sent: WebSocket server is unavailable.");
        return;
    }
    server.to(rooms).emit("lobbies:changed");
}
