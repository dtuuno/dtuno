import { redirect } from "next/navigation";
import { auth } from "@/src/backend/services/authentication/auth";
import LobbyDashboard from "./lobbyDashboard";

export default async function BrowseLobbiesPage() {
    const session = await auth();
    if (!session?.user) {
        redirect("/");
    }

    return (
        <LobbyDashboard
            username={session.user.username ?? "Player"}
            userId={session.user.id}
        />
    );
}
