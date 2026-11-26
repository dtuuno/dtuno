import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { auth } from "./backend/services/authentication/auth";

const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_LIMIT_MAX_REQUESTS = 5;
const authRequestCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimitedAuthRequest(request: Request & { nextUrl: URL }): boolean {
    const path = request.nextUrl.pathname;
    if (
        request.method !== "POST" ||
        (path !== "/api/auth/register" && path !== "/api/auth/callback/credentials")
    ) {
        return false;
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor?.split(",")[0]?.trim() || "unknown";
    const key = `${path}:${clientIp}`;
    const now = Date.now();
    for (const [entryKey, entry] of authRequestCounts) {
        if (entry.resetAt <= now) {
            authRequestCounts.delete(entryKey);
        }
    }
    const current = authRequestCounts.get(key);
    const bucket = !current || current.resetAt <= now
        ? { count: 0, resetAt: now + AUTH_RATE_LIMIT_WINDOW_MS }
        : current;

    if (bucket.count >= AUTH_RATE_LIMIT_MAX_REQUESTS) {
        return true;
    }

    bucket.count += 1;
    authRequestCounts.set(key, bucket);
    return false;
}

// For now only serve the homepage '/' to unauthenticated users.
const PUBLIC_PATHS = new Set(["/"]);
// Only allow unauthenticated users to access the public API endpoints and static files.
const PUBLIC_API_PREFIX = "/api/auth/";
const PUBLIC_STATIC_PREFIXES = ["/_next/", "/uno/", "/favicon.ico"];

function isPublicPath(pathname: string): boolean {
    if (PUBLIC_PATHS.has(pathname)) {
        return true;
    }
    if (pathname.startsWith(PUBLIC_API_PREFIX)) {
        return true;
    }
    return PUBLIC_STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

const authenticatedProxy = auth((request) => {
    const { pathname } = request.nextUrl;

    if (isPublicPath(pathname)) {
        return NextResponse.next();
    }

    if (request.auth) {
        return NextResponse.next();
    }

    if (pathname.startsWith("/api/")) {
        return Response.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 },
        );
    }

    return NextResponse.redirect(new URL("/", request.url));
}) as unknown as (request: NextRequest, event: NextFetchEvent) => Promise<Response>;

export default function proxy(request: NextRequest, event: NextFetchEvent) {
    if (isRateLimitedAuthRequest(request)) {
        const retryAfter = Math.ceil(AUTH_RATE_LIMIT_WINDOW_MS / 1000);
        const message = "Too many authentication attempts. Try again later.";
        const body = request.nextUrl.pathname === "/api/auth/callback/credentials"
            ? { url: new URL("/api/auth/signin?error=RateLimited", request.url).toString() }
            : { error: message };
        return Response.json(
            body,
            { status: 429, headers: { "Retry-After": String(retryAfter) } },
        );
    }

    return authenticatedProxy(request, event);
}

// For the proxy config we need to match all paths except for the static files and the uno path.
// The static files are served from the _next/static and _next/image paths, and the uno path is used for the Uno game.
export const config = {
    matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|uno/).*)"],
};
