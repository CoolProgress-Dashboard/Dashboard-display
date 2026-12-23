<!--
  PageTopics.svelte
  "On this page" bar: every page opens like a small landing page (Noah/CCC, 9 Nov 2026).
  Built at runtime from the h2 elements on the current page that carry data-topic="Short label",
  so a pillar only has to tag its section titles. A MutationObserver keeps the list in sync,
  because pillars render some sections only after their data loads, and on route changes.
  Hidden when a page has fewer than two tagged sections.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';

  export let color = '#0369a1';

  type Topic = { label: string; el: HTMLElement };
  let topics: Topic[] = [];
  let activeIndex = -1;
  let bar: HTMLElement;

  function scroller(): HTMLElement | null {
    return bar?.closest<HTMLElement>('.main-content') ?? null;
  }

  function refresh() {
    const root = scroller();
    if (!root) return;
    const found = Array.from(root.querySelectorAll<HTMLElement>('[data-topic]'))
      .filter(el => el.offsetParent !== null)
      .map(el => ({ label: el.dataset.topic ?? '', el }))
      .filter(t => t.label);
    const same = found.length === topics.length && found.every((t, i) => t.label === topics[i].label && t.el === topics[i].el);
    if (!same) topics = found;
    updateActive();
    followHash();
  }

  // Deep links from the landing page: /dashboard/meps#topic=standards-map
  let pendingHash = '';
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function readHashFrom(hash: string) {
    const m = hash.match(/^#topic=([a-z0-9-]+)$/);
    pendingHash = m ? m[1] : '';
    followHash();
  }
  $: readHashFrom($page.url.hash);
  function followHash() {
    if (!pendingHash) return;
    const t = topics.find(x => slug(x.label) === pendingHash);
    if (!t) return;
    pendingHash = '';
    // Charts above the section load later and push it down: correct the position, unless the reader has taken over.
    // ponytail: fixed times, use a ResizeObserver if charts ever need longer than 4 s
    const timers = [60, 1500, 4000].map(ms => setTimeout(() => goTo(t), ms));
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
      window.addEventListener(e, () => timers.forEach(clearTimeout), { once: true, passive: true });
  }

  function updateActive() {
    const root = scroller();
    if (!root || !topics.length) { activeIndex = -1; return; }
    const top = root.getBoundingClientRect().top + (bar?.offsetHeight ?? 0) + 24;
    let idx = -1;
    topics.forEach((t, i) => { if (t.el.getBoundingClientRect().top <= top + 40) idx = i; });
    activeIndex = idx;
  }

  function goTo(t: Topic) {
    const root = scroller();
    const target = t.el.closest<HTMLElement>('.chapter-card') ?? t.el;
    if (!root) { target.scrollIntoView({ behavior: 'smooth' }); return; }
    const offset = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - (bar?.offsetHeight ?? 0) - 8;
    root.scrollTo({ top: offset, behavior: 'smooth' });
  }

  onMount(() => {
    const root = scroller();
    if (!root) return;
    const readHash = () => readHashFrom(window.location.hash);
    readHash();
    window.addEventListener('hashchange', readHash);
    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; refresh(); });
    };
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true });
    root.addEventListener('scroll', updateActive, { passive: true });
    refresh();
    return () => {
      mo.disconnect();
      root.removeEventListener('scroll', updateActive);
      window.removeEventListener('hashchange', readHash);
    };
  });
</script>

<nav
  class="page-topics"
  class:empty={topics.length < 2}
  bind:this={bar}
  aria-label="On this page"
  style="--pt-color: {color}"
>
  {#if topics.length >= 2}
    <span class="pt-label">On this page</span>
    <ol>
      {#each topics as t, i (t.el)}
        <li>
          <button type="button" class:active={i === activeIndex} on:click={() => goTo(t)}>
            <span class="pt-num">{i + 1}</span>{t.label}
          </button>
        </li>
      {/each}
    </ol>
  {/if}
</nav>

<style>
  .page-topics {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 0.4rem 0.9rem;
    flex-wrap: wrap;
    padding: 0.55rem 1.5rem;
    background: rgba(248, 250, 252, 0.94);
    backdrop-filter: blur(6px);
    border-bottom: 1px solid #e2e8f0;
  }
  .page-topics.empty { display: none; }
  .pt-label {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #64748b;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font: inherit;
    font-size: 0.78rem;
    font-weight: 600;
    color: #1e293b;
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 999px;
    padding: 0.25rem 0.7rem 0.25rem 0.3rem;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s, color 0.15s;
  }
  button:hover,
  button:focus-visible {
    border-color: var(--pt-color);
    color: var(--pt-color);
  }
  button.active {
    border-color: var(--pt-color);
    background: color-mix(in srgb, var(--pt-color) 10%, #fff);
    color: var(--pt-color);
  }
  .pt-num {
    display: inline-grid;
    place-items: center;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
    background: color-mix(in srgb, var(--pt-color) 85%, #fff);
    color: #fff;
    font-size: 0.75rem;
    font-weight: 800;
  }
  @media (max-width: 768px) {
    .page-topics { padding: 0.5rem 0.75rem; }
    .pt-label { display: none; }
  }
  /* Phone: one row that scrolls sideways instead of several sticky rows */
  @media (max-width: 768px) {
    .pt-label { display: none; }
    ol { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
    button { white-space: nowrap; }
    .page-topics { padding: 0.55rem 1rem; }
  }
</style>
