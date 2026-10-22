export type LobbyErrorCode =
    | "LOBBY_NOT_FOUND"
    | "LOBBY_FULL"
    | "USER_ALREADY_IN_LOBBY"
    | "NOT_A_LOBBY_MEMBER"
    | "NOT_LOBBY_OWNER"
    | "INVALID_USER_ID"
    | "INVALID_LOBBY_NAME";

const statusByCode: Record<LobbyErrorCode, number> = {
    LOBBY_NOT_FOUND: 404,
    LOBBY_FULL: 409,
    USER_ALREADY_IN_LOBBY: 409,
    NOT_A_LOBBY_MEMBER: 404,
    NOT_LOBBY_OWNER: 403,
    INVALID_USER_ID: 400,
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
