import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/src/backend/dependencyContainer/dependencyContainer", async () => {
    const { MockDependencyContainer } = await import("../mocks/mockDependencyContainer");
    return { DependencyContainer: MockDependencyContainer };
});

import { POST } from "../../src/app/api/auth/register/route";
import { mockAuthenticationService } from "../mocks/mockDependencyContainer";

function request(body: string) {
    return new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
    });
}

describe("POST /api/auth/register", () => {
    beforeEach(() => {
        mockAuthenticationService.reset();
    });

    it("returns 400 for malformed JSON", async () => {
        const response = await POST(request("{"));

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({
            error: "Request body must be valid JSON",
        });
        expect(mockAuthenticationService.registerUser).not.toHaveBeenCalled();
    });

    it("returns 400 when username or password is missing", async () => {
        const response = await POST(request(JSON.stringify({ username: "alice" })));

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({
            error: "username and password are required",
        });
        expect(mockAuthenticationService.registerUser).not.toHaveBeenCalled();
    });

    it("returns the created user with status 201", async () => {
        const user = { id: "7", email: "alice@example.com", name: null };
        mockAuthenticationService.registerUser.mockResolvedValue(user);

        const response = await POST(
            request(JSON.stringify({ username: "alice@example.com", password: "secret1" })),
        );

        expect(response.status).toBe(201);
        await expect(response.json()).resolves.toEqual({ user });
        expect(mockAuthenticationService.registerUser).toHaveBeenCalledWith(
            "alice@example.com",
            "secret1",
        );
    });

    it("returns 409 when the username is already registered", async () => {
        mockAuthenticationService.registerUser.mockRejectedValue(
            new Error("Username is already registered"),
        );

        const response = await POST(
            request(JSON.stringify({ username: "alice", password: "secret1" })),
        );

        expect(response.status).toBe(409);
        await expect(response.json()).resolves.toEqual({
            error: "Username is already registered",
        });
    });

    it("returns 400 for service validation errors", async () => {
        mockAuthenticationService.registerUser.mockRejectedValue(
            new Error("Password must be at least 6 characters long"),
        );

        const response = await POST(
            request(JSON.stringify({ username: "alice", password: "123" })),
        );

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({
            error: "Password must be at least 6 characters long",
        });
    });
});
