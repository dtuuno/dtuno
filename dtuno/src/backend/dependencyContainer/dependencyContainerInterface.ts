import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";
import type { LobbyServiceInterface } from "../services/interfaces/lobbyServiceInterface";

export interface DependencyContainerInterface {
    readonly authenticationService: AuthenticationServiceInterface;
    readonly lobbyService: LobbyServiceInterface;
}