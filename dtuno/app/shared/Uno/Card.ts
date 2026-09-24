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