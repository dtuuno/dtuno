import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";
import { AuthenticationService } from "../services/authentication/authenticationService";
import { PrismaUserRepository } from "../services/authentication/prismaUserRepository";
import { DependencyContainerInterface } from "./dependencyContainerInterface";
import { UserRepository } from "../services/interfaces/userRepositoryInterface";
import type { LobbyServiceInterface } from "../services/interfaces/lobbyServiceInterface";
import { LobbyService } from "../services/lobbies/lobbyService";
import { PrismaLobbyRepository } from "../services/lobbies/prismaLobbyRepository";
import { UnoGameService } from "../services/uno/unoGameService";

export class DependencyContainer implements DependencyContainerInterface {
    private static instance: DependencyContainer | null = null;

    private readonly userRepository: UserRepository;
    private readonly lobbyRepository: PrismaLobbyRepository;

    public readonly authenticationService: AuthenticationServiceInterface;
    public readonly lobbyService: LobbyServiceInterface;
    public readonly unoGameService: UnoGameService;

    private constructor() {
        this.userRepository = new PrismaUserRepository();
        this.lobbyRepository = new PrismaLobbyRepository();
        this.authenticationService = new AuthenticationService(this.userRepository);
        this.lobbyService = new LobbyService(this.lobbyRepository);
        this.unoGameService = new UnoGameService();
    }

    static getInstance(): DependencyContainerInterface {
        if (!this.instance) {
            this.instance = new DependencyContainer();
        }
        return this.instance;
    }
}
