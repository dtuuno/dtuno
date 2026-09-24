import {
  SERVER_EVENTS,
  CLIENT_EVENTS,
  CardColor,
  type Card,
  type ChatMessage,
  type GameStateSnapshot,
  type LobbyInfo,
} from '@uno/shared';
import { io, type Socket } from 'socket.io-client';
import { get } from 'svelte/store';
import { auth } from '$lib/stores/auth.svelte';
import { tryRefresh } from '$lib/api';

/** Decode a JWT payload without verifying (client-side expiry check only). */
function tokenExp(token: string): number | null {
  try {
    const payload = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
    ) as { exp?: number };
    return payload.exp ?? null;
  } catch {
    return null;
  }
}

const REFRESH_LEEWAY_SEC = 30;

export interface LobbyJoinedPayload {
  lobby: LobbyInfo;
  playerIndex: number;
  isHost: boolean;
  chat: ChatMessage[];
}

export interface LobbyPlayerChangedPayload {
  lobbyId: string;
  lobby: LobbyInfo;
}

/**
 * Central client-side application state (Svelte 5 runes).
 * Holds the Socket.IO connection plus all live game / lobby data.
 */
class GameStore {
  // Connection
  socket: Socket | null = $state<Socket | null>(null);
  connected = $state(false);
  error = $state<string | null>(null);
  /** Set when the user logs out so a server-disconnect does not auto-reconnect. */
  private manualDisconnect = false;

  // Lobby list
  lobbies = $state<LobbyInfo[]>([]);

  // Current lobby / game
  currentLobby = $state<LobbyInfo | null>(null);
  myPlayerIndex = $state(-1);
  isHost = $state(false);
  chat = $state<ChatMessage[]>([]);

  // Game state (per-player snapshot from server)
  gameState = $state<GameStateSnapshot | null>(null);
  winner = $state<{ id: number; username: string; cardCount: number } | null>(null);
  gameStarted = $state(false);

  // Pending wild colour selection
  pendingWildCard = $state<Card | null>(null);

  connect(): void {
    // Idempotent: reuse the existing socket even if it is still handshaking.
    // Without this, concurrent callers (layout + page onMount) each create a
    // new socket, orphaning the previous one's listeners and desyncing state.
    if (this.socket) return;
    void this.connectAsync();
  }

  private async connectAsync(): Promise<void> {
    if (this.socket) return;

    // The REST layer refreshes tokens silently, but the socket uses the raw
    // stored access token. If it has expired the server's WsAuthGuard will
    // disconnect us on the first event, so refresh proactively here.
    this.manualDisconnect = false;
    let session = get(auth);
    if (session) {
      const exp = tokenExp(session.accessToken);
      if (exp !== null && exp < Math.floor(Date.now() / 1000) + REFRESH_LEEWAY_SEC) {
        session = (await tryRefresh()) ?? session;
      }
    }

    this.socket = io({
      path: '/socket.io',
      auth: { token: session?.accessToken ?? '' },
      transports: ['websocket', 'polling'],
    });

    this.registerListeners(this.socket);
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.socket?.disconnect();
    this.socket = null;
    this.connected = false;
  }

