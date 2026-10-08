import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import { withAuthenticatedLobbyUser } from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";

export const runtime = "nodejs";

const { lobbyService } = DependencyContainer.getInstance();

export async function GET() {
    return withAuthenticatedLobbyUser(async () => {
        const lobbies = await lobbyService.listAvailableLobbies();
        return Response.json({ lobbies });
    });
}

export async function POST() {
    return withAuthenticatedLobbyUser(async (userId) => {
        const lobby = await lobbyService.createLobby(userId);
        notifyLobbyChanges();
        return Response.json({ lobby }, { status: 201 });
    });
}
