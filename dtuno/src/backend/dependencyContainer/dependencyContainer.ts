import { AuthenticationServiceInterface } from "../services/interfaces/authenticationServiceInterface";
import { AuthenticationService } from "../services/authentication/authenticationService";
import { PrismaUserRepository } from "../services/authentication/prismaUserRepository";
import { DependencyContainerInterface } from "./dependencyContainerInterface";
import { UserRepository } from "../services/interfaces/userRepositoryInterface";

export class DependencyContainer implements DependencyContainerInterface {
    private static instance: DependencyContainer | null = null;

    private readonly userRepository: UserRepository;

    public readonly authenticationService: AuthenticationServiceInterface;

    private constructor() {
        this.userRepository = new PrismaUserRepository();
        this.authenticationService = new AuthenticationService(this.userRepository);
    }

    static getInstance(): DependencyContainerInterface {
        if (!this.instance) {
            this.instance = new DependencyContainer();
        }
        return this.instance;
    }
}
