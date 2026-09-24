import {
  Card,
  CardColor,
  CardValue,
  GameStateSnapshot,
  INITIAL_HAND_SIZE,
  PlayerInfo,
} from '@uno/shared';
import {
  applyCardEffect,
  canPlayCardFull,
  computeNextPlayer,
  hasLegalCard,
} from './uno-rules';
import { createDeck, isWildCard, resetWildColor, shuffle } from './deck';

interface Hand {
  userId: number;
  username: string;
  cards: Card[];
  /** True once this player has announced UNO while holding one card. */
  unoAnnounced: boolean;
}

export class UnoGameEngine {
  private hands: Hand[] = [];
  private drawPile: Card[] = [];
  private discardPile: Card[] = [];
  private currentPlayerIndex = 0;
  private direction: 1 | -1 = 1;
  private cardsToBeDrawn = 0;
  private winner: PlayerInfo | null = null;
  /** Player who must decide whether to challenge the last Wild Draw 4, or -1. */
  private challengerIndex = -1;
  /** Cards the challenger will draw if they decline the challenge. */
  private pendingChallengeDraw = 0;
  /** Whether the WDF under challenge was played legally (revealed on challenge). */
  private lastWdfLegal = true;
  /** Player who played the WDF under challenge (draws 4 if caught). */
  private lastWdfPlayer = -1;
  /** True once the current player has drawn a card and may keep it (pass). */
  private drewAndHolding = false;
  /** The card the current player just drew (only playable card while holding). */
  private drawnCard: Card | null = null;
  readonly startedAt: number = Date.now();

  constructor(playerIds: { userId: number; username: string }[]) {
    this.hands = playerIds.map((p) => ({ ...p, cards: [], unoAnnounced: false }));
    this.init();
  }

  // ---- Initialisation ----

  private init(): void {
    this.drawPile = shuffle(createDeck());

    for (const hand of this.hands) {
      for (let i = 0; i < INITIAL_HAND_SIZE; i++) {
        hand.cards.push(this.drawOne());
      }
    }

    // First face-up card must not be a wild; its action effect is applied.
    let first = this.drawOne();
    while (first.color === CardColor.BLACK) {
      this.drawPile.unshift(first);
      first = this.drawOne();
    }
    this.discardPile.push(first);
    this.applyFirstCardEffect(first);
  }

  /** Resolve the opening flipped card's effect on the very first player. */
  private applyFirstCardEffect(card: Card): void {
    const n = this.hands.length;
    if (card.value === CardValue.REVERSE) {
      // With 2 players a Reverse acts as a Skip; otherwise it flips direction.
      if (n === 2) {
        this.currentPlayerIndex = 1;
      } else {
        this.direction = -1;
        this.currentPlayerIndex = (((0 - 1) % n) + n) % n;
      }
      return;
    }
    if (card.value === CardValue.SKIP) {
      this.currentPlayerIndex = n > 1 ? 1 : 0;
      return;
    }
    if (card.value === CardValue.DRAW_TWO) {
      this.cardsToBeDrawn = 2;
      return;
    }
  }

  // ---- Public read API ----

  get playerCount(): number {
    return this.hands.length;
  }

  get faceUpCard(): Card {
    return this.discardPile[this.discardPile.length - 1];
  }

  get currentPlayer(): number {
    return this.currentPlayerIndex;
  }

  get currentDirection(): 1 | -1 {
    return this.direction;
  }

  get pendingCardsToBeDrawn(): number {
    return this.cardsToBeDrawn;
  }

  get gameWinner(): PlayerInfo | null {
    return this.winner;
  }

  /** Player index that may currently challenge a Wild Draw 4, or -1. */
  get pendingChallengeFor(): number {
    return this.challengerIndex;
  }

  getPlayerInfo(): PlayerInfo[] {
    return this.hands.map((h, i) => ({
      id: i,
      username: h.username,
      cardCount: h.cards.length,
    }));
  }

  getHand(playerIndex: number): Card[] {
    return this.hands[playerIndex].cards;
  }

  snapshotFor(playerIndex: number): GameStateSnapshot {
    return {
      lobbyId: '',
      players: this.getPlayerInfo(),
      currentPlayerIndex: this.currentPlayerIndex,
      direction: this.direction,
      faceUpCard: this.faceUpCard,
      myHand: this.hands[playerIndex].cards,
      myPlayerId: playerIndex,
      cardsToBeDrawn: this.cardsToBeDrawn,
      winner: this.winner,
      started: true,
      pendingChallengeFor: this.challengerIndex,
      canChallenge: this.challengerIndex === playerIndex && this.pendingChallengeDraw > 0,
      unoFlags: this.unoFlags(),
      canPass: this.drewAndHolding && this.currentPlayerIndex === playerIndex,
    };
  }

