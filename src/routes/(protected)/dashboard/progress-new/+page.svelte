<script lang="ts">
  import { onMount } from 'svelte';
  import { chooseDesign } from '$lib/stores/design';

  // Address to share for the test: switches the new design on and opens the landing page
  onMount(() => chooseDesign(true, '/dashboard/progress'));
</script>
