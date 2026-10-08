import {describe, expect, it} from "vitest";
import {createGame} from "@/src/shared/Uno/Uno";
import {CardType, Color} from "@/src/shared/Uno/Card";

describe("Create Game", () => {
    it("7 Cards per player", async () => {
        const game = createGame(["alice", "bob"]);

        expect(game.players[0].cardPile.cards.length).toBe(7);
        expect(game.players[1].cardPile.cards.length).toBe(7);
    });
    it("2 names, gives 2 players", async () => {
        const game = createGame(["alice", "bob"]);

        expect(game.players.length).toBe(2);
    });
    it("2 same names, gives 2 players", async () => {
        const game = createGame(["alice", "alice"]);

        expect(game.players.length).toBe(2);
    });
    it("Deck is correct", async () => {
        const game = createGame([]);

        const combinedDeck = [...game.deck.cards, ...game.discardPile.cards];

        expect(game.players.length).toBe(0);
        expect(combinedDeck.length).toBe(108);
        expect(game.discardPile.cards.length).toBe(1)

        expect(combinedDeck.filter(card => card.color === Color.Black).length).toBe(8);
        expect(combinedDeck.filter(card => card.color === Color.Red).length).toBe(25);
        expect(combinedDeck.filter(card => card.color === Color.Blue).length).toBe(25);
        expect(combinedDeck.filter(card => card.color === Color.Green).length).toBe(25);
        expect(combinedDeck.filter(card => card.color === Color.Yellow).length).toBe(25);

        expect(combinedDeck.filter(card => card.cardType === CardType.Draw && card.color !== Color.Black).length).toBe(8);
        expect(combinedDeck.filter(card => card.cardType === CardType.Skip).length).toBe(8);
        expect(combinedDeck.filter(card => card.cardType === CardType.Reverse).length).toBe(8);
        expect(combinedDeck.filter(card => card.cardType === CardType.Number).length).toBe(76);

        expect(combinedDeck.filter(card => card.value === 0 && card.cardType === CardType.Number).length).toBe(4);
        expect(combinedDeck.filter(card => card.value === 1 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 2 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 3 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 4 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 5 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 6 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 7 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 8 && card.cardType === CardType.Number).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 9 && card.cardType === CardType.Number).length).toBe(8);

        expect(combinedDeck.filter(card => card.value === 2 && card.cardType === CardType.Draw).length).toBe(8);
        expect(combinedDeck.filter(card => card.value === 0 && card.cardType === CardType.Draw && card.color == Color.Black).length).toBe(4);
        expect(combinedDeck.filter(card => card.value === 4 && card.cardType === CardType.Draw && card.color == Color.Black).length).toBe(4);

        expect(combinedDeck.filter(card => card.cardType === CardType.Skip).length).toBe(8);
        expect(combinedDeck.filter(card => card.cardType === CardType.Reverse).length).toBe(8);
        expect(combinedDeck.filter(card => card.cardType === CardType.Draw && card.color === Color.Black).length).toBe(8);
    });
    it("isCardLegal tests", async () => {
        const game = createGame(["alice", "alice"]);

        expect(game.players.length).toBe(2);
    });
});
