import type { DependencyContainerInterface } from "@/src/backend/dependencyContainer/dependencyContainerInterface";
import { MockAuthenticationService } from "./mockAuthenticationService";
import { MockLobbyService } from "./mockLobbyService";

export const mockAuthenticationService = new MockAuthenticationService();
export const mockLobbyService = new MockLobbyService();

export class MockDependencyContainer {
    static getInstance(): DependencyContainerInterface {
        return {
            authenticationService: mockAuthenticationService,
            lobbyService: mockLobbyService,
        };
    }
}
