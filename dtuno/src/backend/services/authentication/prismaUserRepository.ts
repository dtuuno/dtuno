import { db } from "@/src/prisma/db";
import type { UserRepository } from "../interfaces/userRepositoryInterface";

export class PrismaUserRepository implements UserRepository {
    findByUsername(username: string) {
        return db.orm.public.User
            .where((user) => user.username.eq(username))
            .first();
    }

    create(username: string, passwordHash: string) {
        return db.orm.public.User
            .select("id", "username", "role")
            .create({ username, password: passwordHash });
    }
}
