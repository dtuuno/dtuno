import { describe, expect, it, vi } from "vitest";
import { AuthenticationService } from "@/src/backend/services/authentication/authenticationService";
import { MockUserRepository } from "../mocks/mockUserRepository";

describe("AuthenticationService", () => {
    it("normalizes usernames and stores a password hash on registration", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        const user = await service.registerUser("  Alice ", "secret1");

        expect(user).toEqual({ id: "1", username: "alice", role: "USER" });
        expect(userRepository.create).toHaveBeenCalledTimes(1);
        const storedHash = vi.mocked(userRepository.create).mock.calls[0]?.[1];
        expect(storedHash).toMatch(/^[\da-f]{32}:[\da-f]{128}$/i);
        expect(storedHash).not.toContain("secret1");
    });

    it("rejects a blank username", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("   ", "secret1")).rejects.toThrow(
            "Username is required",
        );
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it("rejects passwords shorter than six characters", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("alice", "12345")).rejects.toThrow(
            "Password must be at least 6 characters long",
        );
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it("rejects an already registered username", async () => {
        const userRepository = new MockUserRepository();
        userRepository.addUser({ id: 1, username: "alice", password: "stored-hash", role: "USER" });
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("Alice", "secret1")).rejects.toThrow(
            "Username is already registered",
        );
        expect(userRepository.create).not.toHaveBeenCalled();
    });

    it("authenticates a registered user with case-insensitive username matching", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("alice", "secret1");

        await expect(service.loginUser(" ALICE ", "secret1")).resolves.toEqual({
            id: "1",
            username: "alice",
            role: "USER",
        });
    });

    it("carries an ADMIN role through authentication", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("bob", "secret1");
        userRepository.users.get("bob")!.role = "ADMIN";

        await expect(service.loginUser("bob", "secret1")).resolves.toEqual({
            id: "1",
            username: "bob",
            role: "ADMIN",
        });
    });

    it("returns null for an unknown user or incorrect password", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("alice", "secret1");

        await expect(service.verifyCredentials("missing-user", "secret1")).resolves.toBeNull();
        await expect(service.verifyCredentials("alice", "wrongpass")).resolves.toBeNull();
    });

    it("returns null for a stored password hash with an invalid format", async () => {
        const userRepository = new MockUserRepository();
        userRepository.addUser({
            id: 1,
            username: "alice",
            password: "invalid-hash",
            role: "USER",
        });
        const service = new AuthenticationService(userRepository);

        await expect(service.verifyCredentials("alice", "secret1")).resolves.toBeNull();
    });
});
