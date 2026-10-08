import { CardPile } from "./CardPile";
import { Player } from "./Player";

export class UnoGame {
    players: Player[] = [];
    deck: CardPile = new CardPile();
    discardPile: CardPile = new CardPile();
    currentPlayerIndex: number = 0;
    direction: number = 1;
    cardsToBeDrawn: number = 0;
    hasPlayedPreviousCard: boolean = false;
    hasCalledUno: boolean = false;
    playersToSkip: number = 0;
}