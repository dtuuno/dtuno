import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LobbyEntity } from "@/src/backend/model/lobbyEntity";
import type { UserEntity } from "@/src/backend/model/userEntity";
import { LobbyError } from "@/src/backend/services/lobbies/lobbyError";

const authState = vi.hoisted(() => ({
    session: null as { user: { id: string; username: string; role: string } } | null,
}));

vi.mock("@/src/backend/dependencyContainer/dependencyContainer", async () => {
    const { MockDependencyContainer } = await import("../mocks/mockDependencyContainer");
    return { DependencyContainer: MockDependencyContainer };
});

vi.mock("@/src/backend/services/authentication/auth", () => ({
    auth: async () => authState.session,
}));

vi.mock("@/src/backend/services/lobbies/lobbyRealtime", () => ({
    notifyLobbyChanges: vi.fn(),
}));

import { DELETE as deleteLobby, GET as getLobby } from "@/src/app/api/lobbies/[lobbyId]/route";
import { POST as joinLobby } from "@/src/app/api/lobbies/[lobbyId]/members/route";
import { DELETE as leaveLobby } from "@/src/app/api/lobbies/[lobbyId]/members/me/route";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";
import { mockLobbyService, unoGameService } from "../mocks/mockDependencyContainer";

const dean: UserEntity = { id: "1", username: "dean", role: "USER" };
const phar: UserEntity = { id: "2", username: "phar", role: "USER" };
const mallory: UserEntity = { id: "3", username: "mallory", role: "USER" };

// Dean hosts, Phar has joined, Mallory is a signed-in user outside the lobby.
const lobby: LobbyEntity = {
    id: "lobby-1",
    name: "Test lobby",
    owner: dean,
    members: [dean, phar],
    memberCount: 2,
    capacity: 4,
    createdAt: new Date(0).toISOString(),
};

const context = { params: Promise.resolve({ lobbyId: lobby.id }) };

function signIn(user: UserEntity) {
    authState.session = { user: { id: user.id, username: user.username, role: user.role } };
}

function request(method: string, path = "") {
    return new Request(`http://localhost/api/lobbies/${lobby.id}${path}`, { method });
}

function isMember(userId: number) {
    return lobby.members.some((member) => member.id === String(userId));
}

async function expectError(response: Response, status: number, code: string) {
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toMatchObject({ error: { code } });
}

describe("lobby endpoints authorization", () => {
    beforeEach(() => {
        authState.session = null;
        mockLobbyService.reset();
        mockLobbyService.getLobby.mockResolvedValue(lobby);

        // Same owner and membership rules as the Prisma lobby repository.
        mockLobbyService.deleteLobby.mockImplementation(async (_lobbyId, userId) => {
            if (String(userId) !== lobby.owner.id) {
                throw new LobbyError("NOT_LOBBY_OWNER", "Only the lobby owner can delete it.");
            }
        });
        mockLobbyService.leaveLobby.mockImplementation(async (_lobbyId, userId) => {
            if (!isMember(userId)) {
                throw new LobbyError("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
            }
        });
        mockLobbyService.joinLobby.mockResolvedValue(lobby);

        unoGameService.startGame(lobby, Number(dean.id));
    });

    afterEach(() => {
        unoGameService.clearGame(lobby.id);
    });

    it.each([
        ["GET /api/lobbies/[lobbyId]", () => getLobby(request("GET"), context)],
        ["DELETE /api/lobbies/[lobbyId]", () => deleteLobby(request("DELETE"), context)],
        ["POST /api/lobbies/[lobbyId]/members", () => joinLobby(request("POST", "/members"), context)],
        ["DELETE /api/lobbies/[lobbyId]/members/me", () => leaveLobby(request("DELETE", "/members/me"), context)],
    ])("%s returns 401 without a session", async (_route, call) => {
        const response = await call();

        await expectError(response, 401, "UNAUTHENTICATED");
        expect(unoGameService.hasGame(lobby.id)).toBe(true);
        expect(notifyLobbyChanges).not.toHaveBeenCalled();
    });

    describe("DELETE /api/lobbies/[lobbyId]", () => {
        it.each([
            ["a member who is not the host", phar],
            ["a user outside the lobby", mallory],
        ])("returns 403 to %s and keeps the game running", async (_who, user) => {
            const before = unoGameService.getGame(lobby, Number(dean.id));
            signIn(user);

            const response = await deleteLobby(request("DELETE"), context);

            await expectError(response, 403, "NOT_LOBBY_OWNER");
            expect(mockLobbyService.deleteLobby).toHaveBeenCalledWith(lobby.id, Number(user.id));
            expect(unoGameService.getGame(lobby, Number(dean.id))).toEqual(before);
            expect(notifyLobbyChanges).not.toHaveBeenCalled();
        });
    });

    describe("DELETE /api/lobbies/[lobbyId]/members/me", () => {
        it("returns 404 to a user outside the lobby and keeps the game running", async () => {
            const before = unoGameService.getGame(lobby, Number(dean.id));
            signIn(mallory);

            const response = await leaveLobby(request("DELETE", "/members/me"), context);

            await expectError(response, 404, "NOT_A_LOBBY_MEMBER");
            expect(mockLobbyService.leaveLobby).toHaveBeenCalledWith(lobby.id, Number(mallory.id));
            expect(unoGameService.getGame(lobby, Number(dean.id))).toEqual(before);
            expect(notifyLobbyChanges).not.toHaveBeenCalled();
        });
    });

    describe("POST /api/lobbies/[lobbyId]/members", () => {
        it("returns 409 when joining a lobby whose game has started", async () => {
            signIn(mallory);

            const response = await joinLobby(request("POST", "/members"), context);

            await expectError(response, 409, "GAME_ALREADY_STARTED");
            expect(mockLobbyService.joinLobby).not.toHaveBeenCalled();
            expect(notifyLobbyChanges).not.toHaveBeenCalled();
        });
    });
});
