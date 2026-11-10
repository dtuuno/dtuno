"use client";

import {
    createContext,
    useContext,
    useMemo,
    useReducer,
    type Dispatch,
    type ReactNode,
} from "react";
import type { LobbyEntity } from "@/src/backend/model/lobbyEntity";

export type CardView = {
    asset: string;
    label: string;
    color: string;
    playable: boolean;
};

export type GameView = {
    lobbyId: string;
    players: { id: string; name: string; cardCount: number; isCurrent: boolean; isYou: boolean }[];
    hand: CardView[];
    currentPlayerId: string;
    topCard: CardView;
    deckCount: number;
    discardCount: number;
    cardsToBeDrawn: number;
    isYourTurn: boolean;
    canDraw: boolean;
    canEndTurn: boolean;
    canCallUno: boolean;
    hasCalledUno: boolean;
    unoCallerId: string | null;
    winnerId: string | null;
    canPlayAnyCard: boolean;
    canChangeColor: boolean;
};

export type AppState = {
    lobby: LobbyEntity | null;
    lobbies: LobbyEntity[];
    game: GameView | null;
};

export type AppStateAction =
    | { type: "lobby/set"; lobby: LobbyEntity | null }
    | { type: "lobbies/set"; lobbies: LobbyEntity[] }
    | { type: "game/set"; game: GameView | null }
    | { type: "app/reset" };

const initialState: AppState = {
    lobby: null,
    lobbies: [],
    game: null,
};

function appStateReducer(state: AppState, action: AppStateAction): AppState {
    switch (action.type) {
        case "lobby/set":
            return { ...state, lobby: action.lobby };
        case "lobbies/set":
            return { ...state, lobbies: action.lobbies };
        case "game/set":
            return { ...state, game: action.game };
        case "app/reset":
            return initialState;
        default:
            return state;
    }
}

const AppStateContext = createContext<{
    state: AppState;
    dispatch: Dispatch<AppStateAction>;
} | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(appStateReducer, initialState);
    const value = useMemo(() => ({ state, dispatch }), [state]);

    return (
        <AppStateContext.Provider value={value}>
            {children}
        </AppStateContext.Provider>
    );
}

export function useAppState() {
    const context = useContext(AppStateContext);
    if (!context) {
        throw new Error("useAppState must be used inside AppStateProvider.");
    }
    return context;
}
