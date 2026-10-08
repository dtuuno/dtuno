import { SignJWT } from "jose";

export async function createLobbyRealtimeToken(userId: number): Promise<string> {
    const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
    if (!secret) {
        throw new Error("AUTH_SECRET is not configured.");
    }

    return new SignJWT({})
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(String(userId))
        .setIssuedAt()
        .setExpirationTime("2m")
        .sign(new TextEncoder().encode(secret));
}
