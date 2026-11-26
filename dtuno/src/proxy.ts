import { NextResponse } from "next/server";
import { auth } from "./backend/services/authentication/auth";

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

export default auth((request) => {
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
});

// For the proxy config we need to match all paths except for the static files and the uno path.
// The static files are served from the _next/static and _next/image paths, and the uno path is used for the Uno game.
export const config = {
    matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|uno/).*)"],
};
