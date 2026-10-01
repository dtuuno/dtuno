import { Card, CardType, Color } from "./Card";
import { CardPile } from "./CardPile";

export function createDeck(): CardPile {
    const deck = new CardPile();
    const colors = [Color.Red, Color.Blue, Color.Green, Color.Yellow, Color.Black];

    for (const color of colors) {
        deck.cards.push(...getCardsInColor(color).cards);
    }

    return deck;
}

function getBlackCards(): CardPile {
    const blackCards = new CardPile();

    for (let i = 0; i < 4; i++) {
        blackCards.cards.push(
            new Card(Color.Black, CardType.Draw, 4),
            new Card(Color.Black, CardType.Draw, 0),
        );
    }

    return blackCards;
}

export function getCardsInColor(color: Color): CardPile {
    if (color === Color.Black) {
        return getBlackCards();
    }

    const cards = new CardPile();

    for (let value = 0; value <= 9; value++) {
        cards.cards.push(new Card(color, CardType.Number, value));

        if (value !== 0) {
            cards.cards.push(new Card(color, CardType.Number, value));
        }
    }

    for (const cardType of [CardType.Draw, CardType.Skip, CardType.Reverse]) {
        cards.cards.push(
            new Card(color, cardType, cardType === CardType.Draw ? 2 : 0),
            new Card(color, cardType, cardType === CardType.Draw ? 2 : 0),
        );
    }

    return cards;
}

export function shuffleDeck(deck: CardPile): void {
    for (let i = deck.cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck.cards[i], deck.cards[j]] = [deck.cards[j], deck.cards[i]];
    }
}