  /** Players with exactly one card who have not announced UNO. */
  private unoFlags(): number[] {
    const flags: number[] = [];
    this.hands.forEach((h, i) => {
      if (h.cards.length === 1 && !h.unoAnnounced) flags.push(i);
    });
    return flags;
  }

  // ---- Turn flow ----

  needsToDrawCards(): boolean {
    return this.cardsToBeDrawn > 0;
  }

  currentPlayerHasLegalCard(): boolean {
    return hasLegalCard(
      this.hands[this.currentPlayerIndex].cards,
      this.faceUpCard,
      this.cardsToBeDrawn,
    );
  }

  /** True when `playerIndex` may challenge the pending Wild Draw 4. */
  canChallenge(playerIndex: number): boolean {
    return this.challengerIndex === playerIndex && this.pendingChallengeDraw > 0;
  }

  /**
   * Draw card(s) for the current player. Official rules: if a draw stack is
   * pending the player draws the full stack and their turn ends; otherwise they
   * draw one card, and if it is playable they may keep it, else the turn ends.
   */
  drawCardForCurrentPlayer(): { drawn: Card[]; playerIndex: number; turnEnded: boolean } {
    const playerIndex = this.currentPlayerIndex;

    // A pending challenge must be resolved before anything else.
    if (this.challengerIndex !== -1) {
      return { drawn: [], playerIndex, turnEnded: false };
    }

    if (this.cardsToBeDrawn > 0) {
      const drawn: Card[] = [];
      for (let i = 0; i < this.cardsToBeDrawn; i++) {
        const card = this.drawOne();
        this.hands[playerIndex].cards.push(card);
        drawn.push(card);
      }
      this.cardsToBeDrawn = 0;
      this.advanceTurn();
      return { drawn, playerIndex, turnEnded: true };
    }

    for (const card of this.hands[playerIndex].cards) {
      if (this.isPlayable(card, playerIndex)) {
        return { drawn: [], playerIndex, turnEnded: false };
      }
    }

    const card = this.drawOne();
    this.hands[playerIndex].cards.push(card);
    const playable = this.isPlayable(card, playerIndex);
    if (!playable) {
      this.advanceTurn();
    } else {
      this.drewAndHolding = true;
      this.drawnCard = card;
    }
    return { drawn: [card], playerIndex, turnEnded: !playable };
  }

  /**
   * The current player drew a playable card but chooses to keep it; end their
   * turn without playing.
   */
  passAfterDraw(playerIndex: number): { ok: boolean } {
    if (playerIndex !== this.currentPlayerIndex) return { ok: false };
    if (!this.drewAndHolding) return { ok: false };
    this.drewAndHolding = false;
    this.advanceTurn();
    return { ok: true };
  }

  /**
   * Play a card for `playerIndex`. Official rules: exactly one card per turn.
   */
  playCard(playerIndex: number, card: Card): { ok: boolean; reason?: string } {
    if (this.winner) return { ok: false, reason: 'Game is over' };
    if (this.challengerIndex !== -1) {
      return { ok: false, reason: 'Resolve the Wild Draw 4 challenge first' };
    }
    if (playerIndex !== this.currentPlayerIndex) {
      return { ok: false, reason: 'Not your turn' };
    }

    const hand = this.hands[playerIndex].cards;
    const stored = hand.find((c) => c.color === card.color && c.value === card.value || (isWildCard(card.value) && c.value === card.value));
    if (!stored) return { ok: false, reason: 'Card not in hand' };

    // After drawing a playable card you are committed to that card or passing.
    if (this.drewAndHolding && stored !== this.drawnCard) {
      return { ok: false, reason: 'Play the drawn card or pass' };
    }

    if (!this.isPlayable(stored, playerIndex)) {
      return { ok: false, reason: 'Illegal card' };
    }

    // Wild Draw 4 legality: must hold no colour-matching card.
    if (stored.value === CardValue.DRAW_FOUR) {
      const remaining = hand.filter((c) => c !== stored);
      const hasColourMatch = remaining.some((c) => c.color === this.faceUpCard.color);
      if (hasColourMatch) {
        return { ok: false, reason: 'Wild Draw 4 requires no matching colour in hand' };
      }
    }

    // Remove and play; wilds adopt the chosen colour on the discard pile.
    hand.splice(hand.indexOf(stored), 1);
    const playedCard = isWildCard(stored.value)
      ? { color: card.color, value: stored.value }
      : stored;
    this.discardPile.push(playedCard);

    // UNO announcement only survives while still holding one card.
    if (hand.length !== 1) {
      this.hands[playerIndex].unoAnnounced = false;
    }

    // Win check.
    if (hand.length === 0) {
      this.winner = {
        id: playerIndex,
        username: this.hands[playerIndex].username,
        cardCount: 0,
      };
      return { ok: true };
    }

    // Apply card effect (draw stack / direction).
    const effect = applyCardEffect(playedCard, this.cardsToBeDrawn, this.direction);
    this.cardsToBeDrawn = effect.cardsToBeDrawn;
    this.direction = effect.direction;

    // A Wild Draw 4 opens a challenge window for the next player.
    if (stored.value === CardValue.DRAW_FOUR) {
      const { nextPlayer } = this.peekNext();
      this.challengerIndex = nextPlayer;
      this.pendingChallengeDraw = 4;
      this.lastWdfPlayer = playerIndex;
      this.lastWdfLegal = true;
    }

    this.advanceTurn();
    return { ok: true };
  }

