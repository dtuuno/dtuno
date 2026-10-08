import type { LobbyEntity } from "../../model/lobbyEntity";
import type { LobbyServiceInterface } from "../interfaces/lobbyServiceInterface";
import type { LobbyRepository } from "../interfaces/lobbyRepositoryInterface";
import { LobbyError } from "./lobbyError";

export class LobbyService implements LobbyServiceInterface {
    constructor(private readonly lobbyRepository: LobbyRepository) {}

    createLobby(userId: number): Promise<LobbyEntity> {
        this.validateUserId(userId);
        return this.lobbyRepository.create(userId);
    }

    listAvailableLobbies(): Promise<LobbyEntity[]> {
        return this.lobbyRepository.listAvailable();
    }

    getUserLobby(userId: number): Promise<LobbyEntity | null> {
        this.validateUserId(userId);
        return this.lobbyRepository.findForUser(userId);
    }

    async getLobby(lobbyId: string): Promise<LobbyEntity> {
        const lobby = await this.lobbyRepository.findById(lobbyId);
        if (!lobby) {
            throw new LobbyError("LOBBY_NOT_FOUND", "Lobby was not found.");
        }
        return lobby;
    }

    joinLobby(lobbyId: string, userId: number): Promise<LobbyEntity> {
        this.validateUserId(userId);
        return this.lobbyRepository.join(lobbyId, userId);
    }

    leaveLobby(lobbyId: string, userId: number): Promise<void> {
        this.validateUserId(userId);
        return this.lobbyRepository.leave(lobbyId, userId);
    }

    deleteLobby(lobbyId: string, userId: number): Promise<void> {
        this.validateUserId(userId);
        return this.lobbyRepository.delete(lobbyId, userId);
    }

    private validateUserId(userId: number): void {
        if (!Number.isSafeInteger(userId) || userId <= 0) {
            throw new LobbyError("INVALID_USER_ID", "A valid authenticated user is required.");
        }
    }
}
