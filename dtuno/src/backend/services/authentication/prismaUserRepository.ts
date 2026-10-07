import { db } from "@/src/prisma/db";
import type { UserRepository } from "../interfaces/userRepositoryInterface";

export class PrismaUserRepository implements UserRepository {
    findByEmail(email: string) {
        return db.orm.public.User
            .where((user) => user.email.eq(email))
            .first();
    }

    create(email: string, passwordHash: string) {
        return db.orm.public.User
            .select("id", "email", "name")
            .create({ email, password: passwordHash });
    }
}
