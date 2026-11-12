"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { useAppState, type CardView, type GameView } from "../../state/appState";

type ApiError = { error?: { message?: string } };
type HandCardStyle = CSSProperties & { "--card-order": number; "--card-rotation": string };

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
	const response = await fetch(url, {
		...init,
		headers: { "Content-Type": "application/json", ...init?.headers },
		cache: "no-store",
	});
	const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => null);
	if (!response.ok) {
		const payload = data as ApiError | null;
		throw new Error(payload?.error?.message ?? "The game request could not be completed.");
	}
	return data as T;
}

function CardBack({ small = false }: { small?: boolean }) {
	return (
		<Image
			src="/uno/Deck.png"
			alt=""
			width={388}
			height={562}
			aria-hidden="true"
			className={small ? "card-back card-back--small" : "card-back"}
		/>
	);
}

function cardLabel(card: CardView): string {
	return card.label;
}

export default function GameClient({ lobbyId }: { lobbyId: string }) {
	const router = useRouter();
	const { state, dispatch } = useAppState();
	const game = state.game;
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [dealtCardKeys, setDealtCardKeys] = useState<string[]>([]);
	const [drawAnimationId, setDrawAnimationId] = useState<number | null>(null);
	const [discardAnimationId, setDiscardAnimationId] = useState<number | null>(null);
	const [drawingOpponentIds, setDrawingOpponentIds] = useState<string[]>([]);
	const previousGameRef = useRef<GameView | null>(null);
	const animationIdRef = useRef(0);

	const applyGame = useCallback((nextGame: GameView | null) => {
		const previousGame = previousGameRef.current;
		previousGameRef.current = nextGame;

		if (previousGame && nextGame) {
			const animationId = ++animationIdRef.current;
			const previousCardCounts = new Map<string, number>();
			for (const card of previousGame.hand) {
				previousCardCounts.set(card.asset, (previousCardCounts.get(card.asset) ?? 0) + 1);
			}

			const seenCardCounts = new Map<string, number>();
			const newlyDealtKeys: string[] = [];
			nextGame.hand.forEach((card, index) => {
				const seenCount = (seenCardCounts.get(card.asset) ?? 0) + 1;
				seenCardCounts.set(card.asset, seenCount);
				if (seenCount > (previousCardCounts.get(card.asset) ?? 0)) {
					newlyDealtKeys.push(`${card.asset}-${index}`);
				}
			});
			if (newlyDealtKeys.length > 0) setDealtCardKeys(newlyDealtKeys);

			if (nextGame.discardCount > previousGame.discardCount) setDiscardAnimationId(animationId);

			const previousPlayers = new Map(previousGame.players.map((player) => [player.id, player]));
			const newlyDrawingOpponents = nextGame.players
				.filter((player) => !player.isYou && player.cardCount > (previousPlayers.get(player.id)?.cardCount ?? player.cardCount))
				.map((player) => player.id);
			if (newlyDrawingOpponents.length > 0) setDrawingOpponentIds(newlyDrawingOpponents);
			if (nextGame.deckCount < previousGame.deckCount || newlyDealtKeys.length > 0 || newlyDrawingOpponents.length > 0) {
				setDrawAnimationId(animationId);
			}
		}

		dispatch({ type: "game/set", game: nextGame });
	}, [dispatch]);

	const refreshGame = useCallback(async () => {
		const result = await requestJson<{ game: GameView | null }>(
			`/api/lobbies/${encodeURIComponent(lobbyId)}/game`,
		);
		if (!result.game) {
			applyGame(null);
			router.replace("/");
			return;
		}
		applyGame(result.game);
	}, [applyGame, lobbyId, router]);

	useEffect(() => {
		let active = true;
		previousGameRef.current = null;
		dispatch({ type: "game/set", game: null });
		async function loadGame() {
			try {
				const result = await requestJson<{ game: GameView | null }>(
					`/api/lobbies/${encodeURIComponent(lobbyId)}/game`,
				);
				if (!result.game) {
					applyGame(null);
					router.replace("/");
					return;
				}
				if (active) applyGame(result.game);
			} catch (loadError: unknown) {
				if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load this game.");
			} finally {
				if (active) setLoading(false);
			}
		}
		void loadGame();
		return () => { active = false; };
	}, [applyGame, dispatch, lobbyId, router]);

	useEffect(() => {
		let active = true;
		let retryTimeout: number | undefined;
		const socket = io({
			autoConnect: false,
			transports: ["websocket"],
			auth: (callback) => {
				void requestJson<{ token: string }>("/api/lobbies/socket-token", { method: "POST" }).then(
					({ token }) => callback({ token }),
					() => callback({ token: "" }),
				);
			},
		});
		socket.on("lobbies:changed", () => {
			if (active) void refreshGame().catch(() => undefined);
		});
		socket.on("connect_error", () => {
			if (active && !socket.active) retryTimeout = window.setTimeout(() => socket.connect(), 2000);
		});
		socket.connect();
		return () => {
			active = false;
			if (retryTimeout !== undefined) window.clearTimeout(retryTimeout);
			socket.disconnect();
		};
	}, [refreshGame]);

	async function runAction(action: string, extra?: { cardIndex?: number; color?: string }) {
		setBusy(true);
		setError("");
		setMessage("");
		try {
			const result = await requestJson<{ game: GameView }>(
				`/api/lobbies/${encodeURIComponent(lobbyId)}/game/actions`,
				{ method: "POST", body: JSON.stringify({ action, ...extra }) },
			);
			applyGame(result.game);
		} catch (actionError) {
			setError(actionError instanceof Error ? actionError.message : "The move could not be completed.");
			void refreshGame().catch(() => undefined);
		} finally {
			setBusy(false);
		}
	}

	async function leaveGame() {
		setBusy(true);
		try {
			await requestJson<void>(
				`/api/lobbies/${encodeURIComponent(lobbyId)}/members/me`,
				{ method: "DELETE" },
			);
			applyGame(null);
			dispatch({ type: "lobby/set", lobby: null });
			router.replace("/");
		} catch (leaveError) {
			setError(leaveError instanceof Error ? leaveError.message : "Could not leave the game.");
		} finally {
			setBusy(false);
		}
	}

	function selectCard(index: number, card: CardView) {
		if (!game?.isYourTurn || busy) return;
		if (!card.playable) {
			setMessage("That card does not match the active color or card.");
			return;
		}
		setMessage("");
		void runAction("play", { cardIndex: index });
	}

	if (loading) {
		return <main className="uno-game game-loading">Joining your UNO table…</main>;
	}
	if (!game) {
		return (
			<main className="uno-game game-loading">
				<p>{error || "Returning to your lobby…"}</p>
				<Link className="back-link" href="/">Back to lobby</Link>
			</main>
		);
	}

	const youIndex = game.players.findIndex((player) => player.isYou);
	const opponents = [...game.players.slice(youIndex + 1), ...game.players.slice(0, Math.max(youIndex, 0))];
	const positions = opponents.length === 1 ? ["top"] : opponents.length === 2 ? ["left", "right"] : ["left", "top", "right"];
	const winner = game.players.find((player) => player.id === game.winnerId);
	const currentPlayer = game.players.find((player) => player.id === game.currentPlayerId);
	const stageMessage = winner
		? `${winner.name} wins the game!`
		: game.isYourTurn
			? game.canChangeColor
				? "Choose a color"
				: game.canEndTurn
					? game.canCallUno ? "Call UNO, then end your turn" : "End your turn"
					: game.cardsToBeDrawn > 0
						? `Play a matching card or take ${game.cardsToBeDrawn} cards`
						: "Play a card or draw one"
			: `${currentPlayer?.name ?? "Another player"} is playing`;

	return (
		<main className="uno-game">
			<header className="game-topbar">
				<button className="back-link leave-game-button" type="button" onClick={leaveGame} disabled={busy}>
					<span aria-hidden="true">←</span>
					<span className="back-link__label">Leave game</span>
				</button>
				<span className="game-room-tag">LOBBY {lobbyId.slice(0, 8)}</span>
			</header>

			<section className="game-stage" aria-label="UNO game table">
				<div className="table-glow" aria-hidden="true" />
				<div className="felt-table" aria-hidden="true">
					<span className="felt-table__label">UNO</span>
					<span className="felt-table__subtitle">PLAY TOGETHER</span>
				</div>

				{opponents.map((player, index) => (
					<div className={`opponent opponent--${positions[index]}`} key={player.id}>
						<div className={`player-avatar player-avatar--${["coral", "blue", "gold"][index]}`} aria-hidden="true">
							{player.name.slice(0, 1).toUpperCase()}
						</div>
						<div className="opponent__details">
							<span className="opponent__name">{player.name}</span>
							<span
								className={`opponent__count${drawingOpponentIds.includes(player.id) ? " opponent__count--drawing" : ""}`}
								onAnimationEnd={() => setDrawingOpponentIds((ids) => ids.filter((id) => id !== player.id))}
							>
								{player.cardCount} cards
							</span>
						</div>
						<div className="opponent__hand" aria-hidden="true">
							{Array.from({ length: Math.min(player.cardCount, 5) }, (_, cardIndex) => (
								<span className="mini-card" key={cardIndex} style={{ zIndex: cardIndex + 1 }}><CardBack small /></span>
							))}
							{player.cardCount > 5 && <span className="mini-card-count">+{player.cardCount - 5}</span>}
						</div>
					</div>
				))}

				<div className={`turn-indicator${game.isYourTurn ? " turn-indicator--your-turn" : ""}`} aria-live="polite">
					<span className="turn-indicator__dot" />
					{game.isYourTurn ? (
						<span className="turn-indicator__copy">
							<strong>YOUR TURN</strong>
							<span>{stageMessage}</span>
						</span>
					) : stageMessage}
				</div>

				<div className="table-center">
					<button
						type="button"
						className={`draw-pile${drawAnimationId !== null ? " is-drawing" : ""}`}
						disabled={!game.canDraw || busy || Boolean(winner)}
						onClick={() => void runAction("draw")}
						aria-label={game.cardsToBeDrawn > 0 ? `Accept ${game.cardsToBeDrawn} card penalty` : "Draw a card"}
					>
						<span className="pile-shadow pile-shadow--one"><CardBack /></span>
						<span className="pile-shadow pile-shadow--two"><CardBack /></span>
						<span
							key={drawAnimationId ?? "idle"}
							className="pile-card"
							onAnimationEnd={() => setDrawAnimationId((id) => id === drawAnimationId ? null : id)}
						>
							<CardBack />
						</span>
						<span className="pile-caption">{game.deckCount} IN DECK</span>
					</button>
					<div className={`discard-pile${discardAnimationId !== null ? " is-playing" : ""}`}>
						<Image
							key={discardAnimationId ?? "idle"}
							src={`/uno/${game.topCard.asset}.png`}
							alt={`${cardLabel(game.topCard)} on top of the discard pile`}
							width={388}
							height={562}
							className="discard-card"
							priority
							onAnimationEnd={() => setDiscardAnimationId((id) => id === discardAnimationId ? null : id)}
						/>
						<span className="pile-caption">DISCARD PILE</span>
					</div>
				</div>

				{(error || message) && <div className="game-toast" role={error ? "alert" : "status"}>{error || message}</div>}
				{game.canChangeColor && (
					<div className="color-picker" role="dialog" aria-label="Choose a color">
						<strong>Choose the next color</strong>
						<div className="color-picker__buttons">
							{(["red", "blue", "green", "yellow"] as const).map((color) => (
								<button
									className={`color-picker__button color-picker__button--${color}`}
									key={color}
									type="button"
									disabled={busy}
									onClick={() => void runAction("change-color", { color })}
								>
									{color}
								</button>
							))}
						</div>
					</div>
				)}
				{winner
					? <div className="uno-callout" role="status"><span>{winner.id === game.players.find((player) => player.isYou)?.id ? "YOU WIN!" : `${winner.name} WINS!`}</span><small>Game over</small></div>
					: game.unoCallerId && <div className="uno-callout" role="status"><span>UNO!</span><small>{game.players.find((player) => player.id === game.unoCallerId)?.name}</small></div>}
			</section>

			<section className={`player-area${game.isYourTurn ? " player-area--your-turn" : ""}`} aria-label="Your hand and controls">
				<div className="player-heading">
					<div className="player-identity">
						<div className="player-avatar player-avatar--you" aria-hidden="true">{game.players.find((player) => player.isYou)?.name.slice(0, 1).toUpperCase()}</div>
						<div className="player-identity__copy">
							<span className="player-identity__name">{game.players.find((player) => player.isYou)?.name} <span className="you-tag">YOU</span></span>
							<span className="player-identity__status"><span /> {winner ? "Game finished" : game.isYourTurn ? "Your turn" : "Waiting"}</span>
						</div>
					</div>
					<div className="hand-count"><strong>{game.hand.length}</strong> cards</div>
				</div>

				<div className="hand-row" role="group" aria-label="Your cards">
					{game.hand.map((card, index) => {
						const cardKey = `${card.asset}-${index}`;
						const dealPosition = dealtCardKeys.indexOf(cardKey);
						return (
							<button
								type="button"
								key={cardKey}
								className={`hand-card hand-card--${card.color}${card.playable && game.isYourTurn ? " is-playable" : " is-unplayable"}${dealPosition >= 0 ? " hand-card--dealing" : ""}`}
								aria-label={`${cardLabel(card)}${card.playable ? ", playable" : ", not playable"}`}
								aria-disabled={!card.playable || !game.isYourTurn || busy}
								onClick={() => selectCard(index, card)}
								onAnimationEnd={() => {
									if (dealPosition >= 0) setDealtCardKeys((keys) => keys.filter((key) => key !== cardKey));
								}}
								disabled={!game.isYourTurn || busy}
								style={{ "--card-order": index, "--card-rotation": `${(index - (game.hand.length - 1) / 2) * 1.5}deg`, animationDelay: dealPosition >= 0 ? `${dealPosition * 100}ms` : undefined } as HandCardStyle}
							>
								<Image src={`/uno/${card.asset}.png`} alt={cardLabel(card)} width={388} height={562} draggable={false} />
							</button>
						);
					})}
					{game.hand.length === 0 && <p className="empty-hand-label">No cards left</p>}
				</div>

				<div className="game-controls">
					<span className="controls-hint">
						{winner ? "The round is complete" : game.isYourTurn ? game.canPlayAnyCard ? "Choose any highlighted card" : game.cardsToBeDrawn > 0 ? "No matching draw card in your hand" : "No playable card · draw to continue" : `${currentPlayer?.name ?? "A player"} has the turn`}
					</span>
					<div className="control-buttons">
						<button className="control-button control-button--draw" type="button" disabled={!game.canDraw || busy || Boolean(winner)} onClick={() => void runAction("draw")}>
							<span className="control-button__icon" aria-hidden="true">＋</span>
							{game.cardsToBeDrawn > 0 ? `Take ${game.cardsToBeDrawn}` : "Draw card"}
						</button>
						<button className={`control-button control-button--uno${game.hasCalledUno ? " is-called" : ""}`} type="button" disabled={!game.canCallUno || game.hasCalledUno || busy || Boolean(winner)} aria-pressed={game.hasCalledUno} onClick={() => void runAction("uno")}>
							UNO!
						</button>
						<button className={`control-button control-button--end${game.canEndTurn && !winner ? " is-ready" : ""}`} type="button" disabled={!game.canEndTurn || busy || Boolean(winner)} onClick={() => void runAction("end")}>
							End turn <span aria-hidden="true">→</span>
						</button>
					</div>
				</div>
			</section>
		</main>
	);
}
