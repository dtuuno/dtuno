import { withAuthenticatedLobbyUser } from "@/src/backend/services/lobbies/lobbyRouteHelpers";
import { createLobbyRealtimeToken } from "@/src/backend/services/lobbies/lobbyRealtimeToken";

export const runtime = "nodejs";

export async function POST() {
    return withAuthenticatedLobbyUser(async (userId) => {
        const token = await createLobbyRealtimeToken(userId);
        return Response.json({ token });
    });
}
