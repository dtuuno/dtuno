<script lang="ts">
  import { CardColor, CardValue, type Card } from '@uno/shared';

  interface Props {
    card: Card;
    playable?: boolean;
    faceDown?: boolean;
    onclick?: () => void;
  }

  let { card, playable = false, faceDown = false, onclick }: Props = $props();

  const colorMap: Record<CardColor, string> = {
    [CardColor.RED]: '#d7263d',
    [CardColor.GREEN]: '#379711',
    [CardColor.BLUE]: '#0f4cd7',
    [CardColor.YELLOW]: '#e6b400',
    [CardColor.BLACK]: '#1a1a1a',
  };

  const labelMap: Record<CardValue, string> = {
    [CardValue.ZERO]: '0',
    [CardValue.ONE]: '1',
    [CardValue.TWO]: '2',
    [CardValue.THREE]: '3',
    [CardValue.FOUR]: '4',
    [CardValue.FIVE]: '5',
    [CardValue.SIX]: '6',
    [CardValue.SEVEN]: '7',
    [CardValue.EIGHT]: '8',
    [CardValue.NINE]: '9',
    [CardValue.SKIP]: '⊘',
    [CardValue.REVERSE]: '⇄',
    [CardValue.DRAW_TWO]: '+2',
    [CardValue.CHOOSE_COLOR]: '🎨',
    [CardValue.DRAW_FOUR]: '+4',
  };

  let bg = $derived(faceDown ? '#333' : colorMap[card.color]);
  let label = $derived(faceDown ? '' : labelMap[card.value]);
</script>

<button
  class="card"
  class:playable
  class:face-down={faceDown}
  style="background:{bg}"
  {onclick}
  disabled={faceDown}
  aria-label={faceDown ? 'Face-down card' : `${card.color} ${card.value}`}
>
  {#if !faceDown}
    <span class="label">{label}</span>
  {/if}
</button>

<style>
  .card {
    width: 72px;
    height: 108px;
    border-radius: 10px;
    border: 3px solid rgba(255, 255, 255, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: default;
    flex-shrink: 0;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
    transition:
      transform 0.12s ease,
      box-shadow 0.12s ease;
    padding: 0;
  }

  .card.playable {
    cursor: pointer;
    transform: translateY(-12px);
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
    border-color: #fff;
  }

  .card.playable:hover {
    transform: translateY(-18px);
  }

  .card.face-down {
    background-image: repeating-linear-gradient(
      45deg,
      transparent,
      transparent 6px,
      rgba(255, 255, 255, 0.08) 6px,
      rgba(255, 255, 255, 0.08) 12px
    );
  }

  .label {
    color: #fff;
    font-size: 1.6rem;
    font-weight: 800;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
    pointer-events: none;
  }
</style>
