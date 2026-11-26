export interface UserRecord {
    id: number;
    username: string;
    password: string;
    role: string;
}

export interface UserRepository {
    findByUsername(username: string): Promise<UserRecord | null>;
    create(username: string, passwordHash: string): Promise<Pick<UserRecord, "id" | "username" | "role">>;
}
