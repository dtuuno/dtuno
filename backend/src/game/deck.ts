import { Card, CardColor, CardValue } from '@uno/shared';

export function createDeck(): Card[] {
  const cards: Card[] = [];
  const colors = [CardColor.RED, CardColor.GREEN, CardColor.BLUE, CardColor.YELLOW];

  for (const color of colors) {
    for (const value of Object.values(CardValue)) {
      if (value === CardValue.CHOOSE_COLOR || value === CardValue.DRAW_FOUR) continue;
      cards.push({ color, value });
      if (value !== CardValue.ZERO) {
        cards.push({ color, value });
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    cards.push({ color: CardColor.BLACK, value: CardValue.CHOOSE_COLOR });
    cards.push({ color: CardColor.BLACK, value: CardValue.DRAW_FOUR });
  }

  return cards;
}

export function shuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export function isSkipping(value: CardValue, playerCount: number): boolean {
  if (value === CardValue.SKIP) return true;
  if (value === CardValue.REVERSE && playerCount === 2) return true;
  return false;
}

export function getCardsToBeDrawn(value: CardValue): number {
  switch (value) {
    case CardValue.DRAW_TWO:
      return 2;
    case CardValue.DRAW_FOUR:
      return 4;
    default:
      return 0;
  }
}

export function isWildCard(value: CardValue): boolean {
  return value === CardValue.CHOOSE_COLOR || value === CardValue.DRAW_FOUR;
}

export function resetWildColor(card: Card): Card {
  if (isWildCard(card.value)) {
    return { color: CardColor.BLACK, value: card.value };
  }
  return card;
}
