import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import { withAuthenticatedLobbyUser } from "@/src/backend/services/lobbies/lobbyRouteHelpers";

export const runtime = "nodejs";

const { lobbyService } = DependencyContainer.getInstance();

export async function GET() {
    return withAuthenticatedLobbyUser(async (userId) => {
        const lobby = await lobbyService.getUserLobby(userId);
        return Response.json({ lobby });
    });
}
