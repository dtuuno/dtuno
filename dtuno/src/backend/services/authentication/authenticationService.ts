import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { UserEntity, UserRole } from "../../model/userEntity";
import type { UserRepository } from "../interfaces/userRepositoryInterface";
import type { AuthenticationServiceInterface } from "../interfaces/authenticationServiceInterface";
import { PASSWORD_MAX_LENGTH, validateNewPassword } from "./passwordPolicy";

const scrypt = promisify(scryptCallback);

function hashPassword(password: string, salt: string): Promise<Buffer> {
    return scrypt(password, salt, 64) as Promise<Buffer>;
}

function toUserRole(role: string): UserRole {
    return role === "ADMIN" ? "ADMIN" : "USER";
}

function toEntity(user: { id: number; username: string; role: string }): UserEntity {
    return { id: String(user.id), username: user.username, role: toUserRole(user.role) };
}

export class AuthenticationService implements AuthenticationServiceInterface {
    constructor(private readonly userRepository: UserRepository) {}

    async registerUser(username: string, password: string): Promise<UserEntity> {
        const normalizedUsername = username.trim().toLowerCase();

        if (!normalizedUsername) {
            throw new Error("Username is required");
        }

        validateNewPassword(password, normalizedUsername);

        const existing = await this.userRepository.findByUsername(normalizedUsername);

        if (existing) {
            throw new Error("Username is already registered");
        }

        const salt = randomBytes(16).toString("hex");
        const derivedKey = await hashPassword(password, salt);
        const passwordHash = `${salt}:${derivedKey.toString("hex")}`;

        const created = await this.userRepository.create(normalizedUsername, passwordHash);

        return toEntity(created);
    }

    async loginUser(username: string, password: string): Promise<UserEntity | null> {
        return this.verifyCredentials(username, password);
    }

    async verifyCredentials(username: string, password: string): Promise<UserEntity | null> {
        // No valid account can have a longer password, so skip the scrypt work.
        if (password.length > PASSWORD_MAX_LENGTH) {
            return null;
        }

        const normalizedUsername = username.trim().toLowerCase();

        const user = await this.userRepository.findByUsername(normalizedUsername);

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
