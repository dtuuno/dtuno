import { DependencyContainer } from "@/src/backend/dependencyContainer/dependencyContainer";
import { withAuthenticatedLobbyUser } from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { notifyLobbyChanges } from "@/src/backend/services/lobbies/lobbyRealtime";

export const runtime = "nodejs";

const { lobbyService, unoGameService } = DependencyContainer.getInstance();

export async function GET() {
    return withAuthenticatedLobbyUser(async () => {
        const availableLobbies = await lobbyService.listAvailableLobbies();
        const lobbies = availableLobbies.filter((lobby) => !unoGameService.hasGame(lobby.id));
        return Response.json({ lobbies });
    });
}

export async function POST(request: Request) {
    return withAuthenticatedLobbyUser(async (userId) => {
        const body: unknown = await request.json().catch(() => null);
        const name = typeof body === "object" && body !== null && "name" in body
            ? String((body as { name: unknown }).name)
            : undefined;
        const lobby = await lobbyService.createLobby(userId, name);
        notifyLobbyChanges(lobby.id);
        return Response.json({ lobby }, { status: 201 });
    });
}
