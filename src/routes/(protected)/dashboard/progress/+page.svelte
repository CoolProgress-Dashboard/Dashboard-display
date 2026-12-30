<script lang="ts">
  import ProgressPillar from '$lib/components/pillars/ProgressPillar.svelte';
  import CoolDownPage from '$lib/components/cooldown/CoolDownPage.svelte';
  import { newDesign } from '$lib/stores/design';
</script>

<!-- Progress is the landing page: the five pillars and how far each has moved -->
{#if $newDesign}
  <CoolDownPage />
{:else}
  <ProgressPillar active={true} />
{/if}
