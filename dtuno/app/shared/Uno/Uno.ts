import { Card, CardType, Color } from "./Card";
import { Player } from "./Player";
import { UnoGame } from "./UnoGame";
import { createDeck, shuffleDeck } from "./Deck";

export function setNextPlayerIndex(unoGame: UnoGame): void {
	unoGame.currentPlayerIndex += unoGame.direction;

	if (unoGame.currentPlayerIndex >= unoGame.players.length) {
		unoGame.currentPlayerIndex = 0;
	}

	if (unoGame.currentPlayerIndex < 0) {
		unoGame.currentPlayerIndex = unoGame.players.length - 1;
	}
}

export function isCardLegal(
    card: Card,	
    topCard: Card, 
    hasPlayedPreviousCard: boolean, 
    cardsToBeDrawn: number,
): boolean {
	if (hasPlayedPreviousCard || cardsToBeDrawn > 0) {
		return card.cardType === topCard.cardType && card.value === topCard.value;
	}

	if (card.color === Color.Black) {
		return true;
	}

	if (card.cardType === CardType.Number) {
		return topCard.color === card.color || topCard.value === card.value;
	}

	return card.cardType === topCard.cardType && card.value === topCard.value;
}

export function drawCard(unoGame: UnoGame, player: Player): void {
	if (unoGame.deck.cards.length === 0) {
		unoGame.deck.cards = [...unoGame.discardPile.cards];
		unoGame.discardPile.cards = [];
		shuffleDeck(unoGame.deck);
	}

	const card = unoGame.deck.cards.pop()!;
	player.cardPile.cards.push(card);
}

export function createGame(playerNames: string[]): UnoGame {
	const game = new UnoGame();

	game.players = playerNames.map((name) => new Player(name));

	game.deck.cards = createDeck();
    shuffleDeck(game.deck);

    for (const player of game.players) {
        for (let cardNumber = 0; cardNumber < 7; cardNumber++) {
            drawCard(game, player);
        }
    }

    const firstCard = game.deck.cards.pop()!;
    game.discardPile.cards.push(firstCard);

    return game;
}

export function playCard(unoGame: UnoGame, player: Player, card: Card): void {
	if (unoGame.players[unoGame.currentPlayerIndex] !== player) {
		return;
	}

	const topCard = unoGame.discardPile.cards[unoGame.discardPile.cards.length - 1];
	if (topCard === undefined) {
		return;
	}

	const cardIndex = player.cardPile.cards.indexOf(card);
	if (cardIndex === -1) {
		return;
	}

	if (!isCardLegal(
		card,
		topCard,
		unoGame.hasPlayedPreviousCard,
		unoGame.cardsToBeDrawn,
	)) {
		return;
	}

	player.cardPile.cards.splice(cardIndex, 1);
	unoGame.discardPile.cards.push(card);

	if (card.cardType === CardType.Draw) {
		unoGame.cardsToBeDrawn += card.value;
	}

	if (card.cardType === CardType.Reverse) {
		unoGame.direction *= -1;

		if (unoGame.players.length === 2) {
			unoGame.playersToSkip++;
		}
	}

	if (card.cardType === CardType.Skip) {
		unoGame.playersToSkip++;
	}

	unoGame.hasPlayedPreviousCard = true;
}

export function endTurn(unoGame: UnoGame): void {
	unoGame.hasPlayedPreviousCard = false;
	setNextPlayerIndex(unoGame);

	for (let i = 0; i < unoGame.playersToSkip; i++) {
		setNextPlayerIndex(unoGame);
	}

	unoGame.playersToSkip = 0;
}
