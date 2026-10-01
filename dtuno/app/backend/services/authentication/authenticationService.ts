import { randomBytes, scrypt as scryptCallback, timingSafeEqual} from "node:crypto";
import { promisify } from "node:util";
import { db } from "@/app/prisma/db";
import type { UserEntity } from "../../model/userEntity";
import type { AuthenticationServiceInterface } from "../interfaces/authenticationServiceInterface";

const scrypt = promisify(scryptCallback);

function hashPassword(password: string, salt: string): Promise<Buffer> {
    return scrypt(password, salt, 64) as Promise<Buffer>;
}

function toEntity(user: { id: number; email: string; name: string | null }): UserEntity {
    return { id: String(user.id), email: user.email, name: user.name };
}

export class AuthenticationService implements AuthenticationServiceInterface {
    async registerUser(username: string, password: string): Promise<UserEntity> {
        const normalizedUsername = username.trim().toLowerCase();

        if (!normalizedUsername) {
            throw new Error("Username is required");
        }

        if (password.length < 6) {
            throw new Error("Password must be at least 6 characters long");
        }

        const existing = await db.orm.public.User
            .where((u) => u.email.eq(normalizedUsername))
            .first();

        if (existing) {
            throw new Error("Username is already registered");
        }

        const salt = randomBytes(16).toString("hex");
        const derivedKey = await hashPassword(password, salt);
        const passwordHash = `${salt}:${derivedKey.toString("hex")}`;

        const created = await db.orm.public.User
            .select("id", "email", "name")
            .create({ email: normalizedUsername, password: passwordHash });

        return toEntity(created);
    }

    async loginUser(username: string, password: string): Promise<UserEntity | null> {
        return this.verifyCredentials(username, password);
    }

    async verifyCredentials(username: string, password: string): Promise<UserEntity | null> {
        const normalizedUsername = username.trim().toLowerCase();

        const user = await db.orm.public.User
            .where((u) => u.email.eq(normalizedUsername))
            .first();

        if (!user) {
            return null;
        }

        const [salt, storedHashHex] = user.password.split(":");

        if (!salt || !storedHashHex) {
            return null;
        }

        const storedHash = Buffer.from(storedHashHex, "hex");
        const derivedKey = await hashPassword(password, salt);

        if (
            derivedKey.length !== storedHash.length ||
            !timingSafeEqual(derivedKey, storedHash)
        ) {
            return null;
        }

        return toEntity(user);
    }
}