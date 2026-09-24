<script lang="ts">
  import { gameStore } from '$lib/stores/game.svelte';

  let draft = $state('');

  function send(): void {
    const message = draft.trim();
    if (!message) return;
    gameStore.sendChat(message);
    draft = '';
  }
</script>

<div class="chat">
  <div class="messages">
    {#each gameStore.chat as msg (msg.timestamp + msg.sender)}
      <div class="message">
        <strong>{msg.sender}:</strong>
        <span>{msg.message}</span>
      </div>
    {/each}
  </div>
  <form onsubmit={(e) => { e.preventDefault(); send(); }}>
    <input
      bind:value={draft}
      placeholder="Type a message…"
      maxlength="500"
      aria-label="Chat message"
    />
    <button type="submit">Send</button>
  </form>
</div>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  .messages {
    flex: 1;
    overflow-y: auto;
    padding: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.85rem;
  }

  .message strong {
    color: #7aa2f7;
  }

  form {
    display: flex;
    gap: 0.25rem;
    padding: 0.5rem;
    border-top: 1px solid #333;
  }

  input {
    flex: 1;
    background: #14141f;
    border: 1px solid #333;
    border-radius: 6px;
    color: #fff;
    padding: 0.35rem 0.5rem;
  }

  button {
    background: #7aa2f7;
    border: none;
    border-radius: 6px;
    color: #111;
    font-weight: 600;
    padding: 0.35rem 0.75rem;
    cursor: pointer;
  }
</style>
