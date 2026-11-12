import { Card, CardType, Color, isWildCard } from "./Card";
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

export function isPlayersTurn(unoGame: UnoGame, player: Player): boolean {
    return unoGame.players[unoGame.currentPlayerIndex] === player;
}

export function callUno(unoGame : UnoGame): void {
    unoGame.hasCalledUno = true;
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

	if (card.color === Color.Black || card.color === topCard.color) {
		return true;
	}

	// A number only matches another number: +2, Skip, Reverse and wilds carry a value too (2, 0, 0/4).
	if (card.cardType === CardType.Number) {
		return topCard.cardType === CardType.Number && topCard.value === card.value;
	}

	return card.cardType === topCard.cardType && card.value === topCard.value;
}

export function drawCard(unoGame: UnoGame, player: Player): void {
	if (unoGame.deck.cards.length === 0) {
        const topCard = unoGame.discardPile.cards.pop()!;
		unoGame.deck.cards = [...unoGame.discardPile.cards];
		unoGame.discardPile.cards = [topCard];
		// Played wilds keep their chosen color; reset them so they are wild again when drawn.
		for (const card of unoGame.deck.cards) {
			if (isWildCard(card)) card.color = Color.Black;
		}
		shuffleDeck(unoGame.deck);
	}

	const card = unoGame.deck.cards.pop()!;
	player.cardPile.cards.push(card);
}

export function drawUntilPlayable(unoGame: UnoGame, player: Player): void {
	const topCard = unoGame.discardPile.cards[unoGame.discardPile.cards.length - 1];

	do {
		drawCard(unoGame, player);
	} while (!isCardLegal(
		player.cardPile.cards[player.cardPile.cards.length - 1],
		topCard,
		false,
		0,
	));
}

export function createGame(playerNames: string[]): UnoGame {
	const game = new UnoGame();

	game.players = playerNames.map((name) => new Player(name));

	game.deck = createDeck();
    shuffleDeck(game.deck);

    for (const player of game.players) {
        for (let cardNumber = 0; cardNumber < 7; cardNumber++) {
            drawCard(game, player);
        }
    }

	// Open on a colored card: a wild would leave no color to match, so it goes to the bottom of the deck.
	let firstCard = game.deck.cards.pop()!;
	while (isWildCard(firstCard)) {
		game.deck.cards.unshift(firstCard);
		firstCard = game.deck.cards.pop()!;
	}
	game.discardPile.cards.push(firstCard);

    return game;
}

export function playCard(unoGame: UnoGame, player: Player, card: Card): boolean {
	const topCard = unoGame.discardPile.cards[unoGame.discardPile.cards.length - 1];

	const cardIndex = player.cardPile.cards.indexOf(card);
	if (cardIndex === -1) {
		return false;
	}

	if (!isCardLegal(
		card,
		topCard,
		unoGame.hasPlayedPreviousCard,
		unoGame.cardsToBeDrawn,
	)) {
		return false;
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

    return true;
}

export function endTurn(unoGame: UnoGame): void {
    const currentPlayer = unoGame.players[unoGame.currentPlayerIndex];
    if (currentPlayer.cardPile.cards.length === 1 && !unoGame.hasCalledUno) {
        drawCard(unoGame, currentPlayer);
        drawCard(unoGame, currentPlayer);
    }

	unoGame.hasPlayedPreviousCard = false;
    unoGame.hasCalledUno = false;
	setNextPlayerIndex(unoGame);

	for (let i = 0; i < unoGame.playersToSkip; i++) {
		setNextPlayerIndex(unoGame);
	}

	unoGame.playersToSkip = 0;
}

export function canDrawCards(unoGame: UnoGame, player: Player): boolean {

    for (const card of player.cardPile.cards) {
        if (isCardLegal(card, unoGame.discardPile.cards[unoGame.discardPile.cards.length - 1], unoGame.hasPlayedPreviousCard, unoGame.cardsToBeDrawn)) {
            return false;
        }
    }
    return true;
}

export function changeColor(unoGame: UnoGame, player: Player, newColor: Color): boolean {
    const topCard = unoGame.discardPile.cards[unoGame.discardPile.cards.length - 1];

    if (topCard.color !== Color.Black || newColor === Color.Black) {
        return false;
    }

    topCard.color = newColor;
    return true;
}
