import { auth } from "@/src/backend/services/authentication/auth";
import LoginForm from "./loginForm";
import LobbyDashboard from "./lobbies/lobbyDashboard";
import Providers from "./providers";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();

  return (
    <Providers>
      {session?.user ? (
        <LobbyDashboard
          username={session.user.username ?? "Player"}
          userId={session.user.id}
        />
      ) : (
        <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 font-sans dark:bg-black">
          <LoginForm session={session} />
        </main>
      )}
    </Providers>
  );
}
