<script lang="ts">
  import KeyDataTables from '$lib/components/sources/KeyDataTables.svelte';
  import type { PageData } from './$types';

  export let data: PageData;
</script>

<KeyDataTables
  countries={data.countries ?? []}
  pledge={data.pledge ?? []}
  kigali={data.kigali ?? []}
  ncap={data.ncap ?? []}
  mepsTimeline={data.mepsTimeline ?? []}
/>
