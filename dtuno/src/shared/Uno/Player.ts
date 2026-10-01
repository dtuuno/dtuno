import { CardPile } from "./CardPile";

export class Player {
    name: string;
    cardPile: CardPile = new CardPile();

    constructor(name: string) {
        this.name = name;
    }
}