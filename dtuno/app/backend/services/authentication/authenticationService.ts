import { randomBytes, scrypt as scryptCallback, timingSafeEqual} from "node:crypto";
import { promisify } from "node:util";
import type { UserEntity } from "../../model/userEntity";
import type { AuthenticationServiceInterface } from "../interfaces/authenticationServiceInterface";

const scrypt = promisify(scryptCallback);

export class AuthenticationService implements AuthenticationServiceInterface {
    private static readonly users = new Map<string, UserEntity>();

    async registerUser(username: string, password: string): Promise<string> {
        const normalizedUsername = username.trim().toLowerCase();

        if (!normalizedUsername) {
            throw new Error("Username is required");
        }

        if (password.length < 6) {
            throw new Error("Password must be at least 6 characters long");
        }

        if (AuthenticationService.users.has(normalizedUsername)) {
            throw new Error("Username is already registered");
        }

        const salt = randomBytes(16).toString("hex");
        const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
        const passwordHash = `${salt}:${derivedKey.toString("hex")}`;
        const token = randomBytes(32).toString("hex");

        const user: UserEntity = {
            id: randomBytes(16).toString("hex"),
            email: normalizedUsername,
            password: passwordHash,
            token,
        };

        // insert into real database when we have that
        AuthenticationService.users.set(normalizedUsername, user);

        return token;
    }

    async loginUser(username: string, password: string): Promise<string> {
        const normalizedUsername = username.trim().toLowerCase();

        // get the user from the actual database once we have that
        const user = AuthenticationService.users.get(normalizedUsername);

        if (!user) {
            throw new Error("Invalid username or password");
        }

        const [salt, storedHashHex] = user.password.split(":");

        if (!salt || !storedHashHex) {
            throw new Error("Invalid username or password");
        }

        const storedHash = Buffer.from(storedHashHex, "hex");
        const derivedKey = (await scrypt(password, salt, storedHash.length)) as Buffer;

        if (
            derivedKey.length !== storedHash.length ||
            !timingSafeEqual(derivedKey, storedHash)
        ) {
            throw new Error("Invalid username or password");
        }

        const token = randomBytes(32).toString("hex");
        user.token = token;

        return token;
    }
}