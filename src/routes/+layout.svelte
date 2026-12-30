<script lang="ts">
  import '../app.css';
  import { beforeNavigate } from '$app/navigation';
  import { isNew, keepDesign } from '$lib/stores/design';
  import { designOf } from '$lib/data/design-path';

  // Going from one design to the other loads the page in full
  beforeNavigate(({ to, cancel, willUnload }) => {
    const target = to && designOf(to.url.pathname);
    if (willUnload || !to || target === null || target === isNew) return;
    cancel();
    window.location.assign(to.url.href);
  });
</script>

<svelte:head>
  <title>CoolProgress: Global Cooling Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
</svelte:head>

<svelte:body use:keepDesign />

<slot />
