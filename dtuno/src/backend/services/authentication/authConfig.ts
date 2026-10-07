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

    return { id: user.id, username: user.username };
}

export function createAuthConfig(
    authenticationService: AuthenticationServiceInterface,
): NextAuthConfig {
    return {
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
                return session;
            },
        },
    };
}
