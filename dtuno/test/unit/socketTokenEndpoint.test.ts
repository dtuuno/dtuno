import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jwtVerify } from "jose";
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

import { POST as createSocketToken } from "@/src/app/api/lobbies/socket-token/route";
import { mockLobbyService } from "../mocks/mockDependencyContainer";

const SECRET = "socket-token-test-secret";

const dean: UserEntity = { id: "1", username: "dean", role: "USER" };
const moar: UserEntity = { id: "3", username: "moar", role: "USER" };

const lobby: LobbyEntity = {
    id: "lobby-1",
    name: "Test lobby",
    owner: dean,
    members: [dean, moar],
    memberCount: 2,
    capacity: 4,
    createdAt: new Date(0).toISOString(),
};

function signIn(user: UserEntity) {
    authState.session = { user: { id: user.id, username: user.username, role: user.role } };
}

async function tokenPayload(response: Response) {
    expect(response.status).toBe(200);
    const { token } = await response.json();
    const { payload } = await jwtVerify(token, new TextEncoder().encode(SECRET));
    return payload;
}

describe("POST /api/lobbies/socket-token", () => {
    beforeEach(() => {
        vi.stubEnv("AUTH_SECRET", SECRET);
        authState.session = null;
        mockLobbyService.reset();
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it("returns 401 without a session", async () => {
        const response = await createSocketToken();

        expect(response.status).toBe(401);
        expect(mockLobbyService.getUserLobby).not.toHaveBeenCalled();
    });

    it("gives a player outside any lobby a token for the lobby list only", async () => {
        mockLobbyService.getUserLobby.mockResolvedValue(null);
        signIn(moar);

        const payload = await tokenPayload(await createSocketToken());

        expect(payload.sub).toBe(moar.id);
        expect(payload.lobbyId).toBeNull();
    });

    // Sockets only join rooms when they connect, so the dashboard reconnects after a
    // join and asks for a new token. That token must carry the lobby just joined.
    it("gives a player who has just joined a new token carrying that lobby", async () => {
        signIn(moar);

        mockLobbyService.getUserLobby.mockResolvedValueOnce(null);
        const beforeJoining = await tokenPayload(await createSocketToken());

        mockLobbyService.getUserLobby.mockResolvedValueOnce(lobby);
        const afterJoining = await tokenPayload(await createSocketToken());

        expect(beforeJoining.lobbyId).toBeNull();
        expect(afterJoining.lobbyId).toBe(lobby.id);
        expect(afterJoining.sub).toBe(moar.id);
        expect(mockLobbyService.getUserLobby).toHaveBeenNthCalledWith(1, Number(moar.id));
        expect(mockLobbyService.getUserLobby).toHaveBeenNthCalledWith(2, Number(moar.id));
    });

    it("issues tokens that expire within 30 seconds", async () => {
        mockLobbyService.getUserLobby.mockResolvedValue(lobby);
        signIn(moar);

        const payload = await tokenPayload(await createSocketToken());

        expect(payload.exp! - payload.iat!).toBeLessThanOrEqual(30);
    });
});
