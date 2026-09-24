export enum CardColor {
  RED = 'RED',
  GREEN = 'GREEN',
  BLUE = 'BLUE',
  YELLOW = 'YELLOW',
  BLACK = 'BLACK',
}

export enum CardValue {
  ZERO = 'ZERO',
  ONE = 'ONE',
  TWO = 'TWO',
  THREE = 'THREE',
  FOUR = 'FOUR',
  FIVE = 'FIVE',
  SIX = 'SIX',
  SEVEN = 'SEVEN',
  EIGHT = 'EIGHT',
  NINE = 'NINE',
  SKIP = 'SKIP',
  REVERSE = 'REVERSE',
  DRAW_TWO = 'DRAW_TWO',
  CHOOSE_COLOR = 'CHOOSE_COLOR',
  DRAW_FOUR = 'DRAW_FOUR',
}

export interface Card {
  color: CardColor;
  value: CardValue;
}

export interface PlayerInfo {
  id: number;
  username: string;
  cardCount: number;
}

export interface LobbyInfo {
  id: string;
  name: string;
  hostId: number;
  playerCount: number;
  maxPlayers: number;
  inGame: boolean;
  /** Usernames of lobby members, in join order. */
  players: string[];
}

export interface ChatMessage {
  sender: string;
  message: string;
  timestamp: number;
}

export interface GameStateSnapshot {
  lobbyId: string;
  players: PlayerInfo[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  faceUpCard: Card;
  myHand: Card[];
  myPlayerId: number;
  cardsToBeDrawn: number;
  winner: PlayerInfo | null;
  started: boolean;
  /** Index of the player who must decide whether to challenge a Wild Draw 4, or -1. */
  pendingChallengeFor: number;
  /** True when it is my turn and I may challenge the Wild Draw 4 just played on me. */
  canChallenge: boolean;
  /** Players (by index) who currently have exactly one card and have NOT shouted UNO. */
  unoFlags: number[];
  /** True when it is my turn, I drew a playable card, and I may pass instead. */
  canPass: boolean;
}

// ---- Socket event names ----

// Client -> Server
export const CLIENT_EVENTS = {
  LOBBY_CREATE: 'lobby:create',
  LOBBY_JOIN: 'lobby:join',
  LOBBY_LEAVE: 'lobby:leave',
  LOBBY_START: 'lobby:start',
  CHAT_SEND: 'chat:send',
  GAME_PLAY_CARD: 'game:playCard',
  GAME_DRAW_CARD: 'game:drawCard',
  GAME_SHOUT_UNO: 'game:shoutUno',
  // Call out an opponent who has one card left but did not shout UNO.
  GAME_CATCH_UNO: 'game:catchUno',
  // Accept or decline a Wild Draw 4 challenge.
  GAME_RESOLVE_CHALLENGE: 'game:resolveChallenge',
  // Keep a drawn playable card and end the turn without playing it.
  GAME_PASS: 'game:pass',
} as const;

// Server -> Client
export const SERVER_EVENTS = {
  LOBBY_LIST: 'lobby:list',
  LOBBY_UPDATED: 'lobby:updated',
  LOBBY_JOINED: 'lobby:joined',
  LOBBY_PLAYER_JOINED: 'lobby:playerJoined',
  LOBBY_PLAYER_LEFT: 'lobby:playerLeft',
  LOBBY_GAME_STARTED: 'lobby:gameStarted',
  CHAT_MESSAGE: 'chat:message',
  GAME_STATE: 'game:state',
  GAME_CARD_PLAYED: 'game:cardPlayed',
  GAME_CARD_DRAWN: 'game:cardDrawn',
  GAME_UNO_SHOUTED: 'game:unoShouted',
  // A player was caught with one card and no UNO -> they drew penalty cards.
  GAME_UNO_CAUGHT: 'game:unoCaught',
  GAME_TURN_CHANGED: 'game:turnChanged',
  GAME_WINNER: 'game:winner',
  GAME_ERROR: 'game:error',
} as const;

export const MAX_PLAYERS = 4;
export const MIN_PLAYERS_TO_START = 2;
export const INITIAL_HAND_SIZE = 7;
