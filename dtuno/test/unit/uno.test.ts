import {describe, expect, it, vi} from "vitest";
import {
    canDrawCards,
    changeColor,
    callUno,
    createGame,
    drawCard,
    drawUntilPlayable,
    endTurn,
    isCardLegal,
    isPlayersTurn,
    playCard,
    setNextPlayerIndex,
} from "@/src/shared/Uno/Uno";
import {Card, CardType, Color} from "@/src/shared/Uno/Card";
import {createDeck, getCardsInColor, shuffleDeck} from "@/src/shared/Uno/Deck";
import {CardPile} from "@/src/shared/Uno/CardPile";
import {Player} from "@/src/shared/Uno/Player";
import {UnoGame} from "@/src/shared/Uno/UnoGame";

function gameWithCards(cards: Card[], playerCards: Card[] = cards): UnoGame {
    const game = new UnoGame();
    game.discardPile.cards = cards;
    game.players = [new Player("alice")];
    game.players[0].cardPile.cards = playerCards;
    return game;
}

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
    it("never starts the discard pile with a wild card", () => {
        // A random value just below 1 leaves the deck unshuffled, so the wild cards are on top.
        vi.spyOn(Math, "random").mockReturnValue(0.999999);
        const game = createGame([]);
        vi.restoreAllMocks();

        expect(game.discardPile.cards).toHaveLength(1);
        expect(game.discardPile.cards[0].color).not.toBe(Color.Black);
        expect(game.deck.cards.filter((card) => card.color === Color.Black)).toHaveLength(8);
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
});

