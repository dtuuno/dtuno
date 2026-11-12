import type { LobbyEntity } from "../../model/lobbyEntity";
import { LobbyError, type LobbyErrorCode } from "../lobbies/lobbyError";
import { Card, CardType, Color, isWildCard } from "@/src/shared/Uno/Card";
import {
	callUno as applyUnoCall,
	canDrawCards,
	createGame,
	drawCard as drawGameCard,
	drawUntilPlayable,
	endTurn as endGameTurn,
	isCardLegal,
	playCard as applyCardPlay,
	changeColor as applyColorChange,
} from "@/src/shared/Uno/Uno";
import type { UnoGame } from "@/src/shared/Uno/UnoGame";

type ActiveUnoGame = {
	game: UnoGame;
	playerIds: string[];
};

type UnoGameStore = typeof globalThis & {
	unoGames?: Map<string, ActiveUnoGame>;
};

const gameStore = (globalThis as UnoGameStore).unoGames ??= new Map<string, ActiveUnoGame>();

const COLOR_NAMES: Record<number, string> = {
	[Color.Red]: "Red",
	[Color.Blue]: "Blue",
	[Color.Green]: "Green",
	[Color.Yellow]: "Yellow",
	[Color.Black]: "Black",
};

export type UnoCardView = {
	asset: string;
	label: string;
	color: string;
	playable: boolean;
};

export type UnoGameView = {
	lobbyId: string;
	players: {
		id: string;
		name: string;
		cardCount: number;
		isCurrent: boolean;
		isYou: boolean;
	}[];
	hand: UnoCardView[];
	currentPlayerId: string;
	topCard: UnoCardView;
	deckCount: number;
	discardCount: number;
	cardsToBeDrawn: number;
	isYourTurn: boolean;
	canDraw: boolean;
	canEndTurn: boolean;
	canCallUno: boolean;
	hasCalledUno: boolean;
	unoCallerId: string | null;
	winnerId: string | null;
	canPlayAnyCard: boolean;
	canChangeColor: boolean;
};

function fail(code: LobbyErrorCode, message: string): never {
	throw new LobbyError(code, message);
}

function cardAsset(card: Card): { asset: string; label: string; color: string } {
	const colorName = COLOR_NAMES[card.color] ?? "Red";
	if (card.color === Color.Black || isWildCard(card)) {
		const isDrawFour = card.value === 4;
		const asset = isDrawFour ? "Wild_Draw" : "Wild";
		const label = isDrawFour ? "Wild Draw Four" : "Wild";
		if (card.color !== Color.Black) {
			// A played wild shows the color its player chose, e.g. "Red_Wild_Draw".
			return { asset: `${colorName}_${asset}`, label: `${label} (${colorName})`, color: colorName.toLowerCase() };
		}
		return { asset, label, color: "wild" };
	}

	if (card.cardType === CardType.Number) {
		return { asset: `${colorName}_${card.value}`, label: `${colorName} ${card.value}`, color: colorName.toLowerCase() };
	}
	if (card.cardType === CardType.Skip) {
		return { asset: `${colorName}_Skip`, label: `${colorName} Skip`, color: colorName.toLowerCase() };
	}
	if (card.cardType === CardType.Reverse) {
		return { asset: `${colorName}_Reverse`, label: `${colorName} Reverse`, color: colorName.toLowerCase() };
	}
	return { asset: `${colorName}_Draw`, label: `${colorName} Draw Two`, color: colorName.toLowerCase() };
}

function cardView(card: Card, playable = false): UnoCardView {
	return { ...cardAsset(card), playable };
}

/** Owns active lobby games and applies each player's moves through the shared UNO rules. */
export class UnoGameService {
	constructor(private readonly games = gameStore) {}

	hasGame(lobbyId: string): boolean {
		return this.games.has(lobbyId);
	}

	clearGame(lobbyId: string): void {
		this.games.delete(lobbyId);
	}

