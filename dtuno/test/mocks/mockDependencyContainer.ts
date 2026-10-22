import type { DependencyContainerInterface } from "@/src/backend/dependencyContainer/dependencyContainerInterface";
import { MockAuthenticationService } from "./mockAuthenticationService";
import { MockLobbyService } from "./mockLobbyService";
import { UnoGameService } from "@/src/backend/services/uno/unoGameService";

export const mockAuthenticationService = new MockAuthenticationService();
export const mockLobbyService = new MockLobbyService();
export const unoGameService = new UnoGameService();

export class MockDependencyContainer {
    static getInstance(): DependencyContainerInterface {
        return {
            authenticationService: mockAuthenticationService,
            lobbyService: mockLobbyService,
            unoGameService,
        };
    }
}
