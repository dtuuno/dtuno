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

    return { id: user.id, email: user.email, name: user.name ?? user.email };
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
                }
                return token;
            },
            session({ session, token }) {
                if (token.id) {
                    session.user.id = token.id as string;
                }
                return session;
            },
        },
    };
}
