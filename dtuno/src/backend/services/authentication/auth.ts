import NextAuth from "next-auth";
import { DependencyContainer } from "../../dependencyContainer/dependencyContainer";
import { createAuthConfig } from "./authConfig";

const { authenticationService } = DependencyContainer.getInstance();

export const { handlers, auth, signIn, signOut } = NextAuth(
    createAuthConfig(authenticationService),
);
