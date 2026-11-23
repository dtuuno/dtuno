import { redirect } from "next/navigation";
import { auth } from "@/src/backend/services/authentication/auth";
import { db } from "@/src/prisma/db";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await auth();

  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/");
  }

  const users = await db.orm.public.User.select("id", "username", "role", "createdAt").all();

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">Users</h1>
      <ul>
        {users.map((u) => (
          <li key={u.id}>
            {u.username} ({u.role}) — {u.id}
          </li>
        ))}
      </ul>
    </main>
  );
}