describe("Uno rules", () => {
    it("moves to the next player and wraps in either direction", () => {
        const game = new UnoGame();
        game.players = [new Player("alice"), new Player("bob"), new Player("charlie")];

        game.currentPlayerIndex = 2;
        setNextPlayerIndex(game);
        expect(game.currentPlayerIndex).toBe(0);

        game.direction = -1;
        setNextPlayerIndex(game);
        expect(game.currentPlayerIndex).toBe(2);
    });

    it("checks the current player's turn and records UNO", () => {
        const game = new UnoGame();
        const alice = new Player("alice");
        const bob = new Player("bob");
        game.players = [alice, bob];

        expect(isPlayersTurn(game, alice)).toBe(true);
        expect(isPlayersTurn(game, bob)).toBe(false);

        callUno(game);
        expect(game.hasCalledUno).toBe(true);
    });

    it("accepts and rejects cards according to UNO legality rules", () => {
        const redNumberFive = new Card(Color.Red, CardType.Number, 5);
        const blueNumberFive = new Card(Color.Blue, CardType.Number, 5);
        const blueNumberSeven = new Card(Color.Blue, CardType.Number, 7);
        const redSkip = new Card(Color.Red, CardType.Skip, 0);
        const blueSkip = new Card(Color.Blue, CardType.Skip, 0);
        const wild = new Card(Color.Black, CardType.Draw, 4);

        expect(isCardLegal(wild, redNumberFive, false, 0)).toBe(true);
        expect(isCardLegal(redNumberFive, redSkip, false, 0)).toBe(true);
        expect(isCardLegal(blueNumberFive, redNumberFive, false, 0)).toBe(true);
        expect(isCardLegal(blueNumberSeven, redNumberFive, false, 0)).toBe(false);
        expect(isCardLegal(redSkip, new Card(Color.Blue, CardType.Reverse, 0), false, 0)).toBe(false);

        expect(isCardLegal(blueSkip, redSkip, true, 0)).toBe(true);
        expect(isCardLegal(blueSkip, redSkip, false, 2)).toBe(true);
        expect(isCardLegal(blueNumberSeven, redNumberFive, true, 0)).toBe(false);
    });

    it("only matches a number card's value against another number card", () => {
        const redNumberTwo = new Card(Color.Red, CardType.Number, 2);
        const redNumberZero = new Card(Color.Red, CardType.Number, 0);
        const redNumberFour = new Card(Color.Red, CardType.Number, 4);
        const blueDrawTwo = new Card(Color.Blue, CardType.Draw, 2);

        expect(isCardLegal(redNumberTwo, blueDrawTwo, false, 0)).toBe(false);
        expect(isCardLegal(new Card(Color.Blue, CardType.Number, 2), blueDrawTwo, false, 0)).toBe(true);
        expect(isCardLegal(redNumberZero, new Card(Color.Blue, CardType.Skip, 0), false, 0)).toBe(false);
        expect(isCardLegal(redNumberZero, new Card(Color.Blue, CardType.Reverse, 0), false, 0)).toBe(false);
        // Played wilds whose player chose blue.
        expect(isCardLegal(redNumberZero, new Card(Color.Blue, CardType.Draw, 0), false, 0)).toBe(false);
        expect(isCardLegal(redNumberFour, new Card(Color.Blue, CardType.Draw, 4), false, 0)).toBe(false);
        expect(isCardLegal(new Card(Color.Blue, CardType.Number, 4), new Card(Color.Blue, CardType.Draw, 4), false, 0)).toBe(true);
    });

    it("draws from the deck and recycles the discard pile when empty", () => {
        const drawn = new Card(Color.Blue, CardType.Number, 2);
        const topCard = new Card(Color.Blue, CardType.Draw, 2);
        const recycled = new Card(Color.Green, CardType.Number, 3);
        const game = gameWithCards([recycled, topCard], []);
        game.deck.cards = [drawn];

        drawCard(game, game.players[0]);
        expect(game.players[0].cardPile.cards).toEqual([drawn]);

        vi.spyOn(Math, "random").mockReturnValue(0);
        drawCard(game, game.players[0]);
        expect(game.players[0].cardPile.cards).toEqual([drawn, recycled]);
        expect(game.discardPile.cards).toEqual([topCard]);
        vi.restoreAllMocks();
    });

    it("turns recycled wild cards back to black", () => {
        const playedWild = new Card(Color.Red, CardType.Draw, 0);
        const playedDrawFour = new Card(Color.Blue, CardType.Draw, 4);
        const topCard = new Card(Color.Green, CardType.Number, 3);
        const game = gameWithCards([playedWild, playedDrawFour, topCard], []);

        drawCard(game, game.players[0]);

        expect(playedWild.color).toBe(Color.Black);
        expect(playedDrawFour.color).toBe(Color.Black);
        expect(game.discardPile.cards).toEqual([topCard]);
    });

    it("keeps drawing until the drawn card is playable", () => {
        const topCard = new Card(Color.Red, CardType.Number, 5);
        const unplayable = new Card(Color.Blue, CardType.Number, 7);
        const playable = new Card(Color.Red, CardType.Number, 2);
        const game = gameWithCards([topCard], []);
        game.deck.cards = [playable, unplayable];

        drawUntilPlayable(game, game.players[0]);

        expect(game.players[0].cardPile.cards).toEqual([unplayable, playable]);
        expect(game.currentPlayerIndex).toBe(0);
    });

    it("plays cards and applies draw, reverse, skip, and two-player reverse rules", () => {
        const topCard = new Card(Color.Blue, CardType.Draw, 2);
        const drawTwo = new Card(Color.Red, CardType.Draw, 2);
        const game = gameWithCards([topCard], [drawTwo]);

        expect(playCard(game, game.players[0], new Card(Color.Red, CardType.Number, 5))).toBe(false);
        expect(playCard(game, game.players[0], drawTwo)).toBe(true);
        expect(game.cardsToBeDrawn).toBe(2);
        expect(game.hasPlayedPreviousCard).toBe(true);

        const reverse = new Card(Color.Red, CardType.Reverse, 0);
        const skip = new Card(Color.Red, CardType.Skip, 0);
        game.players[0].cardPile.cards.push(reverse, skip);
        expect(playCard(game, game.players[0], reverse)).toBe(false);

        game.hasPlayedPreviousCard = false;
        game.cardsToBeDrawn = 0;
        game.discardPile.cards.push(new Card(Color.Blue, CardType.Reverse, 0));
        expect(playCard(game, game.players[0], reverse)).toBe(true);
        expect(game.direction).toBe(-1);
        expect(game.playersToSkip).toBe(0);

        game.hasPlayedPreviousCard = false;
        game.discardPile.cards.push(new Card(Color.Blue, CardType.Skip, 0));
        expect(playCard(game, game.players[0], skip)).toBe(true);
        expect(game.playersToSkip).toBe(1);
    });

    it("skips an extra player when a reverse is played in a two-player game", () => {
        const reverse = new Card(Color.Red, CardType.Reverse, 0);
        const game = gameWithCards(
            [new Card(Color.Blue, CardType.Reverse, 0)],
            [reverse],
        );
        game.players.push(new Player("bob"));

        expect(playCard(game, game.players[0], reverse)).toBe(true);
        expect(game.direction).toBe(-1);
        expect(game.playersToSkip).toBe(1);
    });

    it("ends a turn, penalizing an uncalled UNO and applying skipped players", () => {
        const game = new UnoGame();
        const alice = new Player("alice");
        const bob = new Player("bob");
        const charlie = new Player("charlie");
        alice.cardPile.cards = [new Card(Color.Red, CardType.Number, 1)];
        game.players = [alice, bob, charlie];
        game.deck.cards = [
            new Card(Color.Blue, CardType.Number, 2),
            new Card(Color.Green, CardType.Number, 3),
        ];
        game.playersToSkip = 1;

        endTurn(game);

        expect(alice.cardPile.cards).toHaveLength(3);
        expect(game.currentPlayerIndex).toBe(2);
        expect(game.playersToSkip).toBe(0);
        expect(game.hasPlayedPreviousCard).toBe(false);
        expect(game.hasCalledUno).toBe(false);
    });

    it("does not penalize a player who called UNO", () => {
        const game = new UnoGame();
        const alice = new Player("alice");
        const bob = new Player("bob");
        alice.cardPile.cards = [new Card(Color.Red, CardType.Number, 1)];
        game.players = [alice, bob];
        game.deck.cards = [
            new Card(Color.Blue, CardType.Number, 2),
            new Card(Color.Green, CardType.Number, 3),
        ];
        callUno(game);

        endTurn(game);

        expect(alice.cardPile.cards).toHaveLength(1);
    });

    it("reports whether a player has no legal card to draw", () => {
        const topCard = new Card(Color.Red, CardType.Number, 5);
        const game = gameWithCards([topCard], [
            new Card(Color.Blue, CardType.Number, 7),
        ]);

        expect(canDrawCards(game, game.players[0])).toBe(true);

        game.players[0].cardPile.cards.push(new Card(Color.Red, CardType.Number, 2));
        expect(canDrawCards(game, game.players[0])).toBe(false);
    });

    it("changes the active wild card color", () => {
        const wild = new Card(Color.Black, CardType.Draw, 4);
        const game = gameWithCards([wild]);

        expect(changeColor(game, game.players[0], Color.Green)).toBe(true);
        expect(wild.color).toBe(Color.Green);
        expect(changeColor(game, game.players[0], Color.Red)).toBe(false);
    });
});

describe("Uno deck helpers", () => {
    it("creates colored and wild card piles", () => {
        const redCards = getCardsInColor(Color.Red).cards;
        const blackCards = getCardsInColor(Color.Black).cards;

        expect(redCards).toHaveLength(25);
        expect(blackCards).toHaveLength(8);
        expect(createDeck().cards).toHaveLength(108);
    });

    it("shuffles cards in place", () => {
        const pile = new CardPile();
        pile.cards = [
            new Card(Color.Red, CardType.Number, 1),
            new Card(Color.Blue, CardType.Number, 2),
        ];
        vi.spyOn(Math, "random").mockReturnValue(0);

        shuffleDeck(pile);

        expect(pile.cards).toHaveLength(2);
        vi.restoreAllMocks();
    });
});
