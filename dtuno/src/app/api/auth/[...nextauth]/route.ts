import { handlers } from "@/src/backend/services/authentication/auth";

export const runtime = "nodejs";

export const { GET, POST } = handlers;
