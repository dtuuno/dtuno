<script lang="ts">
  import { auth } from '$lib/stores/auth.svelte';
  import { gameStore } from '$lib/stores/game.svelte';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  onMount(() => {
    if (!$auth) {
      void goto('/login');
      return;
    }
    gameStore.connect();
  });

  let newLobbyName = $state('');

  function createAndEnter(): void {
    const name = newLobbyName.trim();
    if (!name) return;
    gameStore.createLobby(name);
    newLobbyName = '';
    // After the server confirms we navigate via the reactive block below.
  }

  // Navigate into the lobby once the server confirms our join.
  $effect(() => {
    if (gameStore.currentLobby) {
      void goto(`/game/${gameStore.currentLobby.id}`);
    }
  });

  function join(id: string): void {
    gameStore.joinLobby(id);
  }
</script>

<div class="lobbies">
  <div class="header">
    <h1>Lobbies</h1>
    <div class="create">
      <input
        bind:value={newLobbyName}
        placeholder="New lobby name…"
        maxlength="60"
        onkeydown={(e) => e.key === 'Enter' && createAndEnter()}
      />
      <button onclick={createAndEnter}>Create</button>
    </div>
  </div>

  {#if gameStore.error}
    <div class="error">{gameStore.error}</div>
  {/if}

  {#if !gameStore.connected}
    <p class="status">Connecting…</p>
  {:else if gameStore.lobbies.length === 0}
    <p class="status">No lobbies yet. Create one!</p>
  {:else}
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Players</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each gameStore.lobbies as lobby (lobby.id)}
          <tr>
            <td>{lobby.name}</td>
            <td>{lobby.playerCount} / {lobby.maxPlayers}</td>
            <td>
              {#if lobby.inGame}
                <span class="in-game">In game</span>
              {:else}
                <span class="waiting">Waiting</span>
              {/if}
            </td>
            <td>
              <button
                class="join-btn"
                disabled={lobby.inGame || lobby.playerCount >= lobby.maxPlayers}
                onclick={() => join(lobby.id)}
              >
                Join
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>

<style>
  .lobbies {
    max-width: 720px;
    margin: 2rem auto;
    padding: 0 1rem;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 1.25rem;
  }

  h1 {
    margin: 0;
  }

  .create {
    display: flex;
    gap: 0.5rem;
  }

  .create input {
    background: #14141f;
    border: 1px solid #333;
    border-radius: 8px;
    color: #fff;
    padding: 0.45rem 0.75rem;
    width: 220px;
  }

  .create button,
  .join-btn {
    background: #7aa2f7;
    color: #111;
    border: none;
    border-radius: 8px;
    padding: 0.45rem 1.1rem;
    font-weight: 700;
    cursor: pointer;
  }

  .join-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .status {
    color: #888;
    text-align: center;
    padding: 2rem 0;
  }

  .error {
    background: #d7263d;
    border-radius: 8px;
    padding: 0.5rem 0.75rem;
    margin-bottom: 1rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    background: #14141f;
    border-radius: 12px;
    overflow: hidden;
  }

  th,
  td {
    text-align: left;
    padding: 0.75rem 1rem;
    border-bottom: 1px solid #23233a;
  }

  th {
    background: #191926;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #888;
  }

  .in-game {
    color: #e6b400;
  }

  .waiting {
    color: #379711;
  }
</style>
