import { describe, expect, it } from "vitest";
import type { LobbyEntity } from "@/src/backend/model/lobbyEntity";
import type { UserEntity } from "@/src/backend/model/userEntity";
import { LobbyError, type LobbyErrorCode } from "@/src/backend/services/lobbies/lobbyError";
import { UnoGameService } from "@/src/backend/services/uno/unoGameService";
import { Card, CardType, Color } from "@/src/shared/Uno/Card";

type GameStore = NonNullable<ConstructorParameters<typeof UnoGameService>[0]>;
type Move = (service: UnoGameService, lobbyId: string, userId: number) => unknown;

const alice: UserEntity = { id: "1", username: "alice", role: "USER" };
const bob: UserEntity = { id: "2", username: "bob", role: "USER" };
const mallory: UserEntity = { id: "3", username: "mallory", role: "USER" };

const moves: [string, Move][] = [
    ["play a card", (service, lobbyId, userId) => service.playCard(lobbyId, userId, 0)],
    ["draw", (service, lobbyId, userId) => service.drawCard(lobbyId, userId)],
    ["end the turn", (service, lobbyId, userId) => service.endTurn(lobbyId, userId)],
    ["call UNO", (service, lobbyId, userId) => service.callUno(lobbyId, userId)],
    ["change color", (service, lobbyId, userId) => service.changeColor(lobbyId, userId, Color.Red)],
];

function lobbyWith(members: UserEntity[]): LobbyEntity {
    return {
        id: "lobby-1",
        name: "Test lobby",
        owner: members[0]!,
        members,
        memberCount: members.length,
        capacity: 4,
        createdAt: new Date(0).toISOString(),
    };
}

/** Alice hosts and starts a two-player game with Bob. Alice takes the first turn. */
function startedGame() {
    const games: GameStore = new Map();
    const service = new UnoGameService(games);
    const lobby = lobbyWith([alice, bob]);
    service.startGame(lobby, Number(alice.id));
    return { service, lobby, active: games.get(lobby.id)! };
}

function expectLobbyError(action: () => unknown, code: LobbyErrorCode, status: number) {
    let thrown: unknown;
    try {
        action();
    } catch (error) {
        thrown = error;
    }
    expect(thrown).toBeInstanceOf(LobbyError);
    expect(thrown).toMatchObject({ code, status });
}

function numberCards(color: Color): Card[] {
    return [1, 2, 3, 4, 5, 6, 7].map((value) => new Card(color, CardType.Number, value));
}

describe("UnoGameService authorization", () => {
    it("only lets the lobby host start a game", () => {
        const service = new UnoGameService(new Map());
        const lobby = lobbyWith([alice, bob]);

        expectLobbyError(() => service.startGame(lobby, Number(bob.id)), "NOT_LOBBY_OWNER", 403);
        expect(service.hasGame(lobby.id)).toBe(false);
    });

    it("hides the game from users outside the lobby", () => {
        const { service, lobby } = startedGame();

        expectLobbyError(
            () => service.getGame(lobby, Number(mallory.id)),
            "NOT_A_LOBBY_MEMBER",
            404,
        );
    });

    it.each(moves)("rejects a user outside the game trying to %s", (_name, move) => {
        const { service, lobby, active } = startedGame();
        const before = structuredClone(active.game);

        expectLobbyError(
            () => move(service, lobby.id, Number(mallory.id)),
            "NOT_A_GAME_PLAYER",
            403,
        );
        expect(active.game).toEqual(before);
    });

    it.each(moves)("rejects a player trying to %s out of turn", (_name, move) => {
        const { service, lobby, active } = startedGame();
        expect(service.getGame(lobby, Number(bob.id))?.currentPlayerId).toBe(alice.id);
        const before = structuredClone(active.game);

        expectLobbyError(() => move(service, lobby.id, Number(bob.id)), "NOT_YOUR_TURN", 409);
        expect(active.game).toEqual(before);
    });

    it("shows each player only their own hand", () => {
        const { service, lobby, active } = startedGame();
        active.game.players[0]!.cardPile.cards = numberCards(Color.Red);
        active.game.players[1]!.cardPile.cards = numberCards(Color.Blue);
        active.game.discardPile.cards = [new Card(Color.Yellow, CardType.Number, 9)];

        const aliceView = service.getGame(lobby, Number(alice.id))!;
        const bobView = service.getGame(lobby, Number(bob.id))!;

        expect(aliceView.hand.map((card) => card.asset)).toEqual(
            [1, 2, 3, 4, 5, 6, 7].map((value) => `Red_${value}`),
        );
        expect(bobView.hand.map((card) => card.asset)).toEqual(
            [1, 2, 3, 4, 5, 6, 7].map((value) => `Blue_${value}`),
        );

        // Other players are reduced to a card count; nothing else about their cards leaks.
        expect(aliceView.players.find((player) => player.id === bob.id)).toEqual({
            id: bob.id,
            name: bob.username,
            cardCount: 7,
            isCurrent: false,
            isYou: false,
        });
        expect(bobView.players.find((player) => player.id === alice.id)).toEqual({
            id: alice.id,
            name: alice.username,
            cardCount: 7,
            isCurrent: true,
            isYou: false,
        });
        expect(JSON.stringify(aliceView)).not.toContain("Blue");
        expect(JSON.stringify(bobView)).not.toContain("Red");
    });
});