  /** Announce UNO. Valid only while holding exactly one card. */
  shoutUno(playerIndex: number): boolean {
    if (this.winner) return false;
    if (this.hands[playerIndex].cards.length !== 1) return false;
    this.hands[playerIndex].unoAnnounced = true;
    return true;
  }

  /**
   * Catch a player who has one card but has not announced UNO. Any player may
   * call this; the caught player draws two cards.
   */
  catchUno(callerIndex: number, targetIndex: number): { ok: boolean; drew: number } {
    if (this.winner) return { ok: false, drew: 0 };
    if (targetIndex < 0 || targetIndex >= this.hands.length) return { ok: false, drew: 0 };
    if (targetIndex === callerIndex) return { ok: false, drew: 0 };
    const target = this.hands[targetIndex];
    if (target.cards.length !== 1 || target.unoAnnounced) {
      return { ok: false, drew: 0 };
    }
    target.cards.push(this.drawOne());
    target.cards.push(this.drawOne());
    target.unoAnnounced = false;
    return { ok: true, drew: 2 };
  }

  /**
   * Resolve a pending Wild Draw 4 challenge. If challenged and the WDF was
   * illegal, the WDF player draws the 4; if legal (or declined) the challenger
   * draws (4, or 6 when the challenge fails).
   */
  resolveChallenge(
    playerIndex: number,
    challenge: boolean,
  ): { ok: boolean; outcome?: 'legal' | 'illegal' | 'accepted' } {
    if (this.challengerIndex !== playerIndex) {
      return { ok: false };
    }

    if (challenge) {
      if (this.lastWdfLegal) {
        for (let i = 0; i < this.pendingChallengeDraw + 2; i++) {
          this.hands[playerIndex].cards.push(this.drawOne());
        }
        this.closeChallenge();
        return { ok: true, outcome: 'legal' };
      }
      for (let i = 0; i < this.pendingChallengeDraw; i++) {
        this.hands[this.lastWdfPlayer].cards.push(this.drawOne());
      }
      this.cardsToBeDrawn = 0;
      this.closeChallenge();
      return { ok: true, outcome: 'illegal' };
    }

    for (let i = 0; i < this.pendingChallengeDraw; i++) {
      this.hands[playerIndex].cards.push(this.drawOne());
    }
    this.cardsToBeDrawn = 0;
    this.closeChallenge();
    return { ok: true, outcome: 'accepted' };
  }

  private closeChallenge(): void {
    this.challengerIndex = -1;
    this.pendingChallengeDraw = 0;
    this.advanceTurn();
  }

  // ---- Internals ----

  private isPlayable(card: Card, playerIndex: number): boolean {
    return canPlayCardFull(
      card,
      this.faceUpCard,
      this.hands[playerIndex].cards,
      this.cardsToBeDrawn,
    );
  }

  /** Who would play next given the current top card, without moving. */
  private peekNext(): { nextPlayer: number; newDirection: 1 | -1 } {
    return computeNextPlayer(
      this.currentPlayerIndex,
      this.direction,
      this.faceUpCard,
      this.hands.length,
    );
  }

  /** Advance to the next player based on the current top card's effect. */
  private advanceTurn(): void {
    this.drewAndHolding = false;
    this.drawnCard = null;
    const { nextPlayer, newDirection } = this.peekNext();
    this.currentPlayerIndex = nextPlayer;
    this.direction = newDirection;
    // Reset UNO announcements for anyone no longer on one card.
    this.hands.forEach((h) => {
      if (h.cards.length !== 1) h.unoAnnounced = false;
    });
  }

  private drawOne(): Card {
    if (this.drawPile.length === 0) {
      this.reshuffleDiscardIntoDeck();
    }
    return this.drawPile.pop()!;
  }

  private reshuffleDiscardIntoDeck(): void {
    if (this.discardPile.length <= 1) return;
    const top = this.discardPile.pop()!;
    const recycled = this.discardPile.map(resetWildColor);
    this.discardPile = [top];
    this.drawPile = shuffle(recycled);
  }
}
