import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const authState = vi.hoisted(() => ({
    session: null as { user?: { id: string; username?: string; role?: string } } | null,
}));

vi.mock("@/src/backend/services/authentication/auth", () => ({
    auth: (handler: (request: NextRequest & { auth: unknown }) => unknown) =>
        (request: NextRequest) => handler(Object.assign(request, { auth: authState.session })),
}));

import proxyDefault, { config } from "@/src/proxy";
import { getRedirectUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";

const proxy = proxyDefault as unknown as (request: NextRequest) => Promise<Response>;

function request(path: string, method: string = "GET") {
    return new NextRequest(`http://localhost${path}`, { method });
}

const authenticatedSession = {
    user: { id: "1", username: "alice", role: "USER" as const },
};

describe("default-deny proxy", () => {
    beforeEach(() => {
        authState.session = null;
    });

    it("allows the welcome page without a session", async () => {
        const response = await proxy(request("/"));

        expect(response.status).toBe(200);
        expect(getRedirectUrl(response as never)).toBeNull();
    });

    it("allows the Auth.js and register endpoints without a session", async () => {
        for (const path of ["/api/auth/session", "/api/auth/signin", "/api/auth/register"]) {
            const response = await proxy(request(path, "POST"));

            expect(response.status).toBe(200);
            expect(getRedirectUrl(response as never)).toBeNull();
        }
    });

    it("denies protected API routes without a session", async () => {
        const response = await proxy(request("/api/lobbies"));

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "UNAUTHENTICATED",
                message: "Authentication is required.",
            },
        });
    });

    it("denies unknown API routes without a session", async () => {
        const response = await proxy(request("/api/some-future-endpoint"));

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "UNAUTHENTICATED",
                message: "Authentication is required.",
            },
        });
    });

    it("redirects protected pages to the welcome screen without a session", async () => {
        for (const path of ["/lobbies", "/users", "/game", "/game/123e4567"]) {
            const response = await proxy(request(path));

            expect(response.status).toBe(307);
            expect(getRedirectUrl(response as never)).toBe("http://localhost/");
        }
    });

    it("allows protected API routes and pages with a session", async () => {
        authState.session = authenticatedSession;

        for (const path of ["/api/lobbies", "/api/lobbies/me", "/users", "/game/123e4567"]) {
            const response = await proxy(request(path));

            expect(response.status).toBe(200);
            expect(getRedirectUrl(response as never)).toBeNull();
        }
    });

    it("runs the proxy for pages and API routes", () => {
        for (const path of ["/", "/users", "/lobbies", "/api/lobbies", "/api/auth/register"]) {
            expect(unstable_doesMiddlewareMatch({ config, url: `http://localhost${path}` })).toBe(true);
        }
    });

    it("skips the proxy for static assets", () => {
        for (const path of [
            "/_next/static/chunks/main.js",
            "/_next/image?url=%2Funo%2FWild.png",
            "/_next/webpack-hmr",
            "/uno/Deck.png",
            "/favicon.ico",
        ]) {
            expect(unstable_doesMiddlewareMatch({ config, url: `http://localhost${path}` })).toBe(false);
        }
    });
});
