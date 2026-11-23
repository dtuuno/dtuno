import { DefaultSession } from "next-auth";
import type { UserRole } from "@/src/backend/model/userEntity";

declare module "next-auth" {
    interface User {
        username: string;
        role?: UserRole;
    }

    interface Session {
        user: {
            id: string;
            username?: string;
            role?: UserRole;
        } & DefaultSession["user"];
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id?: string;
        username?: string;
        role?: string;
    }
}
