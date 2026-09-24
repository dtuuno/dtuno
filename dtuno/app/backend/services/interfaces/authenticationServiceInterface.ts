export interface AuthenticationServiceInterface {
    registerUser(username: string, password: string): Promise<string>;
    loginUser(username: string, password: string): Promise<string>;
}