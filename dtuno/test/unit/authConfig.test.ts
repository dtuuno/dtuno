import { describe, expect, it } from "vitest";
import { authorizeCredentials } from "@/src/backend/services/authentication/authConfig";
import { MockAuthenticationService } from "../mocks/mockAuthenticationService";

describe("credentials authentication", () => {
    it("rejects missing credentials without calling the service", async () => {
        const service = new MockAuthenticationService();

        expect(await authorizeCredentials({ username: "alice" }, service)).toBeNull();
        expect(service.verifyCredentials).not.toHaveBeenCalled();
    });

    it("returns null when the service rejects the credentials", async () => {
        const service = new MockAuthenticationService();
        service.verifyCredentials.mockResolvedValue(null);

        expect(await authorizeCredentials({ username: "alice", password: "wrongpass" }, service)).toBeNull();
        expect(service.verifyCredentials).toHaveBeenCalledWith("alice", "wrongpass");
    });

    it("returns a NextAuth user and falls back to email when the name is empty", async () => {
        const service = new MockAuthenticationService();
        service.verifyCredentials.mockResolvedValue({
            id: "7",
            email: "alice@example.com",
            name: null,
        });

        expect(
            await authorizeCredentials(
                { username: "alice@example.com", password: "secret1" },
                service,
            ),
        ).toEqual({
            id: "7",
            email: "alice@example.com",
            name: "alice@example.com",
        });
    });
});
