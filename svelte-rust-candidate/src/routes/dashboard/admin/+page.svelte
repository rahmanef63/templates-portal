<script lang="ts">
  let { data }: { data: { adminUrl: string | null } } = $props();
  let adminUrl = $derived(data.adminUrl?.trim());
  let host = $state<HTMLDivElement>();
  let phase = $state<'loading' | 'ready' | 'error'>('loading');

  // Effects run only in the browser. The offline page needs neither React nor Convex.
  $effect(() => {
    const url = adminUrl;
    const target = host;
    if (!url || !target) return;

    let disposed = false;
    let unmount: (() => void) | undefined;
    phase = 'loading';
    const failed = () => {
      if (!disposed) phase = 'error';
    };

    void import('./AdminApp').then(({ mountAdmin }) => {
      if (disposed) return;
      unmount = mountAdmin(target, url, failed);
      phase = 'ready';
    }).catch(failed);

    return () => {
      disposed = true;
      unmount?.();
    };
  });
</script>

<svelte:head>
  <title>Admin — Free Templates</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if !adminUrl || phase === 'error'}
  <section class="mx-auto max-w-xl px-6 py-20" aria-labelledby="admin-title">
    <h1 id="admin-title" class="font-display text-3xl">
      {adminUrl ? 'Admin could not load' : 'Admin is offline'}
    </h1>
    <p role="status" class="mt-4 text-muted-foreground">
      {adminUrl
        ? 'Reload this page to try again, or return to the template catalogue.'
        : 'This preview has no connected admin service. You can browse templates, but sign-in and editing are unavailable.'}
    </p>
    <a href="/#index" class="mt-6 inline-block text-primary underline underline-offset-4">Back to templates</a>
  </section>
{:else}
  {#if phase === 'loading'}
    <p role="status" class="px-6 py-16 text-center text-muted-foreground">Loading admin…</p>
  {/if}
  <div bind:this={host}></div>
{/if}
