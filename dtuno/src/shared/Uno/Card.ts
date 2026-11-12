export enum Color {
    Red,
    Blue,
    Green,
    Yellow,
    Black
}

export enum CardType {
    Draw,
    Skip,
    Reverse,
    Number
}

export class Card {
    color: Color;
    cardType: CardType;
    value: number;

    constructor(color: Color, cardType: CardType, value: number) {
        this.color = color;
        this.cardType = cardType;
        this.value = value;
    }
}

/** Wild (value 0) and Wild Draw Four (value 4) cards; once played they take the color their player chose. */
export function isWildCard(card: Card): boolean {
    return card.cardType === CardType.Draw && (card.value === 0 || card.value === 4);
}