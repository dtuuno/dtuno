import GameClient from "./gameClient";

export default async function LobbyGamePage({
	params,
}: {
	params: Promise<{ lobbyId: string }>;
}) {
	const { lobbyId } = await params;
	return <GameClient lobbyId={lobbyId} />;
}
