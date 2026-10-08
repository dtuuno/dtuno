import { createServer } from "node:http";
import nextEnv from "@next/env";
import next from "next";
import { jwtVerify } from "jose";
import { Server } from "socket.io";

nextEnv.loadEnvConfig(process.cwd());

const dev = process.argv.includes("dev");
const hostname = process.env.HOSTNAME ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);
const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

if (!secret) {
    throw new Error("AUTH_SECRET must be configured to start the lobby WebSocket server.");
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const httpServer = createServer();
const io = new Server(httpServer, {
    transports: ["websocket"],
});

globalThis.lobbyRealtimeServer = io;

io.use(async (socket, nextConnection) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || token.length === 0) {
        nextConnection(new Error("Authentication required."));
        return;
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
        const userId = Number(payload.sub);
        if (!Number.isSafeInteger(userId) || userId <= 0) {
            nextConnection(new Error("Authentication required."));
            return;
        }
        socket.data.userId = userId;
        nextConnection();
    } catch {
        nextConnection(new Error("Authentication required."));
    }
});

await app.prepare();
httpServer.on("request", (request, response) => {
    handle(request, response);
});
httpServer.on("upgrade", (request, socket, head) => {
    if (request.url?.startsWith("/_next/webpack-hmr")) {
        app.getUpgradeHandler()(request, socket, head);
    }
});

httpServer.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
});
