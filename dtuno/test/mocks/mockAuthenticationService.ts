import { vi } from "vitest";
import type { AuthenticationServiceInterface } from "@/src/backend/services/interfaces/authenticationServiceInterface";

export class MockAuthenticationService implements AuthenticationServiceInterface {
    readonly registerUser = vi.fn<AuthenticationServiceInterface["registerUser"]>();
    readonly loginUser = vi.fn<AuthenticationServiceInterface["loginUser"]>();
    readonly verifyCredentials = vi.fn<AuthenticationServiceInterface["verifyCredentials"]>();

    reset() {
        this.registerUser.mockReset();
        this.loginUser.mockReset();
        this.verifyCredentials.mockReset();
    }
}
