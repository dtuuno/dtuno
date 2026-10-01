import { auth } from "@/app/backend/services/authentication/auth";
import LoginForm from "./loginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
    const session = await auth();

    return (
        <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
            <LoginForm session={session} />
        </main>
    );
}