  private registerListeners(socket: Socket): void {
    socket.on('connect', () => {
      this.connected = true;
      this.error = null;
    });

    socket.on('disconnect', (reason: string) => {
      this.connected = false;
      // The server force-disconnects us when the access token expires mid
      // session (WsAuthGuard). socket.io will not auto-reconnect after an
      // "io server disconnect", so refresh the token and reconnect manually.
      if (reason === 'io server disconnect' && get(auth) && !this.manualDisconnect) {
        this.socket = null;
        void this.connectAsync();
      }
    });

    socket.on('connect_error', (err) => {
      this.error = err.message;
    });

    socket.on(SERVER_EVENTS.LOBBY_LIST, (lobbies: LobbyInfo[]) => {
      this.lobbies = lobbies;
    });

    socket.on(SERVER_EVENTS.LOBBY_JOINED, (payload: LobbyJoinedPayload) => {
      this.currentLobby = payload.lobby;
      this.myPlayerIndex = payload.playerIndex;
      this.isHost = payload.isHost;
      this.chat = payload.chat ?? [];
      this.gameStarted = payload.lobby.inGame;
    });

    // When someone joins or leaves our lobby, the server sends the updated
    // LobbyInfo — refresh currentLobby so the member list and player count
    // stay live for everyone already in the room.
    socket.on(SERVER_EVENTS.LOBBY_PLAYER_JOINED, (payload: LobbyPlayerChangedPayload) => {
      if (payload.lobby && this.currentLobby && payload.lobby.id === this.currentLobby.id) {
        this.currentLobby = payload.lobby;
      }
    });

    socket.on(SERVER_EVENTS.LOBBY_PLAYER_LEFT, (payload: LobbyPlayerChangedPayload) => {
      if (payload.lobby && this.currentLobby && payload.lobby.id === this.currentLobby.id) {
        this.currentLobby = payload.lobby;
      }
    });

    socket.on(SERVER_EVENTS.LOBBY_GAME_STARTED, () => {
      this.gameStarted = true;
      this.winner = null;
    });

    socket.on(SERVER_EVENTS.CHAT_MESSAGE, (message: ChatMessage) => {
      this.chat = [...this.chat, message];
    });

    socket.on(SERVER_EVENTS.GAME_STATE, (snapshot: GameStateSnapshot) => {
      this.gameState = snapshot;
      this.winner = snapshot.winner;
    });

    socket.on(SERVER_EVENTS.GAME_WINNER, (winner: { id: number; username: string; cardCount: number }) => {
      this.winner = winner;
    });

    socket.on(SERVER_EVENTS.GAME_ERROR, (payload: { message: string }) => {
      this.error = payload.message;
      setTimeout(() => (this.error = null), 4000);
    });
  }

  // ---- Actions ----

  createLobby(name: string): void {
    this.socket?.emit(CLIENT_EVENTS.LOBBY_CREATE, { name });
  }

  joinLobby(lobbyId: string): void {
    this.socket?.emit(CLIENT_EVENTS.LOBBY_JOIN, { lobbyId });
  }

  leaveLobby(): void {
    this.socket?.emit(CLIENT_EVENTS.LOBBY_LEAVE);
    this.currentLobby = null;
    this.gameState = null;
    this.gameStarted = false;
    this.myPlayerIndex = -1;
    this.isHost = false;
  }

  startGame(): void {
    this.socket?.emit(CLIENT_EVENTS.LOBBY_START);
  }

  sendChat(message: string): void {
    this.socket?.emit(CLIENT_EVENTS.CHAT_SEND, { message });
  }

  playCard(card: Card): void {
    if (card.color === CardColor.BLACK) {
      this.pendingWildCard = card;
      return;
    }
    this.socket?.emit(CLIENT_EVENTS.GAME_PLAY_CARD, { card });
  }

  chooseWildColor(color: CardColor): void {
    if (!this.pendingWildCard) return;
    const card: Card = { color, value: this.pendingWildCard.value };
    this.pendingWildCard = null;
    this.socket?.emit(CLIENT_EVENTS.GAME_PLAY_CARD, { card });
  }

  cancelWild(): void {
    this.pendingWildCard = null;
  }

  drawCard(): void {
    this.socket?.emit(CLIENT_EVENTS.GAME_DRAW_CARD);
  }

  shoutUno(): void {
    this.socket?.emit(CLIENT_EVENTS.GAME_SHOUT_UNO);
  }

  /** Call out an opponent who has one card but has not announced UNO. */
  catchUno(targetIndex: number): void {
    this.socket?.emit(CLIENT_EVENTS.GAME_CATCH_UNO, { targetIndex });
  }

  /** Accept (true) or decline (false) a Wild Draw 4 challenge. */
  resolveChallenge(challenge: boolean): void {
    this.socket?.emit(CLIENT_EVENTS.GAME_RESOLVE_CHALLENGE, { challenge });
  }

  /** Keep a drawn playable card and end the turn without playing it. */
  pass(): void {
    this.socket?.emit(CLIENT_EVENTS.GAME_PASS);
  }
}

export const gameStore = new GameStore();
