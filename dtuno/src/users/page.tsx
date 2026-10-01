import { db } from "@/src/prisma/db";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await db.orm.public.User.select("id", "email", "name", "createdAt").all();

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">Users</h1>
      <ul>
        {users.map((u) => (
          <li key={u.id}>
            {u.name ?? "Unnamed"} — {u.email} — {u.id}
          </li>
        ))}
      </ul>
    </main>
  );
}