<script lang="ts">
  import { tick } from 'svelte';
  import { PILLAR_INFO } from './config';

  export let currentView: string = 'progress';
  export let visible: boolean = false;
  export let onClose: () => void = () => {};

  let dialogEl: HTMLDivElement | null = null;
  let previouslyFocused: HTMLElement | null = null;

  $: info = PILLAR_INFO[currentView] ?? null;

  // Move focus into the dialog when it opens, and back to the trigger when it closes
  $: handleVisibility(visible);

  async function handleVisibility(open: boolean) {
    if (typeof document === 'undefined') return;
    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null;
      await tick();
      dialogEl?.focus();
    } else if (previouslyFocused) {
      previouslyFocused.focus?.();
      previouslyFocused = null;
    }
  }

  function handleOverlayClick(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('pillar-modal-overlay')) {
      onClose();
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (visible && e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div
  class="pillar-modal-overlay"
  id="pillar-modal-overlay"
  class:active={visible}
  aria-hidden={!visible}
  on:click={handleOverlayClick}
>
  <div
    class="pillar-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby={info ? 'pillar-modal-title' : undefined}
    aria-label={info ? undefined : 'Page information'}
    tabindex="-1"
    bind:this={dialogEl}
  >
    <button
      class="pillar-modal-close"
      type="button"
      id="pillar-modal-close"
      aria-label="Close"
      on:click={onClose}
    >
      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>
    {#if info}
      <h2 id="pillar-modal-title">{info.title}</h2>
      <p class="pillar-modal-subtitle" id="pillar-modal-subtitle">{info.subtitle}</p>
      <div class="pillar-modal-body" id="pillar-modal-body">{@html info.body}</div>
    {/if}
  </div>
</div>
