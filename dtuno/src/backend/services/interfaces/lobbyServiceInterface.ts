import type { LobbyEntity } from "../../model/lobbyEntity";

export interface LobbyServiceInterface {
    createLobby(userId: number): Promise<LobbyEntity>;
    listAvailableLobbies(): Promise<LobbyEntity[]>;
    getLobby(lobbyId: string): Promise<LobbyEntity>;
    joinLobby(lobbyId: string, userId: number): Promise<LobbyEntity>;
    leaveLobby(lobbyId: string, userId: number): Promise<void>;
    deleteLobby(lobbyId: string, userId: number): Promise<void>;
}
