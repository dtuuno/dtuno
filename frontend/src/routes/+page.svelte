<script lang="ts">
  import { auth } from '$lib/stores/auth.svelte';
</script>

{#if $auth}
  <meta http-equiv="refresh" content="0;url=/lobbies" />
{:else}
  <meta http-equiv="refresh" content="0;url=/login" />
{/if}
