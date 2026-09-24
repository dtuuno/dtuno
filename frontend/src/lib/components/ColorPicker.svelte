<script lang="ts">
  import { CardColor } from '@uno/shared';
  import { gameStore } from '$lib/stores/game.svelte';

  const colors = [
    { color: CardColor.RED, hex: '#d7263d' },
    { color: CardColor.GREEN, hex: '#379711' },
    { color: CardColor.BLUE, hex: '#0f4cd7' },
    { color: CardColor.YELLOW, hex: '#e6b400' },
  ];
</script>

{#if gameStore.pendingWildCard}
  <div class="overlay" role="dialog" aria-modal="true">
    <div class="popup">
      <h2>Choose a colour</h2>
      <div class="swatches">
        {#each colors as { color, hex } (color)}
          <button
            class="swatch"
            style="background:{hex}"
            aria-label={color}
            onclick={() => gameStore.chooseWildColor(color)}
          ></button>
        {/each}
      </div>
      <button class="cancel" onclick={() => gameStore.cancelWild()}>Cancel</button>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 50;
  }

  .popup {
    background: #1e1e2e;
    border-radius: 16px;
    padding: 2rem;
    text-align: center;
    color: #fff;
  }

  .swatches {
    display: flex;
    gap: 1rem;
    margin: 1.5rem 0;
  }

  .swatch {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: 3px solid #fff;
    cursor: pointer;
  }

  .cancel {
    background: transparent;
    border: 1px solid #555;
    color: #aaa;
    border-radius: 8px;
    padding: 0.4rem 1rem;
    cursor: pointer;
  }
</style>
