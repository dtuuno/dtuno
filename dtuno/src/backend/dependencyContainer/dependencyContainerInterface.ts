import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";
import type { LobbyServiceInterface } from "../services/interfaces/lobbyServiceInterface";
import type { UnoGameService } from "../services/uno/unoGameService";

export interface DependencyContainerInterface {
    readonly authenticationService: AuthenticationServiceInterface;
    readonly lobbyService: LobbyServiceInterface;
    readonly unoGameService: UnoGameService;
}
