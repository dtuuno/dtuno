import { DependencyContainer } from "@/app/backend/dependencyContainer/dependencyContainer";

export const runtime = "nodejs";

const { authenticationService } = DependencyContainer.getInstance();

export async function POST(request: Request) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }

    if (!isRegisterRequest(body)) {
        return Response.json(
            { error: "username and password are required" },
            { status: 400 },
        );
    }

    try {
        const token = await authenticationService.registerUser(body.username, body.password);

        return Response.json({ token }, { status: 201 });
    } catch (error) {
        if (!(error instanceof Error)) {
            return Response.json({ error: "Registration failed" }, { status: 500 });
        }

        const status = error.message === "Username is already registered" ? 409 : 400;
        return Response.json({ error: error.message }, { status });
    }
}

function isRegisterRequest(value: unknown): value is { username: string; password: string } {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const request = value as Record<string, unknown>;
    return typeof request.username === "string" && typeof request.password === "string";
}
