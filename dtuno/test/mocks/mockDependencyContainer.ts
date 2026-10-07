import type { DependencyContainerInterface } from "@/src/backend/dependencyContainer/dependencyContainerInterface";
import { MockAuthenticationService } from "./mockAuthenticationService";

export const mockAuthenticationService = new MockAuthenticationService();

export class MockDependencyContainer {
    static getInstance(): DependencyContainerInterface {
        return { authenticationService: mockAuthenticationService };
    }
}
