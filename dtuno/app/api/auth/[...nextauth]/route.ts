import { handlers } from "@/app/backend/services/authentication/auth";

export const runtime = "nodejs";

export const { GET, POST } = handlers;
