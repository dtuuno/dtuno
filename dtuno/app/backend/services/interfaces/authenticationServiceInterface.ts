import type { UserEntity } from "../../model/userEntity";

export interface AuthenticationServiceInterface {
    registerUser(username: string, password: string): Promise<UserEntity>;
    loginUser(username: string, password: string): Promise<UserEntity | null>;
    verifyCredentials(username: string, password: string): Promise<UserEntity | null>;
}