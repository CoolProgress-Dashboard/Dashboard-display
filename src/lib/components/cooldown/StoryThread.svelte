<!--
  StoryThread.svelte - the thread through the five pillars, new design only.
  part="top": the five topics on one line above the page title, the current one marked.
  part="end": the sentence that leads to the next pillar, with a link to it.
-->
<script lang="ts">
  import { STORY } from '$lib/data/story';
  export let view: string;
  export let part: 'top' | 'end';
  $: i = STORY.findIndex(s => s.view === view);
  $: next = STORY[i + 1];
</script>

{#if i >= 0 && part === 'top'}
  <nav class="thread" aria-label="The five questions of CoolProgress">
    <ol>
      {#each STORY as s}
        <li class:now={s.view === view}>
          <a href="/dashboard/{s.view}" aria-current={s.view === view ? 'page' : undefined} title={s.question}>
            <span style="background:{s.dot};color:{s.ink ?? '#22303a'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html s.icon}</svg></span>
            <b>{s.short}</b>
          </a>
        </li>
      {/each}
    </ol>
  </nav>
{:else if i >= 0}
  <aside class="next" aria-label="Next topic">
    <p>{STORY[i].next}</p>
    {#if next}
      <a href="/dashboard/{next.view}"><small>Next question</small>{next.question}&nbsp;→</a>
    {:else}
      <a href="/dashboard/overview"><small>What to do now</small>See the five steps and how funding helps&nbsp;→</a>
    {/if}
  </aside>
{/if}

<style>
  .thread { padding: 26px calc(64px + 1.5rem) 0; background: var(--band); }
  ol { list-style: none; display: grid; grid-template-columns: repeat(5, 1fr); position: relative; }
  ol::before { content: ''; position: absolute; left: 22px; right: calc(20% - 22px); top: 20px; height: 4px; background: #22303a; }
  a { color: #22303a; }
  .thread a { display: grid; gap: 7px; justify-items: start; text-decoration: none; font-size: 1rem; position: relative; }
  .thread span { width: 44px; height: 44px; border-radius: 50%; border: 3px solid #22303a; display: grid; place-items: center; }
  .thread svg { width: 22px; height: 22px; }
  .thread b { font-weight: 500; }
  .thread .now b { font-weight: 800; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
  .thread .now span { box-shadow: 0 0 0 4px #fff; }
  .thread a:hover b { text-decoration: underline; text-underline-offset: 6px; }
  .next { background: #1d6b78; color: #fff; padding: 52px calc(64px + 1.5rem) 108px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px 56px; align-items: start; }
  :global(#cool) .next p { color: #fff; font-size: 1.35rem; line-height: 1.4; margin: 0; max-width: 26em; }
  .next a { color: #dcf3c6; font-size: 1.6rem; line-height: 1.25; font-weight: 700; letter-spacing: -0.015em; text-decoration: none; border-top: 3px solid #bfe3a5; padding-top: 14px; }
  .next a:hover { text-decoration: underline; text-underline-offset: 5px; }
  .next small { display: block; color: #fff; font-size: 1rem; font-weight: 500; letter-spacing: 0; margin-bottom: 4px; }
  a:focus-visible { outline: 3px solid #22303a; outline-offset: 4px; }
  .next a:focus-visible { outline-color: #fff; }
  @media (max-width: 768px) {
    .thread { padding: 18px 20px 0; }
    .thread a { justify-items: center; }
    .thread b { display: none; }
    .thread .now b { display: block; white-space: nowrap; }
    ol::before { left: 10%; right: 10%; }
    .next { grid-template-columns: 1fr; padding: 36px 20px 104px; }
    :global(#cool) .next p { color: #fff; font-size: 1.15rem; }
    .next a { font-size: 1.35rem; }
  }
</style>
