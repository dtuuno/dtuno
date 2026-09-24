<script lang="ts">
  import { api } from '$lib/api';
  import { setSession } from '$lib/stores/auth.svelte';
  import { goto } from '$app/navigation';

  let username = $state('');
  let password = $state('');
  let confirm = $state('');
  let error = $state('');
  let loading = $state(false);

  async function handleRegister(): Promise<void> {
    error = '';
    if (password !== confirm) {
      error = 'Passwords do not match';
      return;
    }
    loading = true;
    try {
      const response = await api.register(username, password);
      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        userId: response.id,
        username: response.username,
      });
      await goto('/lobbies');
    } catch (e) {
      error = e instanceof Error ? e.message : 'Registration failed';
    } finally {
      loading = false;
    }
  }
</script>

<div class="auth-page">
  <form onsubmit={(e) => { e.preventDefault(); void handleRegister(); }}>
    <h1>Create your account</h1>

    {#if error}
      <div class="error">{error}</div>
    {/if}

    <label>
      Username
      <input bind:value={username} required autocomplete="username" />
    </label>

    <label>
      Password (min 6 characters)
      <input bind:value={password} type="password" required minlength="6" autocomplete="new-password" />
    </label>

    <label>
      Confirm password
      <input bind:value={confirm} type="password" required autocomplete="new-password" />
    </label>

    <button type="submit" disabled={loading}>
      {loading ? 'Creating account…' : 'Register'}
    </button>

    <p class="switch">
      Already have an account? <a href="/login">Log in</a>
    </p>
  </form>
</div>

<style>
  .auth-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: calc(100vh - 52px);
  }

  form {
    background: #14141f;
    border-radius: 16px;
    padding: 2.5rem;
    width: 340px;
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
  }

  h1 {
    margin: 0;
    font-size: 1.4rem;
    text-align: center;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: 0.9rem;
    color: #aaa;
  }

  input {
    background: #0f1117;
    border: 1px solid #333;
    border-radius: 8px;
    color: #fff;
    padding: 0.55rem 0.75rem;
    font-size: 1rem;
  }

  input:focus {
    outline: none;
    border-color: #7aa2f7;
  }

  button {
    background: #7aa2f7;
    color: #111;
    border: none;
    border-radius: 8px;
    padding: 0.65rem;
    font-weight: 700;
    font-size: 1rem;
    cursor: pointer;
    margin-top: 0.25rem;
  }

  button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .error {
    background: #d7263d;
    border-radius: 8px;
    padding: 0.5rem 0.75rem;
    font-size: 0.85rem;
  }

  .switch {
    text-align: center;
    font-size: 0.85rem;
    color: #888;
    margin: 0;
  }

  .switch a {
    color: #7aa2f7;
  }
</style>
