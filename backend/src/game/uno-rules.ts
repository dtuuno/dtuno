import { Card, CardValue } from '@uno/shared';
import { getCardsToBeDrawn, isWildCard } from './deck';

/**
 * Official UNO rule helpers.
 *
 * Card playability:
 *  - A card matches if it shares the colour OR the value/symbol of the top card.
 *  - Plain wild (CHOOSE_COLOR) is always playable.
 *  - Wild Draw 4 is playable only when the player holds NO card matching the
 *    current colour (holding a matching value/symbol is allowed).
 *  - While a draw is pending (+2/+4 stacking), only a card that continues the
 *    stack (the same draw symbol) may be played; otherwise the player must draw.
 */

export function canPlayCard(playedCard: Card, topCard: Card): boolean {
  if (isWildCard(playedCard.value)) return true;
  return playedCard.color === topCard.color || playedCard.value === topCard.value;
}

/**
 * Whether the player may legally play a Wild Draw 4 given the cards remaining
 * in their hand and the current top card. Officially a WDF may only be played
 * if the player has no card matching the current colour.
 */
export function canPlayWildDrawFour(hand: Card[], topCard: Card): boolean {
  return !hand.some((c) => c.color === topCard.color);
}

/**
 * While a draw stack is pending, a card may only be played if it continues the
 * stack (i.e. it is the same draw symbol as the top card).
 */
export function continuesDrawStack(
  playedCard: Card,
  topCard: Card,
  cardsToBeDrawn: number,
): boolean {
  if (cardsToBeDrawn === 0) return true;
  return getCardsToBeDrawn(playedCard.value) > 0 && playedCard.value === topCard.value;
}

/**
 * Full playability check for the (single) card a player puts down on their turn.
 */
export function canPlayCardFull(
  playedCard: Card,
  topCard: Card,
  hand: Card[],
  cardsToBeDrawn: number,
): boolean {
  if (!continuesDrawStack(playedCard, topCard, cardsToBeDrawn)) return false;
  if (playedCard.value === CardValue.DRAW_FOUR) {
    return canPlayWildDrawFour(hand, topCard);
  }
  return canPlayCard(playedCard, topCard);
}

export function hasLegalCard(
  hand: Card[],
  topCard: Card,
  cardsToBeDrawn: number,
): boolean {
  return hand.some((c) => canPlayCardFull(c, topCard, hand, cardsToBeDrawn));
}

/**
 * Apply a played card's effect to the running draw-stack total and direction.
 */
export function applyCardEffect(
  card: Card,
  cardsToBeDrawn: number,
  direction: 1 | -1,
): { cardsToBeDrawn: number; direction: 1 | -1 } {
  let draw = cardsToBeDrawn;
  let dir = direction;
  const amount = getCardsToBeDrawn(card.value);
  if (amount > 0) draw += amount;
  if (card.value === CardValue.REVERSE) dir = (dir * -1) as 1 | -1;
  return { cardsToBeDrawn: draw, direction: dir };
}

/**
 * Advance to the next player accounting for Skip and Reverse. With only two
 * players a Reverse acts as a Skip.
 */
export function computeNextPlayer(
  currentPlayer: number,
  direction: 1 | -1,
  topCard: Card,
  playerCount: number,
): { nextPlayer: number; newDirection: 1 | -1 } {
  let dir = direction;
  let skips = 0;
  if (topCard.value === CardValue.REVERSE) {
    dir = (dir * -1) as 1 | -1;
    if (playerCount === 2) skips = 1;
  } else if (topCard.value === CardValue.SKIP) {
    skips = 1;
  }
  let next = currentPlayer + dir * (skips + 1);
  next = ((next % playerCount) + playerCount) % playerCount;
  return { nextPlayer: next, newDirection: dir };
}
