<script lang="ts">
  import { auth } from '$lib/stores/auth.svelte';
  import { gameStore } from '$lib/stores/game.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import GameTable from '$lib/components/GameTable.svelte';
  import ChatBox from '$lib/components/ChatBox.svelte';

  let lobbyId = $derived($page.params['lobbyId'] as string);

  onMount(() => {
    if (!$auth) {
      void goto('/login');
      return;
    }
    gameStore.connect();

    // If the page is loaded directly (e.g. refresh), rejoin the lobby by id.
    if (!gameStore.currentLobby && lobbyId) {
      gameStore.joinLobby(lobbyId);
    }
  });
</script>

{#if gameStore.currentLobby}
  <div class="lobby-view">
    <header>
      <div>
        <h1>{gameStore.currentLobby.name}</h1>
        <p class="sub">
          {gameStore.currentLobby.playerCount} / {gameStore.currentLobby.maxPlayers} players
        </p>
      </div>
      <div class="header-actions">
        {#if !gameStore.gameStarted && gameStore.isHost}
          <button
            class="start"
            disabled={gameStore.currentLobby.playerCount < 2}
            onclick={() => gameStore.startGame()}
          >
            Start game
          </button>
        {/if}
        <button class="leave" onclick={() => { gameStore.leaveLobby(); void goto('/lobbies'); }}>
          Leave lobby
        </button>
      </div>
    </header>

    {#if gameStore.gameStarted && gameStore.gameState}
      <GameTable />
    {:else}
      <div class="waiting">
        <h2>Waiting for players…</h2>
        <ul>
          {#each gameStore.currentLobby.players as username (username)}
            <li>{username}</li>
          {/each}
        </ul>
        <p class="count">
          {gameStore.currentLobby.playerCount} / {gameStore.currentLobby.maxPlayers} players
        </p>
        {#if !gameStore.isHost}
          <p>Only the host can start the game.</p>
        {/if}
        <div class="lobby-chat">
          <ChatBox />
        </div>
      </div>
    {/if}
  </div>
{:else}
  <p class="loading">Loading lobby…</p>
{/if}

<style>
  .lobby-view {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.5rem;
    background: #14141f;
    border-bottom: 1px solid #23233a;
  }

  h1 {
    margin: 0;
    font-size: 1.2rem;
  }

  .sub {
    margin: 0.15rem 0 0;
    color: #888;
    font-size: 0.85rem;
  }

  .header-actions {
    display: flex;
    gap: 0.5rem;
  }

  .start {
    background: #1a7f37;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 0.5rem 1.25rem;
    font-weight: 700;
    cursor: pointer;
  }

  .start:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .leave {
    background: transparent;
    color: #c8c8d4;
    border: 1px solid #3a3a4a;
    border-radius: 8px;
    padding: 0.5rem 1rem;
    cursor: pointer;
  }

  .waiting {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 2rem;
  }

  .waiting h2 {
    margin: 0;
  }

  .waiting ul {
    list-style: none;
    padding: 0;
    margin: 0;
    text-align: center;
    color: #7aa2f7;
  }

  .waiting p {
    color: #888;
  }

  .lobby-chat {
    width: 360px;
    height: 260px;
    background: #14141f;
    border-radius: 12px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .loading {
    text-align: center;
    padding: 3rem;
    color: #888;
  }
</style>
