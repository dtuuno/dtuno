import { vi } from "vitest";
import type { UserRecord, UserRepository } from "@/src/backend/services/interfaces/userRepositoryInterface";

export class MockUserRepository implements UserRepository {
    readonly users = new Map<string, UserRecord>();
    private nextId = 1;

    readonly findByUsername = vi.fn(async (username: string) => this.users.get(username) ?? null);

    readonly create = vi.fn(async (username: string, password: string) => {
        const user: UserRecord = {
            id: this.nextId++,
            username,
            password,
            role: "USER",
        };
        this.users.set(username, user);
        return { id: user.id, username: user.username, role: user.role };
    });

    addUser(user: UserRecord) {
        this.users.set(user.username, user);
    }
}
