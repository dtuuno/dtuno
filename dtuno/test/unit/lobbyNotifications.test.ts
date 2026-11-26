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

import { POST as createLobby } from "@/src/app/api/lobbies/route";
import { DELETE as deleteLobby } from "@/src/app/api/lobbies/[lobbyId]/route";
import { POST as joinLobby } from "@/src/app/api/lobbies/[lobbyId]/members/route";
import { DELETE as leaveLobby } from "@/src/app/api/lobbies/[lobbyId]/members/me/route";
import { POST as startGame } from "@/src/app/api/lobbies/[lobbyId]/game/route";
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

function signIn(user: UserEntity) {
    authState.session = { user: { id: user.id, username: user.username, role: user.role } };
}

function request(method: string, path = "", body?: unknown) {
    return new Request(`http://localhost/api/lobbies${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

function expectLobbyListNotified(lobbyId: string) {
    expect(notifyLobbyChanges).toHaveBeenCalledExactlyOnceWith(lobbyId);
    expect(notifyGameChanges).not.toHaveBeenCalled();
}

describe("lobby change notifications", () => {
    beforeEach(() => {
        authState.session = null;
        mockLobbyService.reset();
        mockLobbyService.getLobby.mockResolvedValue(lobby);
    });

    afterEach(() => {
        unoGameService.clearGame(lobby.id);
    });

    it("notifies the lobby list when a lobby is created", async () => {
        const created = { ...lobby, id: "lobby-new", members: [moar], owner: moar, memberCount: 1 };
        mockLobbyService.createLobby.mockResolvedValue(created);
        signIn(moar);

        const response = await createLobby(request("POST", "", { name: "New lobby" }));

        expect(response.status).toBe(201);
        expectLobbyListNotified("lobby-new");
    });

    it("notifies the lobby list when a player joins", async () => {
        mockLobbyService.joinLobby.mockResolvedValue({ ...lobby, members: [dean, phar, moar], memberCount: 3 });
        signIn(moar);

        const response = await joinLobby(request("POST", `/${lobby.id}/members`), context);

        expect(response.status).toBe(200);
        expectLobbyListNotified(lobby.id);
    });

    it("notifies the lobby list when a player leaves", async () => {
        mockLobbyService.leaveLobby.mockResolvedValue();
        signIn(phar);

        const response = await leaveLobby(request("DELETE", `/${lobby.id}/members/me`), context);

        expect(response.status).toBe(204);
        expectLobbyListNotified(lobby.id);
    });

    it("notifies the lobby list when the host deletes the lobby", async () => {
        mockLobbyService.deleteLobby.mockResolvedValue();
        signIn(dean);

        const response = await deleteLobby(request("DELETE", `/${lobby.id}`), context);

        expect(response.status).toBe(204);
        expectLobbyListNotified(lobby.id);
    });

    it("notifies the lobby list when the host starts the game", async () => {
        signIn(dean);

        const response = await startGame(request("POST", `/${lobby.id}/game`, { action: "start" }), context);

        expect(response.status).toBe(200);
        expectLobbyListNotified(lobby.id);
    });

    it("notifies only the lobby's own room about a game move", async () => {
        unoGameService.startGame(lobby, Number(dean.id));
        const hand = unoGameService.getGame(lobby, Number(dean.id))!.hand;
        const playable = hand.findIndex((card) => card.playable);
        // A player may only draw when they hold no legal card.
        const move = playable >= 0 ? { action: "play", cardIndex: playable } : { action: "draw" };
        signIn(dean);

        const response = await postGameAction(request("POST", `/${lobby.id}/game/actions`, move), context);

        expect(response.status).toBe(200);
        expect(notifyGameChanges).toHaveBeenCalledExactlyOnceWith(lobby.id);
        expect(notifyLobbyChanges).not.toHaveBeenCalled();
    });
});
