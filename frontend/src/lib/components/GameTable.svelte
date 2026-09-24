<script lang="ts">
  import { CardColor, CardValue, type Card, type GameStateSnapshot } from '@uno/shared';
  import { gameStore } from '$lib/stores/game.svelte';
  import UnoCard from './UnoCard.svelte';
  import ColorPicker from './ColorPicker.svelte';
  import ChatBox from './ChatBox.svelte';
  import { onMount } from 'svelte';

  onMount(() => {
    gameStore.connect();
  });

  let snapshot = $derived(gameStore.gameState as GameStateSnapshot | null);
  let myIndex = $derived(snapshot?.myPlayerId ?? -1);
  let isMyTurn = $derived(snapshot ? snapshot.currentPlayerIndex === myIndex : false);

  let currentTopCard = $derived(snapshot?.faceUpCard ?? null);
  let pendingDraw = $derived(snapshot?.cardsToBeDrawn ?? 0);

  /** Mirror of the server's playability so the UI highlights legal moves. */
  function isPlayable(card: Card): boolean {
    if (!snapshot || !isMyTurn || gameStore.winner) return false;
    const top = snapshot.faceUpCard;

    // While a draw stack is pending only a matching draw symbol continues it.
    if (pendingDraw > 0) {
      const isDraw = card.value === CardValue.DRAW_TWO || card.value === CardValue.DRAW_FOUR;
      return isDraw && card.value === top.value;
    }

    if (card.value === CardValue.DRAW_FOUR) {
      // Wild Draw 4 requires holding no card matching the current colour.
      const hasColourMatch = snapshot.myHand.some((c) => c !== card && c.color === top.color);
      return !hasColourMatch;
    }

    if (card.color === CardColor.BLACK) return true;
    return (
      card.color === top.color || card.value === top.value || top.color === CardColor.BLACK
    );
  }

  function handlePlay(card: Card): void {
    if (!isPlayable(card)) return;
    gameStore.playCard(card);
  }

  let opponents = $derived(
    snapshot ? snapshot.players.filter((p) => p.id !== myIndex) : [],
  );

  let myHand = $derived(snapshot?.myHand ?? []);

  // Opponents who can be called out for not announcing UNO (server-authoritative).
  let catchable = $derived(snapshot?.unoFlags ?? []);
  let canChallenge = $derived(snapshot?.canChallenge ?? false);
  let canPass = $derived(snapshot?.canPass ?? false);
</script>

