import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { AuthenticationServiceInterface } from "../interfaces/authenticationServiceInterface";

export async function authorizeCredentials(
    credentials: Partial<Record<string, unknown>> | undefined,
    authenticationService: AuthenticationServiceInterface,
) {
    const username = credentials?.username as string | undefined;
    const password = credentials?.password as string | undefined;

    if (!username || !password) {
        return null;
    }

    const user = await authenticationService.verifyCredentials(username, password);

    if (!user) {
        return null;
    }

    return { id: user.id, username: user.username, role: user.role };
}

export function createAuthConfig(
    authenticationService: AuthenticationServiceInterface,
): NextAuthConfig {
    return {
        // The app runs behind Docker/proxies where the Host header is not
        // automatically trusted (Auth.js only auto-trusts it in dev).
        trustHost: true,
        session: { strategy: "jwt" },
        providers: [
            Credentials({
                credentials: {
                    username: {},
                    password: {},
                },
                authorize: (credentials) => authorizeCredentials(credentials, authenticationService),
            }),
        ],
        callbacks: {
            jwt({ token, user }) {
                if (user) {
                    token.id = user.id;
                    token.username = user.username;
                    token.role = user.role;
                }
                return token;
            },
            session({ session, token }) {
                if (typeof token.id === "string") {
                    session.user.id = token.id;
                }
                if (typeof token.username === "string") {
                    session.user.username = token.username;
                }
                if (token.role === "USER" || token.role === "ADMIN") {
                    session.user.role = token.role;
                }
                return session;
            },
        },
    };
}
