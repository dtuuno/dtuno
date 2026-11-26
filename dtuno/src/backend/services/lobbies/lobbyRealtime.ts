interface LobbyRealtimeServer {
    to(room: string): {
        emit(event: "lobbies:changed"): unknown;
    };
}

type LobbyRealtimeGlobal = typeof globalThis & {
    lobbyRealtimeServer?: LobbyRealtimeServer;
};

export function lobbyRoom(lobbyId: string): string {
    return `lobby:${lobbyId}`;
}

export function notifyLobbyChanges(lobbyId: string): void {
    const server = (globalThis as LobbyRealtimeGlobal).lobbyRealtimeServer;
    if (!server) {
        console.error("Lobby change notification could not be sent: WebSocket server is unavailable.");
        return;
    }
    server.to(lobbyRoom(lobbyId)).emit("lobbies:changed");
}
