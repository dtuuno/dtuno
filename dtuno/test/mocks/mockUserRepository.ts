import { vi } from "vitest";
import type { UserRecord, UserRepository } from "@/src/backend/services/interfaces/userRepositoryInterface";

export class MockUserRepository implements UserRepository {
    readonly users = new Map<string, UserRecord>();
    private nextId = 1;

    readonly findByEmail = vi.fn(async (email: string) => this.users.get(email) ?? null);

    readonly create = vi.fn(async (email: string, password: string) => {
        const user: UserRecord = {
            id: this.nextId++,
            email,
            name: null,
            password,
        };
        this.users.set(email, user);
        return { id: user.id, email: user.email, name: user.name };
    });

    addUser(user: UserRecord) {
        this.users.set(user.email, user);
    }
}
