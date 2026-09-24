import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { Server } from 'socket.io';
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  Card,
  GameStateSnapshot,
  MAX_PLAYERS,
} from '@uno/shared';
import { LobbyService, Lobby, LobbyMember } from './lobby.service';
import { AuthenticatedSocket, SocketUser, WsAuthGuard } from '../auth/ws-auth.guard';

@WebSocketGateway({
  cors: {
    origin: process.env['FRONTEND_ORIGIN'] ?? 'http://localhost:5173',
    credentials: true,
  },
})
export class GameGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly lobbyService: LobbyService) {}

  afterInit(_server: Server): void {
    // Handshake auth is enforced by WsAuthGuard for every connection.
  }

  handleConnection(_client: AuthenticatedSocket): void {
    // Handshake tokens are validated per-handler by WsAuthGuard; the payload is
    // attached to socket.data.user there before any event is processed.
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    const lobby = this.lobbyService.leaveBySocketId(client.id);
    if (lobby) {
      this.server.to(lobby.id).emit(SERVER_EVENTS.LOBBY_PLAYER_LEFT, {
        lobbyId: lobby.id,
        players: lobby.members.map((m) => m.username),
        lobby: this.lobbyService.toInfo(lobby),
      });
      this.broadcastLobbyList();
    }
  }

  // ---- Lobby management ----

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.LOBBY_CREATE)
  handleLobbyCreate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { name?: string },
  ): void {
    const user = this.socketUser(client);
    const name = (body?.name ?? `${user.username}'s lobby`).slice(0, 60);
    const lobby = this.lobbyService.createLobby(name, {
      userId: this.numericId(user.sub),
      username: user.username,
      socketId: client.id,
    });
    void client.join(lobby.id);
    client.emit(SERVER_EVENTS.LOBBY_JOINED, {
      lobby: this.lobbyService.toInfo(lobby),
      playerIndex: 0,
      isHost: true,
      chat: lobby.chat,
    });
    this.broadcastLobbyList();
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.LOBBY_JOIN)
  handleLobbyJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { lobbyId?: string },
  ): void {
    const user = this.socketUser(client);
    if (!body?.lobbyId) return;

    const lobby = this.lobbyService.joinLobby(body.lobbyId, {
      userId: this.numericId(user.sub),
      username: user.username,
      socketId: client.id,
    });

    if (!lobby) {
      client.emit(SERVER_EVENTS.GAME_ERROR, { message: 'Unable to join lobby' });
      return;
    }

    void client.join(lobby.id);
    const playerIndex = lobby.members.findIndex((m) => m.socketId === client.id);
    client.emit(SERVER_EVENTS.LOBBY_JOINED, {
      lobby: this.lobbyService.toInfo(lobby),
      playerIndex,
      isHost: this.numericId(user.sub) === lobby.hostId,
      chat: lobby.chat,
    });

    client.to(lobby.id).emit(SERVER_EVENTS.LOBBY_PLAYER_JOINED, {
      lobbyId: lobby.id,
      username: user.username,
      playerCount: lobby.members.length,
      lobby: this.lobbyService.toInfo(lobby),
    });
    this.broadcastLobbyList();
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.LOBBY_LEAVE)
  handleLobbyLeave(@ConnectedSocket() client: AuthenticatedSocket): void {
    const lobby = this.lobbyService.leaveBySocketId(client.id);
    void client.leave(lobby?.id ?? '');
    if (lobby) {
      client.to(lobby.id).emit(SERVER_EVENTS.LOBBY_PLAYER_LEFT, {
        lobbyId: lobby.id,
        players: lobby.members.map((m) => m.username),
        lobby: this.lobbyService.toInfo(lobby),
      });
      this.broadcastLobbyList();
    }
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.LOBBY_START)
  handleLobbyStart(@ConnectedSocket() client: AuthenticatedSocket): void {
    const lobby = this.lobbyService.findBySocketId(client.id);
    if (!lobby) return;

    const user = this.socketUser(client);
    if (!this.lobbyService.canStart(lobby, this.numericId(user.sub))) {
      client.emit(SERVER_EVENTS.GAME_ERROR, {
        message: 'Only the host can start the game, with 2-4 players.',
      });
      return;
    }

    const engine = this.lobbyService.startGame(lobby);
    this.server.to(lobby.id).emit(SERVER_EVENTS.LOBBY_GAME_STARTED, {
      lobbyId: lobby.id,
      players: engine.getPlayerInfo(),
    });

    lobby.members.forEach((member, index) => {
      this.server.to(member.socketId).emit(SERVER_EVENTS.GAME_STATE, {
        ...engine.snapshotFor(index),
        lobbyId: lobby.id,
      });
    });
    this.broadcastLobbyList();
  }

  // ---- Chat ----

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.CHAT_SEND)
  handleChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { message?: string },
  ): void {
    const lobby = this.lobbyService.findBySocketId(client.id);
    if (!lobby || !body?.message) return;

    const user = this.socketUser(client);
    const message = this.lobbyService.addChatMessage(
      lobby,
      user.username,
      String(body.message).slice(0, 500),
    );
    this.server.to(lobby.id).emit(SERVER_EVENTS.CHAT_MESSAGE, message);
  }

  // ---- Gameplay ----

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_PLAY_CARD)
  handlePlayCard(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { card?: Card },
  ): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0 || !body?.card) return;

    const result = engine.playCard(playerIndex, body.card);
    if (!result.ok) {
      client.emit(SERVER_EVENTS.GAME_ERROR, { message: result.reason ?? 'Illegal move' });
      return;
    }

    this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_CARD_PLAYED, {
      playerIndex,
      card: body.card,
    });

    this.emitState(lobby, engine);

    if (engine.gameWinner) {
      this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_WINNER, engine.gameWinner);
      this.lobbyService.resetIfFinished(lobby);
      this.broadcastLobbyList();
    }
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_DRAW_CARD)
  handleDrawCard(@ConnectedSocket() client: AuthenticatedSocket): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0) return;
    if (engine.gameWinner) return;
    if (playerIndex !== engine.currentPlayer) {
      client.emit(SERVER_EVENTS.GAME_ERROR, { message: 'Not your turn' });
      return;
    }

    const { drawn, playerIndex: drewPlayer } = engine.drawCardForCurrentPlayer();
    this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_CARD_DRAWN, {
      playerIndex: drewPlayer,
      count: drawn.length,
    });
    this.emitState(lobby, engine);
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_SHOUT_UNO)
  handleShoutUno(@ConnectedSocket() client: AuthenticatedSocket): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0) return;

    if (engine.shoutUno(playerIndex)) {
      this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_UNO_SHOUTED, {
        playerIndex,
        username: lobby.members[playerIndex]?.username ?? '',
      });
    }
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_CATCH_UNO)
  handleCatchUno(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { targetIndex?: number },
  ): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0) return;
    if (body?.targetIndex === undefined) return;

    const target = engine.getPlayerInfo()[body.targetIndex];
    const result = engine.catchUno(playerIndex, body.targetIndex);
    if (!result.ok) {
      client.emit(SERVER_EVENTS.GAME_ERROR, {
        message: 'That player has already announced UNO.',
      });
      return;
    }
    this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_UNO_CAUGHT, {
      callerIndex: playerIndex,
      targetIndex: body.targetIndex,
      targetUsername: target?.username ?? '',
      count: result.drew,
    });
    this.emitState(lobby, engine);
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_RESOLVE_CHALLENGE)
  handleResolveChallenge(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { challenge?: boolean },
  ): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0) return;

    const result = engine.resolveChallenge(playerIndex, body?.challenge === true);
    if (!result.ok) {
      client.emit(SERVER_EVENTS.GAME_ERROR, {
        message: 'No challenge to resolve.',
      });
      return;
    }
    this.emitState(lobby, engine);
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage(CLIENT_EVENTS.GAME_PASS)
  handlePass(@ConnectedSocket() client: AuthenticatedSocket): void {
    const { lobby, engine, playerIndex } = this.contextFor(client);
    if (!lobby || !engine || playerIndex < 0) return;

    const result = engine.passAfterDraw(playerIndex);
    if (!result.ok) {
      client.emit(SERVER_EVENTS.GAME_ERROR, { message: 'You cannot pass right now.' });
      return;
    }
    this.emitState(lobby, engine);
  }

  // ---- Helpers ----

  private emitState(lobby: Lobby, engine: Lobby['engine']): void {
    if (!engine) return;
    lobby.members.forEach((member, index) => {
      const snapshot: GameStateSnapshot = {
        ...engine.snapshotFor(index),
        lobbyId: lobby.id,
      };
      this.server.to(member.socketId).emit(SERVER_EVENTS.GAME_STATE, snapshot);
    });
    this.server.to(lobby.id).emit(SERVER_EVENTS.GAME_TURN_CHANGED, {
      currentPlayerIndex: engine.currentPlayer,
      direction: engine.currentDirection,
    });
  }

  private broadcastLobbyList(): void {
    this.server.emit(SERVER_EVENTS.LOBBY_LIST, this.lobbyService.listLobbies());
  }

  private contextFor(client: AuthenticatedSocket): {
    lobby: Lobby | null;
    engine: Lobby['engine'];
    playerIndex: number;
  } {
    const lobby = this.lobbyService.findBySocketId(client.id);
    if (!lobby || !lobby.engine) {
      return { lobby: null, engine: null, playerIndex: -1 };
    }
    const playerIndex = lobby.members.findIndex((m) => m.socketId === client.id);
    return { lobby, engine: lobby.engine, playerIndex };
  }

  private socketUser(client: AuthenticatedSocket): SocketUser {
    return client.data['user'] as SocketUser;
  }

  /**
   * Map the string user id from the JWT to a stable numeric id per lobby.
   * We use a per-process counter stored on the socket handshake to keep ids small.
   */
  private numericId(sub: string): number {
    // Hash the user id to a stable positive integer.
    let hash = 0;
    for (let i = 0; i < sub.length; i++) {
      hash = (hash * 31 + sub.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) || 1;
  }
}
