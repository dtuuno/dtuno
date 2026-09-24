import { Injectable, Logger } from '@nestjs/common';
import {
  Card,
  ChatMessage,
  INITIAL_HAND_SIZE,
  LobbyInfo,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  PlayerInfo,
} from '@uno/shared';
import { UnoGameEngine } from './game-engine';
import { randomUUID } from 'crypto';

export interface LobbyMember {
  userId: number;
  username: string;
  socketId: string;
}

export interface Lobby {
  id: string;
  name: string;
  hostId: number;
  members: LobbyMember[];
  engine: UnoGameEngine | null;
  chat: ChatMessage[];
  createdAt: number;
}

@Injectable()
export class LobbyService {
  private readonly logger = new Logger(LobbyService.name);
  private readonly lobbies = new Map<string, Lobby>();
  private readonly socketToLobby = new Map<string, string>();

  createLobby(name: string, owner: LobbyMember): Lobby {
    const lobby: Lobby = {
      id: randomUUID(),
      name,
      hostId: owner.userId,
      members: [owner],
      engine: null,
      chat: [],
      createdAt: Date.now(),
    };
    this.lobbies.set(lobby.id, lobby);
    this.socketToLobby.set(owner.socketId, lobby.id);
    return lobby;
  }

  joinLobby(lobbyId: string, member: LobbyMember): Lobby | null {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return null;
    if (lobby.engine) return null; // game already in progress
    if (lobby.members.length >= MAX_PLAYERS) return null;
    if (lobby.members.some((m) => m.userId === member.userId)) return null;
    lobby.members.push(member);
    this.socketToLobby.set(member.socketId, lobby.id);
    return lobby;
  }

  leaveBySocketId(socketId: string): Lobby | null {
    const lobbyId = this.socketToLobby.get(socketId);
    if (!lobbyId) return null;
    const lobby = this.lobbies.get(lobbyId);
    this.socketToLobby.delete(socketId);
    if (!lobby) return null;
    const wasHost = lobby.members.find((m) => m.socketId === socketId)?.userId === lobby.hostId;
    lobby.members = lobby.members.filter((m) => m.socketId !== socketId);
    if (lobby.members.length === 0) {
      this.lobbies.delete(lobbyId);
      return null;
    }
    // If the host left, transfer host rights to the next remaining member.
    if (wasHost) {
      lobby.hostId = lobby.members[0].userId;
    }
    return lobby;
  }

  findBySocketId(socketId: string): Lobby | null {
    const lobbyId = this.socketToLobby.get(socketId);
    return lobbyId ? (this.lobbies.get(lobbyId) ?? null) : null;
  }

  findById(lobbyId: string): Lobby | null {
    return this.lobbies.get(lobbyId) ?? null;
  }

  listLobbies(): LobbyInfo[] {
    return [...this.lobbies.values()].map((l) => this.toInfo(l));
  }

  toInfo(lobby: Lobby): LobbyInfo {
    return {
      id: lobby.id,
      name: lobby.name,
      hostId: lobby.hostId,
      playerCount: lobby.members.length,
      maxPlayers: MAX_PLAYERS,
      inGame: lobby.engine !== null,
      players: lobby.members.map((m) => m.username),
    };
  }

  canStart(lobby: Lobby, userId: number): boolean {
    return (
      lobby.hostId === userId &&
      lobby.engine === null &&
      lobby.members.length >= MIN_PLAYERS_TO_START &&
      lobby.members.length <= MAX_PLAYERS
    );
  }

  startGame(lobby: Lobby): UnoGameEngine {
    const engine = new UnoGameEngine(
      lobby.members.map((m, i) => ({ userId: i, username: m.username })),
    );
    lobby.engine = engine;
    return engine;
  }

  addChatMessage(lobby: Lobby, sender: string, message: string): ChatMessage {
    const chatMessage: ChatMessage = {
      sender,
      message,
      timestamp: Date.now(),
    };
    lobby.chat.push(chatMessage);
    // Keep chat history bounded.
    if (lobby.chat.length > 200) {
      lobby.chat = lobby.chat.slice(-200);
    }
    return chatMessage;
  }

  resetIfFinished(lobby: Lobby): void {
    if (lobby.engine && lobby.engine.gameWinner) {
      lobby.engine = null;
    }
  }
}
