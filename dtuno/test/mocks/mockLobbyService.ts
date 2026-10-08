import { vi } from "vitest";
import type { LobbyServiceInterface } from "@/src/backend/services/interfaces/lobbyServiceInterface";

export class MockLobbyService implements LobbyServiceInterface {
    readonly createLobby = vi.fn<LobbyServiceInterface["createLobby"]>();
    readonly listAvailableLobbies = vi.fn<LobbyServiceInterface["listAvailableLobbies"]>();
    readonly getUserLobby = vi.fn<LobbyServiceInterface["getUserLobby"]>();
    readonly getLobby = vi.fn<LobbyServiceInterface["getLobby"]>();
    readonly joinLobby = vi.fn<LobbyServiceInterface["joinLobby"]>();
    readonly leaveLobby = vi.fn<LobbyServiceInterface["leaveLobby"]>();
    readonly deleteLobby = vi.fn<LobbyServiceInterface["deleteLobby"]>();

    reset() {
        this.createLobby.mockReset();
        this.listAvailableLobbies.mockReset();
        this.getUserLobby.mockReset();
        this.getLobby.mockReset();
        this.joinLobby.mockReset();
        this.leaveLobby.mockReset();
        this.deleteLobby.mockReset();
    }
}
