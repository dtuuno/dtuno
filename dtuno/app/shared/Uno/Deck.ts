import { Card, CardType, Color } from "./Card";
import { CardPile } from "./CardPile";

export function createDeck(): Card[] {
    const cards: Card[] = [];
    const colors = [Color.Red, Color.Blue, Color.Green, Color.Yellow, Color.Black];

    for (const color of colors) {
        cards.push(...getCardsInColor(color));
    }

    return cards;
}

function getBlackCards(): Card[] {
    const blackCards: Card[] = [];

    for (let i = 0; i < 4; i++) {
        blackCards.push(
            new Card(Color.Black, CardType.Draw, 4),
            new Card(Color.Black, CardType.Draw, 0),
        );
    }

    return blackCards;
}

export function getCardsInColor(color: Color): Card[] {
    if (color === Color.Black) {
        return getBlackCards();
    }

    const cards: Card[] = [];

    for (let value = 0; value <= 9; value++) {
        cards.push(new Card(color, CardType.Number, value));

        if (value !== 0) {
            cards.push(new Card(color, CardType.Number, value));
        }
    }

    for (const cardType of [CardType.Draw, CardType.Skip, CardType.Reverse]) {
        cards.push(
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