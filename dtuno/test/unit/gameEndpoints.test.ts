import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LobbyEntity } from "@/src/backend/model/lobbyEntity";
import type { UserEntity } from "@/src/backend/model/userEntity";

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
    notifyGameChanges: vi.fn(),
}));

import { GET as getGame, POST as startGame } from "@/src/app/api/lobbies/[lobbyId]/game/route";
import { POST as postGameAction } from "@/src/app/api/lobbies/[lobbyId]/game/actions/route";
import { notifyGameChanges, notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";
import { mockLobbyService, unoGameService } from "../mocks/mockDependencyContainer";

const dean: UserEntity = { id: "1", username: "dean", role: "USER" };
const phar: UserEntity = { id: "2", username: "phar", role: "USER" };
const moar: UserEntity = { id: "3", username: "moar", role: "USER" };

// Dean hosts, Phar has joined, Moar is a signed-in user outside the lobby.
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

const outOfTurnMoves = [
    { action: "play", cardIndex: 0 },
    { action: "draw" },
    { action: "end" },
    { action: "uno" },
    { action: "change-color", color: "red" },
];

function signIn(user: UserEntity) {
    authState.session = { user: { id: user.id, username: user.username, role: user.role } };
}

function postRequest(path: string, body: unknown) {
    return new Request(`http://localhost/api/lobbies/${lobby.id}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

function startAsHost() {
    unoGameService.startGame(lobby, Number(dean.id));
}

/** Both players' views, used to check that a rejected request changed nothing. */
function gameSnapshot() {
    return [dean, phar].map((user) => unoGameService.getGame(lobby, Number(user.id)));
}

async function expectError(response: Response, status: number, code: string) {
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toMatchObject({ error: { code } });
}

describe("game endpoints authorization", () => {
    beforeEach(() => {
        authState.session = null;
        mockLobbyService.reset();
        mockLobbyService.getLobby.mockResolvedValue(lobby);
    });

    afterEach(() => {
        unoGameService.clearGame(lobby.id);
    });

    describe("GET /api/lobbies/[lobbyId]/game", () => {
        it("returns 401 without a session", async () => {
            const response = await getGame(new Request("http://localhost"), context);

            await expectError(response, 401, "UNAUTHENTICATED");
            expect(mockLobbyService.getLobby).not.toHaveBeenCalled();
        });

        it("returns 404 to a user outside the lobby", async () => {
            startAsHost();
            signIn(moar);

            const response = await getGame(new Request("http://localhost"), context);

            await expectError(response, 404, "NOT_A_LOBBY_MEMBER");
        });

        it("returns only the signed-in player's own view", async () => {
            startAsHost();
            signIn(phar);

            // Identity comes from the session, so asking for the host's id changes nothing.
            const response = await getGame(
                new Request(`http://localhost/api/lobbies/${lobby.id}/game?userId=${dean.id}`),
                context,
            );

            expect(response.status).toBe(200);
            const { game } = await response.json();
            expect(game).toEqual(unoGameService.getGame(lobby, Number(phar.id)));
            expect(game.players.find((player: { isYou: boolean }) => player.isYou).id).toBe(phar.id);
        });
    });

    describe("POST /api/lobbies/[lobbyId]/game", () => {
        it("returns 404 when a user outside the lobby tries to start the game", async () => {
            signIn(moar);

            const response = await startGame(postRequest("/game", { action: "start" }), context);

            await expectError(response, 404, "NOT_A_LOBBY_MEMBER");
            expect(unoGameService.hasGame(lobby.id)).toBe(false);
            expect(notifyLobbyChanges).not.toHaveBeenCalled();
        });

        it("returns 403 when a member who is not the host tries to start the game", async () => {
            signIn(phar);

            const response = await startGame(postRequest("/game", { action: "start" }), context);

            await expectError(response, 403, "NOT_LOBBY_OWNER");
            expect(unoGameService.hasGame(lobby.id)).toBe(false);
            expect(notifyLobbyChanges).not.toHaveBeenCalled();
        });
    });

    describe("POST /api/lobbies/[lobbyId]/game/actions", () => {
        it("returns 401 without a session", async () => {
            startAsHost();

            const response = await postGameAction(postRequest("/game/actions", { action: "draw" }), context);

            await expectError(response, 401, "UNAUTHENTICATED");
        });

        it("returns 404 when a user outside the lobby makes a move", async () => {
            startAsHost();
            const before = gameSnapshot();
            signIn(moar);

            const response = await postGameAction(postRequest("/game/actions", { action: "draw" }), context);

            await expectError(response, 404, "NOT_A_LOBBY_MEMBER");
            expect(gameSnapshot()).toEqual(before);
            expect(notifyGameChanges).not.toHaveBeenCalled();
        });

        it.each(outOfTurnMoves)("returns 409 for an out-of-turn $action", async (move) => {
            startAsHost();
            expect(unoGameService.getGame(lobby, Number(phar.id))?.currentPlayerId).toBe(dean.id);
            const before = gameSnapshot();
            signIn(phar);

            const response = await postGameAction(postRequest("/game/actions", move), context);

            await expectError(response, 409, "NOT_YOUR_TURN");
            expect(gameSnapshot()).toEqual(before);
            expect(notifyGameChanges).not.toHaveBeenCalled();
        });
    });
});
