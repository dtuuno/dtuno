export type LobbyErrorCode =
    | "LOBBY_NOT_FOUND"
    | "LOBBY_FULL"
    | "USER_ALREADY_IN_LOBBY"
    | "NOT_A_LOBBY_MEMBER"
    | "NOT_LOBBY_OWNER"
    | "INVALID_USER_ID"
    | "GAME_NOT_STARTED"
    | "NOT_A_GAME_PLAYER"
    | "INVALID_PLAYER_COUNT"
    | "GAME_STATE_INVALID"
    | "GAME_FINISHED"
    | "NOT_YOUR_TURN"
    | "INVALID_CARD"
    | "ILLEGAL_MOVE"
    | "DRAW_NOT_ALLOWED"
    | "END_TURN_NOT_ALLOWED"
    | "UNO_NOT_AVAILABLE"
    | "GAME_ALREADY_STARTED"
    | "INVALID_LOBBY_NAME";

const statusByCode: Record<LobbyErrorCode, number> = {
    LOBBY_NOT_FOUND: 404,
    LOBBY_FULL: 409,
    USER_ALREADY_IN_LOBBY: 409,
    NOT_A_LOBBY_MEMBER: 404,
    NOT_LOBBY_OWNER: 403,
    INVALID_USER_ID: 400,
    GAME_NOT_STARTED: 404,
    NOT_A_GAME_PLAYER: 403,
    INVALID_PLAYER_COUNT: 400,
    GAME_STATE_INVALID: 500,
    GAME_FINISHED: 409,
    NOT_YOUR_TURN: 409,
    INVALID_CARD: 400,
    ILLEGAL_MOVE: 409,
    DRAW_NOT_ALLOWED: 409,
    END_TURN_NOT_ALLOWED: 409,
    UNO_NOT_AVAILABLE: 409,
    GAME_ALREADY_STARTED: 409,
    INVALID_LOBBY_NAME: 400,
};

export class LobbyError extends Error {
    readonly status: number;

    constructor(readonly code: LobbyErrorCode, message: string) {
        super(message);
        this.name = "LobbyError";
        this.status = statusByCode[code];
    }
}
