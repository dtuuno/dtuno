import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";

export interface DependencyContainerInterface {
    readonly authenticationService: AuthenticationServiceInterface;
}