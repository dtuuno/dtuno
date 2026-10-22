import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import {
	invalidLobbyIdResponse,
	lobbyErrorResponse,
	withAuthenticatedLobbyUser,
} from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { LobbyError } from "@/src/backend/services/lobbies/lobbyError";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";
import type { UnoGameView } from "@/src/backend/services/uno/unoGameService";

export const runtime = "nodejs";

const { lobbyService, unoGameService } = DependencyContainer.getInstance();

type RouteContext = { params: Promise<{ lobbyId: string }> };
type GameAction = {
	action?: unknown;
	cardIndex?: unknown;
};

export async function POST(request: Request, context: RouteContext) {
	return withAuthenticatedLobbyUser(async (userId) => {
		const { lobbyId } = await context.params;
		const invalidResponse = invalidLobbyIdResponse(lobbyId);
		if (invalidResponse) return invalidResponse;

		let body: GameAction;
		try {
			const parsed: unknown = await request.json();
			if (!parsed || typeof parsed !== "object") {
				return lobbyErrorResponse(400, "INVALID_REQUEST", "A game action is required.");
			}
			body = parsed as GameAction;
		} catch {
			return lobbyErrorResponse(400, "INVALID_REQUEST", "A game action is required.");
		}

		const lobby = await lobbyService.getLobby(lobbyId);
		if (!lobby.members.some((member) => member.id === String(userId))) {
			throw new LobbyError("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
		}
		// Resolve and authorize the current game before accepting any move.
		unoGameService.getGame(lobby, userId);

		let game: UnoGameView;
		switch (body.action) {
			case "play":
				if (!Number.isSafeInteger(body.cardIndex)) {
					return lobbyErrorResponse(400, "INVALID_REQUEST", "A valid card selection is required.");
				}
				game = unoGameService.playCard(lobbyId, userId, body.cardIndex as number);
				break;
			case "draw":
				game = unoGameService.drawCard(lobbyId, userId);
				break;
			case "end":
				game = unoGameService.endTurn(lobbyId, userId);
				break;
			case "uno":
				game = unoGameService.callUno(lobbyId, userId);
				break;
			default:
				return lobbyErrorResponse(400, "INVALID_ACTION", "Choose play, draw, end, or uno.");
		}

		notifyLobbyChanges();
		return Response.json({ game });
	});
}
