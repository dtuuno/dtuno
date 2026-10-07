export interface UserRecord {
    id: number;
    email: string;
    name: string | null;
    password: string;
}

export interface UserRepository {
    findByEmail(email: string): Promise<UserRecord | null>;
    create(email: string, passwordHash: string): Promise<Pick<UserRecord, "id" | "email" | "name">>;
}
