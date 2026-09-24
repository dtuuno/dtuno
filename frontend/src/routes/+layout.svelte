<script lang="ts">
  import { auth, clearSession } from '$lib/stores/auth.svelte';
  import { gameStore } from '$lib/stores/game.svelte';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  onMount(() => {
    // Ensure socket is connected whenever a session exists (app-wide).
    const unsub = auth.subscribe((session) => {
      if (session) {
        gameStore.connect();
      }
    });
    return () => unsub();
  });

  function handleLogout(): void {
    gameStore.leaveLobby();
    gameStore.disconnect();
    clearSession();
    void goto('/login');
  }
</script>

<nav>
  <a href="/" class="brand">🃏 UNO Online</a>
  <div class="spacer"></div>
  {#if $auth}
    <span class="user">{$auth.username}</span>
    <button onclick={handleLogout}>Log out</button>
  {:else}
    <a href="/login">Log in</a>
    <a href="/register">Register</a>
  {/if}
</nav>

<main>
  <slot />
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: 'Segoe UI', system-ui, sans-serif;
    background: #0f1117;
    color: #e6e6e6;
  }

  :global(html),
  :global(body) {
    height: 100%;
    overflow: hidden;
  }

  :global(body) {
    display: flex;
    flex-direction: column;
  }

  nav {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.6rem 1.25rem;
    background: #14141f;
    border-bottom: 1px solid #262636;
    flex-shrink: 0;
  }

  .brand {
    font-weight: 800;
    font-size: 1.1rem;
    color: #ffd700;
    text-decoration: none;
  }

  .spacer {
    flex: 1;
  }

  nav a,
  nav button {
    color: #c8c8d4;
    text-decoration: none;
    background: none;
    border: 1px solid #3a3a4a;
    border-radius: 8px;
    padding: 0.3rem 0.9rem;
    cursor: pointer;
    font-size: 0.9rem;
  }

  nav a:hover,
  nav button:hover {
    color: #fff;
    border-color: #7aa2f7;
  }

  .user {
    color: #7aa2f7;
    font-weight: 600;
  }

  main {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: auto;
  }
</style>
