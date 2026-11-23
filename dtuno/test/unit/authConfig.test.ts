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

    it("returns the authenticated user as the NextAuth identity", async () => {
        const service = new MockAuthenticationService();
        service.verifyCredentials.mockResolvedValue({
            id: "7",
            username: "alice",
            role: "USER",
        });

        expect(
            await authorizeCredentials(
                { username: "alice", password: "secret1" },
                service,
            ),
        ).toEqual({
            id: "7",
            username: "alice",
            role: "USER",
        });
    });

    it("returns an admin role as the NextAuth identity", async () => {
        const service = new MockAuthenticationService();
        service.verifyCredentials.mockResolvedValue({
            id: "9",
            username: "grace",
            role: "ADMIN",
        });

        expect(
            await authorizeCredentials(
                { username: "grace", password: "secret1" },
                service,
            ),
        ).toEqual({
            id: "9",
            username: "grace",
            role: "ADMIN",
        });
    });
});
