import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { DependencyContainer } from "../../dependencyContainer/dependencyContainer";

const { authenticationService } = DependencyContainer.getInstance();

export const { handlers, auth, signIn, signOut } = NextAuth({
    session: { strategy: "jwt" },
    providers: [
        Credentials({
            credentials: {
                username: {},
                password: {},
            },
            authorize: async (credentials) => {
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
            },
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
});