<div class="table">
  <!-- Opponents -->
  <div class="opponents">
    {#each opponents as player (player.id)}
      <div class="opponent" class:current={snapshot?.currentPlayerIndex === player.id}>
        <div class="opponent-hand">
          {#each Array(player.cardCount) as _, i (i)}
            <div class="mini-card"></div>
          {/each}
        </div>
        <span class="opponent-name">
          {player.username} ({player.cardCount})
        </span>
        {#if catchable.includes(player.id)}
          <button
            class="catch"
            onclick={() => gameStore.catchUno(player.id)}
            title="Call UNO on {player.username}"
          >
            Call UNO!
          </button>
        {/if}
      </div>
    {/each}
  </div>

  <!-- Centre: discard pile + deck -->
  <div class="centre">
    <div class="pile">
      {#if currentTopCard}
        <UnoCard card={currentTopCard} />
      {/if}
    </div>
    <button
      class="deck"
      class:highlight={isMyTurn && !gameStore.winner}
      onclick={() => gameStore.drawCard()}
      disabled={!isMyTurn || !!gameStore.winner}
      aria-label="Draw a card"
    >
      <div class="deck-card"></div>
      <span>Draw</span>
    </button>

    {#if snapshot && pendingDraw > 0}
      <div class="draw-banner">+{pendingDraw} to draw</div>
    {/if}

    <div class="actions">
      {#if isMyTurn && !gameStore.winner}
        <button onclick={() => gameStore.shoutUno()} disabled={myHand.length !== 1}>
          UNO!
        </button>
        {#if canPass}
          <button class="pass" onclick={() => gameStore.pass()}>Keep card</button>
        {/if}
      {/if}
    </div>

    {#if isMyTurn && !gameStore.winner}
      <div class="turn-banner">Your turn</div>
    {/if}

    {#if gameStore.error}
      <div class="error-banner">{gameStore.error}</div>
    {/if}
  </div>

  <!-- My hand -->
  <div class="my-hand">
    {#each myHand as card, i (`${card.color}-${card.value}-${i}`)}
      <UnoCard {card} playable={isPlayable(card)} onclick={() => handlePlay(card)} />
    {/each}
  </div>

  <!-- Side panel: players + chat -->
  <aside class="side">
    <div class="players">
      <h3>Players</h3>
      {#each snapshot?.players ?? [] as player (player.id)}
        <div class="player-row" class:current={snapshot?.currentPlayerIndex === player.id}>
          <span>{player.username}</span>
          <span>{player.cardCount} cards</span>
        </div>
      {/each}
      <div class="direction">
        Direction: {snapshot?.direction === 1 ? '→ clockwise' : '← counter-clockwise'}
      </div>
    </div>
    <ChatBox />
  </aside>

  <!-- Wild Draw 4 challenge prompt -->
  {#if canChallenge}
    <div class="overlay">
      <div class="popup">
        <h2>Wild Draw 4 played on you</h2>
        <p>Challenge whether your opponent held a matching colour?</p>
        <div class="challenge-actions">
          <button class="challenge" onclick={() => gameStore.resolveChallenge(true)}>
            Challenge
          </button>
          <button class="accept" onclick={() => gameStore.resolveChallenge(false)}>
            Draw {snapshot?.cardsToBeDrawn ?? 4}
          </button>
        </div>
      </div>
    </div>
  {/if}

  <!-- Winner overlay -->
  {#if gameStore.winner}
    <div class="overlay">
      <div class="popup">
        <h1>🎉 {gameStore.winner.username} wins!</h1>
        <button onclick={() => gameStore.leaveLobby()}>Back to lobbies</button>
      </div>
    </div>
  {/if}

  <ColorPicker />
</div>

<style>
  .table {
    display: grid;
    grid-template-areas:
      'opp side'
      'centre side'
      'hand side';
    grid-template-columns: 1fr 280px;
    grid-template-rows: auto minmax(0, 1fr) auto;
    /* Fill the flex space handed down from the lobby view (no page scroll). */
    flex: 1;
    min-height: 0;
    gap: 0.5rem;
    padding: 0.75rem;
    box-sizing: border-box;
    overflow: hidden;
    background: #0d3b2e;
    color: #fff;
  }

  .opponents {
    grid-area: opp;
    display: flex;
    gap: 1.5rem;
    justify-content: center;
    flex-wrap: wrap;
  }

  .opponent {
    text-align: center;
  }

  .opponent.current .opponent-name {
    color: #ffd700;
    font-weight: 700;
  }

  .opponent-hand {
    display: flex;
    justify-content: center;
    margin-bottom: 0.25rem;
  }

  .mini-card {
    width: 20px;
    height: 30px;
    background: #b22222;
    border: 1px solid #fff;
    border-radius: 3px;
    margin-left: -8px;
  }

  .mini-card:first-child {
    margin-left: 0;
  }

  .opponent-name {
    font-size: 0.8rem;
  }

  .catch {
    display: block;
    margin: 0.35rem auto 0;
    background: #d7263d;
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 0.2rem 0.6rem;
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
    animation: pulse 1s ease-in-out infinite;
  }

  @keyframes pulse {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.08);
    }
  }

  .centre {
    grid-area: centre;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    position: relative;
    min-height: 0;
  }

  .deck {
    background: none;
    border: none;
    cursor: pointer;
    text-align: center;
    color: #fff;
    font-size: 0.85rem;
  }

  .deck-card {
    width: 72px;
    height: 108px;
    border-radius: 10px;
    border: 3px solid rgba(255, 255, 255, 0.85);
    background: #b22222;
    background-image: repeating-linear-gradient(
      45deg,
      transparent,
      transparent 6px,
      rgba(255, 255, 255, 0.08) 6px,
      rgba(255, 255, 255, 0.08) 12px
    );
  }

  .deck.highlight .deck-card {
    outline: 3px solid #ffd700;
    outline-offset: 3px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .actions button {
    background: #ffd700;
    color: #111;
    border: none;
    border-radius: 8px;
    padding: 0.5rem 1.25rem;
    font-weight: 700;
    cursor: pointer;
  }

  .actions button.pass {
    background: #7aa2f7;
  }

  .actions button:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .draw-banner,
  .turn-banner,
  .error-banner {
    position: absolute;
    top: -0.5rem;
    left: 50%;
    transform: translateX(-50%);
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .draw-banner {
    background: #b22222;
  }

  .turn-banner {
    background: #1a7f37;
  }

  .error-banner {
    background: #d7263d;
  }

  .my-hand {
    grid-area: hand;
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding-bottom: 0.5rem;
    overflow-y: auto;
  }

  .side {
    grid-area: side;
    display: flex;
    flex-direction: column;
    background: #14141f;
    border-radius: 12px;
    overflow: hidden;
    min-height: 0;
  }

  .players {
    padding: 0.75rem;
    border-bottom: 1px solid #333;
  }

  .players h3 {
    margin: 0 0 0.5rem;
    font-size: 0.9rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #888;
  }

  .player-row {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    font-size: 0.9rem;
  }

  .player-row.current span:first-child {
    color: #ffd700;
    font-weight: 700;
  }

  .direction {
    margin-top: 0.5rem;
    font-size: 0.8rem;
    color: #888;
  }

  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 40;
  }

  .popup {
    background: #1e1e2e;
    border-radius: 20px;
    padding: 3rem;
    text-align: center;
    max-width: 90vw;
  }

  .popup h2 {
    margin-top: 0;
  }

  .popup p {
    color: #aaa;
  }

  .challenge-actions {
    display: flex;
    gap: 1rem;
    justify-content: center;
    margin-top: 1rem;
  }

  .challenge-actions button {
    border: none;
    border-radius: 8px;
    padding: 0.6rem 1.5rem;
    font-weight: 700;
    cursor: pointer;
  }

  .challenge {
    background: #d7263d;
    color: #fff;
  }

  .accept {
    background: #1a7f37;
    color: #fff;
  }

  .popup > button {
    margin-top: 1.5rem;
    background: #7aa2f7;
    border: none;
    color: #111;
    border-radius: 8px;
    padding: 0.6rem 1.5rem;
    font-weight: 700;
    cursor: pointer;
  }

  @media (max-width: 760px) {
    .table {
      grid-template-areas:
        'opp'
        'centre'
        'hand'
        'side';
      grid-template-columns: 1fr;
      grid-template-rows: auto auto auto 200px;
    }
  }
</style>
