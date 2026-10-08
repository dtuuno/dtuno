interface LobbyRealtimeServer {
    emit(event: "lobbies:changed"): unknown;
}

type LobbyRealtimeGlobal = typeof globalThis & {
    lobbyRealtimeServer?: LobbyRealtimeServer;
};

export function notifyLobbyChanges(): void {
    const server = (globalThis as LobbyRealtimeGlobal).lobbyRealtimeServer;
    if (!server) {
        console.error("Lobby change notification could not be sent: WebSocket server is unavailable.");
        return;
    }
    server.emit("lobbies:changed");
}
