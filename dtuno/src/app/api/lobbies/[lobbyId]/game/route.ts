import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import {
	invalidLobbyIdResponse,
	lobbyErrorResponse,
	withAuthenticatedLobbyUser,
} from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";
import { LobbyError } from "@/src/backend/services/lobbies/lobbyError";

export const runtime = "nodejs";

const { lobbyService, unoGameService } = DependencyContainer.getInstance();

type RouteContext = { params: Promise<{ lobbyId: string }> };

export async function GET(_request: Request, context: RouteContext) {
	return withAuthenticatedLobbyUser(async (userId) => {
		const { lobbyId } = await context.params;
		const invalidResponse = invalidLobbyIdResponse(lobbyId);
		if (invalidResponse) return invalidResponse;

		const lobby = await lobbyService.getLobby(lobbyId);
		if (!lobby.members.some((member) => member.id === String(userId))) {
			throw new LobbyError("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
		}
		return Response.json({ game: unoGameService.getGame(lobby, userId) });
	});
}

export async function POST(request: Request, context: RouteContext) {
	return withAuthenticatedLobbyUser(async (userId) => {
		const { lobbyId } = await context.params;
		const invalidResponse = invalidLobbyIdResponse(lobbyId);
		if (invalidResponse) return invalidResponse;

		let body: { action?: unknown };
		try {
			const parsed: unknown = await request.json();
			if (!parsed || typeof parsed !== "object") {
				return lobbyErrorResponse(400, "INVALID_REQUEST", "A start action is required.");
			}
			body = parsed as { action?: unknown };
		} catch {
			return lobbyErrorResponse(400, "INVALID_REQUEST", "A start action is required.");
		}
		if (body.action !== "start") {
			return lobbyErrorResponse(400, "INVALID_ACTION", "A start action is required.");
		}

		const lobby = await lobbyService.getLobby(lobbyId);
		if (!lobby.members.some((member) => member.id === String(userId))) {
			throw new LobbyError("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
		}
		const game = unoGameService.startGame(lobby, userId);
		notifyLobbyChanges(lobbyId);
		return Response.json({ game });
	});
}
