import { SignJWT } from "jose";

export async function createLobbyRealtimeToken(userId: number, lobbyId: string | null): Promise<string> {
    const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
    if (!secret) {
        throw new Error("AUTH_SECRET is not configured.");
    }

    return new SignJWT({ lobbyId })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(String(userId))
        .setIssuedAt()
        .setExpirationTime("30s")
        .sign(new TextEncoder().encode(secret));
}