	startGame(lobby: LobbyEntity, userId: number): UnoGameView {
		if (String(userId) !== lobby.owner.id) {
			fail("NOT_LOBBY_OWNER", "Only the lobby host can start the game.");
		}
		if (lobby.memberCount < 2 || lobby.memberCount > 4) {
			fail("INVALID_PLAYER_COUNT", "A game needs between two and four players.");
		}

		let active = this.games.get(lobby.id);
		if (!active) {
			active = {
				game: createGame(lobby.members.map((member) => member.username)),
				playerIds: lobby.members.map((member) => member.id),
			};
			this.games.set(lobby.id, active);
		}
		return this.toGameView(lobby.id, active, String(userId));
	}

	getGame(lobby: LobbyEntity, userId: number): UnoGameView | null {
		const active = this.games.get(lobby.id);
		if (!active) {
			return null;
		}
		if (!lobby.members.some((member) => member.id === String(userId))) {
			fail("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
		}
		return this.toGameView(lobby.id, active, String(userId));
	}

	playCard(lobbyId: string, userId: number, cardIndex: number): UnoGameView {
		const active = this.getActiveGame(lobbyId);
		const playerIndex = this.getPlayerIndex(active, userId);
		this.requireCurrentTurn(active, playerIndex);
		const player = active.game.players[playerIndex];
		const card = player?.cardPile.cards[cardIndex];
		if (!player || !card) {
			fail("INVALID_CARD", "Choose a card from your hand.");
		}
		if (!applyCardPlay(active.game, player, card)) {
			fail("ILLEGAL_MOVE", "That card cannot be played now.");
		}
		return this.toGameView(lobbyId, active, String(userId));
	}

	drawCard(lobbyId: string, userId: number): UnoGameView {
		const active = this.getActiveGame(lobbyId);
		const playerIndex = this.getPlayerIndex(active, userId);
		this.requireCurrentTurn(active, playerIndex);
		const player = active.game.players[playerIndex];
		if (!player || active.game.hasPlayedPreviousCard || !canDrawCards(active.game, player)) {
			fail("DRAW_NOT_ALLOWED", "You must play a legal card or finish your previous play.");
		}
		if (active.game.cardsToBeDrawn > 0) {
			for (let i = 0; i < active.game.cardsToBeDrawn; i++) {
				drawGameCard(active.game, player);
			}
			active.game.cardsToBeDrawn = 0;
			endGameTurn(active.game);
		} else {
			drawUntilPlayable(active.game, player);
		}
		return this.toGameView(lobbyId, active, String(userId));
	}

	endTurn(lobbyId: string, userId: number): UnoGameView {
		const active = this.getActiveGame(lobbyId);
		const playerIndex = this.getPlayerIndex(active, userId);
		this.requireCurrentTurn(active, playerIndex);
		if (!active.game.hasPlayedPreviousCard) {
			fail("END_TURN_NOT_ALLOWED", "Play a card or draw before ending your turn.");
		}
		endGameTurn(active.game);
		return this.toGameView(lobbyId, active, String(userId));
	}

	callUno(lobbyId: string, userId: number): UnoGameView {
		const active = this.getActiveGame(lobbyId);
		const playerIndex = this.getPlayerIndex(active, userId);
		this.requireCurrentTurn(active, playerIndex);
		const player = active.game.players[playerIndex];
		if (!player || !active.game.hasPlayedPreviousCard || player.cardPile.cards.length !== 1) {
			fail("UNO_NOT_AVAILABLE", "Call UNO after playing down to one card.");
		}
		applyUnoCall(active.game);
		return this.toGameView(lobbyId, active, String(userId));
	}

	changeColor(lobbyId: string, userId: number, newColor: Color): UnoGameView {
		const active = this.getActiveGame(lobbyId);
		const playerIndex = this.getPlayerIndex(active, userId);
		this.requireCurrentTurn(active, playerIndex);
		if (![Color.Red, Color.Blue, Color.Green, Color.Yellow].includes(newColor)) {
			fail("ILLEGAL_MOVE", "Choose a valid UNO color.");
		}
		const player = active.game.players[playerIndex];
		if (!player || !active.game.hasPlayedPreviousCard || !applyColorChange(active.game, player, newColor)) {
			fail("ILLEGAL_MOVE", "Choose a color after playing a wild card.");
		}
		return this.toGameView(lobbyId, active, String(userId));
	}

	private getActiveGame(lobbyId: string): ActiveUnoGame {
		const active = this.games.get(lobbyId);
		if (!active) {
			fail("GAME_NOT_STARTED", "The host has not started this game yet.");
		}
		return active;
	}

	private getPlayerIndex(active: ActiveUnoGame, userId: number): number {
		const index = active.playerIds.indexOf(String(userId));
		if (index < 0) {
			fail("NOT_A_GAME_PLAYER", "You are not a player in this game.");
		}
		return index;
	}

	private requireCurrentTurn(active: ActiveUnoGame, playerIndex: number): void {
		if (this.getWinnerPlayerIndex(active) !== null) {
			fail("GAME_FINISHED", "This game has already finished.");
		}
		if (active.game.currentPlayerIndex !== playerIndex) {
			fail("NOT_YOUR_TURN", "Wait for your turn before making a move.");
		}
	}

	private getWinnerPlayerIndex(active: ActiveUnoGame): number | null {
		const index = active.game.players.findIndex((player) => player.cardPile.cards.length === 0);
		return index < 0 ? null : index;
	}

	private toGameView(lobbyId: string, active: ActiveUnoGame, userId: string): UnoGameView {
		const { game, playerIds } = active;
		const playerIndex = playerIds.indexOf(userId);
		if (playerIndex < 0) {
			fail("NOT_A_GAME_PLAYER", "You are not a player in this game.");
		}
		const currentPlayer = game.players[game.currentPlayerIndex];
		const ownPlayer = game.players[playerIndex];
		const topCard = game.discardPile.cards.at(-1);
		if (!currentPlayer || !ownPlayer || !topCard) {
			fail("GAME_STATE_INVALID", "The game state is incomplete.");
		}
		const winnerPlayerIndex = this.getWinnerPlayerIndex(active);
		const isYourTurn = game.currentPlayerIndex === playerIndex && winnerPlayerIndex === null;
		const canPlay = (card: Card) => isYourTurn && isCardLegal(
			card,
			topCard,
			game.hasPlayedPreviousCard,
			game.cardsToBeDrawn,
		);
		const canPlayAnyCard = ownPlayer.cardPile.cards.some(canPlay);

		return {
			lobbyId,
			players: game.players.map((player, index) => ({
				id: playerIds[index] ?? "",
				name: player.name,
				cardCount: player.cardPile.cards.length,
				isCurrent: index === game.currentPlayerIndex && winnerPlayerIndex === null,
				isYou: index === playerIndex,
			})),
			hand: ownPlayer.cardPile.cards.map((card) => cardView(card, canPlay(card))),
			currentPlayerId: playerIds[game.currentPlayerIndex] ?? "",
			topCard: cardView(topCard),
			deckCount: game.deck.cards.length,
			discardCount: game.discardPile.cards.length,
			cardsToBeDrawn: game.cardsToBeDrawn,
			isYourTurn,
			canDraw: isYourTurn && !game.hasPlayedPreviousCard && canDrawCards(game, ownPlayer),
			canEndTurn: isYourTurn && game.hasPlayedPreviousCard && topCard.color !== Color.Black && winnerPlayerIndex === null,
			canCallUno: isYourTurn && game.hasPlayedPreviousCard && ownPlayer.cardPile.cards.length === 1 && !game.hasCalledUno,
			hasCalledUno: isYourTurn && game.hasCalledUno,
			unoCallerId: game.hasCalledUno ? playerIds[game.currentPlayerIndex] ?? null : null,
			winnerId: winnerPlayerIndex === null ? null : playerIds[winnerPlayerIndex] ?? null,
			canPlayAnyCard,
			canChangeColor: isYourTurn && game.hasPlayedPreviousCard && topCard.color === Color.Black,
		};
	}
}
