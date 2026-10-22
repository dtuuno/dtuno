import type { LobbyEntity } from "../../model/lobbyEntity";

export interface LobbyServiceInterface {
    createLobby(userId: number, name?: string): Promise<LobbyEntity>;
    listAvailableLobbies(): Promise<LobbyEntity[]>;
    getUserLobby(userId: number): Promise<LobbyEntity | null>;
    getLobby(lobbyId: string): Promise<LobbyEntity>;
    joinLobby(lobbyId: string, userId: number): Promise<LobbyEntity>;
    leaveLobby(lobbyId: string, userId: number): Promise<void>;
    deleteLobby(lobbyId: string, userId: number): Promise<void>;
}
