import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";
import { AuthenticationService } from "../services/authentication/authenticationService";
import { DependencyContainerInterface } from "./dependencyContainerInterface";

export class DependencyContainer implements DependencyContainerInterface {
    private static instance: DependencyContainer | null = null;

    public readonly authenticationService: AuthenticationServiceInterface;

    private constructor() {
        this.authenticationService = new AuthenticationService();
    }

    static getInstance(): DependencyContainerInterface {
        if (!this.instance) {
            this.instance = new DependencyContainer();
        }
        return this.instance;
    }
}