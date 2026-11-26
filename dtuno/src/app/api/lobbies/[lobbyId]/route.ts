import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import {
    invalidLobbyIdResponse,
    withAuthenticatedLobbyUser,
} from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";

export const runtime = "nodejs";

const { lobbyService, unoGameService } = DependencyContainer.getInstance();

type LobbyRouteContext = {
    params: Promise<{ lobbyId: string }>;
};

export async function GET(_request: Request, context: LobbyRouteContext) {
    return withAuthenticatedLobbyUser(async () => {
        const { lobbyId } = await context.params;
        const invalidIdResponse = invalidLobbyIdResponse(lobbyId);
        if (invalidIdResponse) {
            return invalidIdResponse;
        }

        const lobby = await lobbyService.getLobby(lobbyId);
        return Response.json({ lobby });
    });
}

export async function DELETE(_request: Request, context: LobbyRouteContext) {
    return withAuthenticatedLobbyUser(async (userId) => {
        const { lobbyId } = await context.params;
        const invalidIdResponse = invalidLobbyIdResponse(lobbyId);
        if (invalidIdResponse) {
            return invalidIdResponse;
        }

        await lobbyService.deleteLobby(lobbyId, userId);
        unoGameService.clearGame(lobbyId);
        notifyLobbyChanges(lobbyId);
        return new Response(null, { status: 204 });
    });
}
