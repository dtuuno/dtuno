import Link from "next/link";
import Providers from "./frontend/providers";

export default function Home() {
  return (
    <Providers>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-4 font-sans dark:bg-black">
        <h1 className="text-3xl font-bold">UNO Online</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Sign in to start a game.
        </p>
        <Link
          href="/frontend/login"
          className="rounded-lg bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Go to login
        </Link>
      </main>
    </Providers>
  );
}
