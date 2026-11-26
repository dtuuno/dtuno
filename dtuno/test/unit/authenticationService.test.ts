import { describe, expect, it, vi } from "vitest";
import { AuthenticationService } from "@/src/backend/services/authentication/authenticationService";
import { MockUserRepository } from "../mocks/mockUserRepository";

const VALID_PASSWORD = "purple-lantern-river";

describe("AuthenticationService", () => {
    it("normalizes usernames and stores a password hash on registration", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        const user = await service.registerUser("  Alice ", VALID_PASSWORD);

        expect(user).toEqual({ id: "1", username: "alice", role: "USER" });
        expect(userRepository.create).toHaveBeenCalledTimes(1);
        const storedHash = vi.mocked(userRepository.create).mock.calls[0]?.[1];
        expect(storedHash).toMatch(/^[\da-f]{32}:[\da-f]{128}$/i);
        expect(storedHash).not.toContain(VALID_PASSWORD);
    });

    it("rejects a blank username", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("   ", VALID_PASSWORD)).rejects.toThrow(
            "Username is required",
        );
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it("rejects passwords shorter than 15 characters", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("alice", "a".repeat(14))).rejects.toThrow(
            "Password must be at least 15 characters long",
        );
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it("rejects passwords longer than 128 characters", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("alice", "a".repeat(129))).rejects.toThrow(
            "Password must be at most 128 characters long",
        );
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it("accepts passwords of exactly 15 and 128 characters", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(
            service.registerUser("alice", VALID_PASSWORD.slice(0, 15)),
        ).resolves.toMatchObject({ username: "alice" });
        await expect(
            service.registerUser("bob", VALID_PASSWORD.padEnd(128, "x")),
        ).resolves.toMatchObject({ username: "bob" });
    });

    it("rejects a password based on the normalized username", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("  Alice ", "alice-password-1")).rejects.toThrow(
            "Password must not be based on your username or the site name",
        );
        expect(userRepository.create).not.toHaveBeenCalled();
    });

    it("rejects an already registered username", async () => {
        const userRepository = new MockUserRepository();
        userRepository.addUser({ id: 1, username: "alice", password: "stored-hash", role: "USER" });
        const service = new AuthenticationService(userRepository);

        await expect(service.registerUser("Alice", VALID_PASSWORD)).rejects.toThrow(
            "Username is already registered",
        );
        expect(userRepository.create).not.toHaveBeenCalled();
    });

    it("authenticates a registered user with case-insensitive username matching", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("alice", VALID_PASSWORD);

        await expect(service.loginUser(" ALICE ", VALID_PASSWORD)).resolves.toEqual({
            id: "1",
            username: "alice",
            role: "USER",
        });
    });

    it("carries an ADMIN role through authentication", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("bob", VALID_PASSWORD);
        userRepository.users.get("bob")!.role = "ADMIN";

        await expect(service.loginUser("bob", VALID_PASSWORD)).resolves.toEqual({
            id: "1",
            username: "bob",
            role: "ADMIN",
        });
    });

    it("returns null for an unknown user or incorrect password", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);
        await service.registerUser("alice", VALID_PASSWORD);

        await expect(service.verifyCredentials("missing-user", VALID_PASSWORD)).resolves.toBeNull();
        await expect(service.verifyCredentials("alice", "wrongpass")).resolves.toBeNull();
    });

    it("returns null for an over-long password without looking up the user", async () => {
        const userRepository = new MockUserRepository();
        const service = new AuthenticationService(userRepository);

        await expect(service.verifyCredentials("alice", "a".repeat(129))).resolves.toBeNull();
        expect(userRepository.findByUsername).not.toHaveBeenCalled();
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

        await expect(service.verifyCredentials("alice", VALID_PASSWORD)).resolves.toBeNull();
    });
});
