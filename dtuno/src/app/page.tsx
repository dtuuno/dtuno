import { auth } from "@/src/backend/services/authentication/auth";
import LoginForm from "./loginForm";
import LobbyDashboard from "./lobbies/lobbyDashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();

  return session?.user ? (
    <LobbyDashboard
      username={session.user.username ?? "Player"}
      userId={session.user.id}
    />
  ) : (
    <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-[#080b17] px-4 py-16 font-sans text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-52 size-[32rem] rounded-full bg-red-700/15 blur-[110px]" />
        <div className="absolute -right-32 top-1/3 size-[28rem] rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute bottom-[-20rem] left-1/3 size-[34rem] rounded-full bg-rose-800/10 blur-[120px]" />
      </div>
      <LoginForm />
    </main>
  );
}
