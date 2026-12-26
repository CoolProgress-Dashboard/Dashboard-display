<script lang="ts">
  import MindMap from '$lib/components/mindmap/MindMap.svelte';
  import type { PageData } from './$types';

  export let data: PageData;
</script>

<MindMap countries={data.countries ?? []} />
