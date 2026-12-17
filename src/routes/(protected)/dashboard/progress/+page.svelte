<script lang="ts">
  import ProgressPillar from '$lib/components/pillars/ProgressPillar.svelte';
  import { pillarModalOpen } from '$lib/stores/ui';
</script>

<!-- Progress is the landing page: its hero carries the welcome and the ways into the dashboard -->
<ProgressPillar
  active={true}
  onPillarInfoClick={() => pillarModalOpen.set(true)}
/>
