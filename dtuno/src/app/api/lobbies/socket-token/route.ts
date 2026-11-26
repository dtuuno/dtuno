import { withAuthenticatedLobbyUser } from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { createLobbyRealtimeToken } from "@/src/backend/services/lobbies/lobbyRealtimeToken";
import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";

export const runtime = "nodejs";
const { lobbyService } = DependencyContainer.getInstance();

export async function POST() {
    return withAuthenticatedLobbyUser(async (userId) => {
        const lobby = await lobbyService.getUserLobby(userId);
        const token = await createLobbyRealtimeToken(userId, lobby?.id ?? null);
        return Response.json({ token });
    });
}
