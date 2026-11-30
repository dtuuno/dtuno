import { describe, expect, it, vi } from "vitest";
import { PrismaLobbyRepository } from "@/src/backend/services/lobbies/prismaLobbyRepository";

function createRepository(remainingMembers: { userId: number }[]) {
    const lobbyQuery = {
        where: vi.fn(),
        first: vi.fn().mockResolvedValue({ id: "lobby-1", ownerId: 1 }),
        update: vi.fn().mockResolvedValue({ id: "lobby-1", ownerId: 1 }),
        delete: vi.fn().mockResolvedValue(undefined),
    };
    lobbyQuery.where.mockReturnValue(lobbyQuery);

    const membershipQuery = {
        where: vi.fn(),
        first: vi.fn().mockResolvedValue({ lobbyId: "lobby-1", userId: 1 }),
        select: vi.fn(),
        all: vi.fn().mockResolvedValue(remainingMembers),
        delete: vi.fn().mockResolvedValue(undefined),
    };
    membershipQuery.where.mockReturnValue(membershipQuery);
    membershipQuery.select.mockReturnValue(membershipQuery);

    const tx = {
        orm: {
            public: {
                Lobby: lobbyQuery,
                LobbyMember: membershipQuery,
            },
        },
    };
    const database = {
        transaction: vi.fn(async (operation: (transaction: never) => Promise<void>) =>
            operation(tx as never),
        ),
    };

    return {
        repository: new PrismaLobbyRepository(database as never),
        lobbyQuery,
        membershipQuery,
    };
}

describe("PrismaLobbyRepository.leave", () => {
    it("deletes the lobby when its final member leaves", async () => {
        const { repository, lobbyQuery, membershipQuery } = createRepository([]);

        await repository.leave("lobby-1", 1);

        expect(lobbyQuery.delete).toHaveBeenCalledOnce();
        // Deleting the lobby removes its memberships through the database relation.
        expect(membershipQuery.delete).not.toHaveBeenCalled();
    });

    it("keeps the lobby and transfers ownership when its owner leaves", async () => {
        const { repository, lobbyQuery, membershipQuery } = createRepository([{ userId: 2 }]);

        await repository.leave("lobby-1", 1);

        expect(lobbyQuery.delete).not.toHaveBeenCalled();
        expect(lobbyQuery.update).toHaveBeenCalledWith({ ownerId: 2 });
        expect(membershipQuery.delete).toHaveBeenCalledOnce();
    });
});
