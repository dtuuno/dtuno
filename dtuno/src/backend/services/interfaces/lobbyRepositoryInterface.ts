import type { LobbyEntity } from "../../model/lobbyEntity";

export interface LobbyRepository {
    create(userId: number, name: string): Promise<LobbyEntity>;
    listAvailable(): Promise<LobbyEntity[]>;
    findForUser(userId: number): Promise<LobbyEntity | null>;
    findById(lobbyId: string): Promise<LobbyEntity | null>;
    join(lobbyId: string, userId: number): Promise<LobbyEntity>;
    leave(lobbyId: string, userId: number): Promise<void>;
    delete(lobbyId: string, userId: number): Promise<void>;
}
