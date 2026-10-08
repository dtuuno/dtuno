import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import {
    invalidLobbyIdResponse,
    withAuthenticatedLobbyUser,
} from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";

export const runtime = "nodejs";

const { lobbyService } = DependencyContainer.getInstance();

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

        const lobby = await lobbyService.joinLobby(lobbyId, userId);
        notifyLobbyChanges();
        return Response.json({ lobby });
    });
}
