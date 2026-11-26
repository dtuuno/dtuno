import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import {
    invalidLobbyIdResponse,
    withAuthenticatedLobbyUser,
} from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";
import { LobbyError } from "@/src/backend/services/lobbies/lobbyError";

export const runtime = "nodejs";

const { lobbyService, unoGameService } = DependencyContainer.getInstance();

type LobbyRouteContext = {
    params: Promise<{ lobbyId: string }>;
};

export async function POST(_request: Request, context: LobbyRouteContext) {
    return withAuthenticatedLobbyUser(async (userId) => {
        const { lobbyId } = await context.params;
        const invalidIdResponse = invalidLobbyIdResponse(lobbyId);
        if (invalidIdResponse) {
            return invalidIdResponse;
        }

        if (unoGameService.hasGame(lobbyId)) {
            throw new LobbyError("GAME_ALREADY_STARTED", "This lobby has already started a game.");
        }

        const lobby = await lobbyService.joinLobby(lobbyId, userId);
        notifyLobbyChanges(lobbyId);
        return Response.json({ lobby });
    });
}
