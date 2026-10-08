import { auth } from "../authentication/auth";
import { LobbyError } from "./lobbyError";

type LobbyAction = (userId: number) => Promise<Response>;

export async function withAuthenticatedLobbyUser(action: LobbyAction): Promise<Response> {
    try {
        const session = await auth();
        const sessionUserId = session?.user?.id;
        const userId = sessionUserId ? Number(sessionUserId) : Number.NaN;

        if (!Number.isSafeInteger(userId) || userId <= 0) {
            return lobbyErrorResponse(
                401,
                "UNAUTHENTICATED",
                "Authentication is required.",
            );
        }

        return await action(userId);
    } catch (error) {
        if (error instanceof LobbyError) {
            return lobbyErrorResponse(error.status, error.code, error.message);
        }

        console.error("Lobby API request failed", error);
        return lobbyErrorResponse(
            500,
            "INTERNAL_ERROR",
            "The lobby request could not be completed.",
        );
    }
}

export function lobbyErrorResponse(status: number, code: string, message: string): Response {
    return Response.json({ error: { code, message } }, { status });
}

export function invalidLobbyIdResponse(lobbyId: string): Response | null {
    if (lobbyId.trim().length > 0 && lobbyId.length <= 128) {
        return null;
    }

    return lobbyErrorResponse(400, "INVALID_LOBBY_ID", "A valid lobby ID is required.");
}
