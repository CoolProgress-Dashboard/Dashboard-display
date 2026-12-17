<!--
  BreakingNewsRibbon.svelte (CC-23)
  Shown only when an item in $lib/data/breaking-news.ts is switched on and not expired.
  A visitor can dismiss an item; the choice is remembered per item in this browser only.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { activeBreakingNews, type BreakingItem } from '$lib/data/breaking-news';

  let items: BreakingItem[] = [];
  const KEY = 'cp-dismissed-breaking';

  function dismissed(): string[] {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; }
  }
  function dismiss(id: string) {
    try { localStorage.setItem(KEY, JSON.stringify([...dismissed(), id])); } catch { /* storage blocked: hide for this visit only */ }
    items = items.filter(i => i.id !== id);
  }

  onMount(() => {
    const gone = dismissed();
    items = activeBreakingNews().filter(i => !gone.includes(i.id));
  });
</script>

{#each items as item (item.id)}
  <div class="breaking" role="status">
    <span class="br-tag"><i class="fa-solid fa-bolt"></i> {item.label}</span>
    <span class="br-text">{item.text}</span>
    <a class="br-link" href={item.url} target="_blank" rel="noopener">{item.linkText ?? 'Read more'} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
    <button class="br-close" type="button" aria-label="Dismiss" on:click={() => dismiss(item.id)}><i class="fa-solid fa-xmark"></i></button>
  </div>
{/each}

<style>
  .breaking {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    padding: 0.55rem 1.5rem;
    background: #0f172a;
    color: #f8fafc;
    font-size: 0.85rem;
    line-height: 1.4;
  }
  .br-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    background: #dc2626;
    color: #fff;
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
  }
  .br-text { flex: 1 1 260px; font-weight: 600; }
  .br-link { color: #7dd3fc; font-weight: 700; text-decoration: none; white-space: nowrap; }
  .br-link:hover, .br-link:focus-visible { text-decoration: underline; }
  .br-close {
    background: none;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    font-size: 0.95rem;
    padding: 0.2rem;
  }
  .br-close:hover, .br-close:focus-visible { color: #fff; }
  @media (max-width: 768px) { .breaking { padding: 0.5rem 0.75rem; } }
</style>
