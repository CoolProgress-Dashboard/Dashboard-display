<!-- DesignSwitch.svelte - goes back and forth between the current and the new design. Shown only in a browser that has opened the new design before. -->
<script lang="ts">
  import { newDesign, designKnown, chooseDesign } from '$lib/stores/design';
</script>

{#if designKnown}
  <div class="design-switch" role="group" aria-label="Design of the dashboard">
    <button type="button" aria-pressed={!$newDesign} on:click={() => chooseDesign(false)}>Current design</button>
    <button type="button" aria-pressed={$newDesign} on:click={() => chooseDesign(true)}>New design</button>
  </div>
{/if}

<style>
  .design-switch { position: fixed; right: 20px; bottom: 20px; z-index: 60; display: flex; background: #fff; border: 2px solid #22303a; }
  button { font: inherit; font-size: 0.875rem; font-weight: 700; padding: 10px 14px; color: #22303a; background: none; border: 0; cursor: pointer; }
  button[aria-pressed='true'] { background: #22303a; color: #fff; }
  button:focus-visible { outline: 3px solid #ef7355; outline-offset: 2px; }
</style>
