<!--
  PageLanding.svelte
  The landing section at the top of each page (Manuel, 17 Dec 2026). Each page has its own
  content in src/lib/data/site-map.ts: the question it answers, three key figures and a short
  guide to every section, with links that scroll to that section. A thin line at the end
  links to the other pages. Same typography as the page sections, in the page's colour.

  Props:
    view   - page key in site-map.ts
    facts  - optional live figures that replace the static ones (Progress)
    onInfo - optional Methodology callback
    note   - optional small line under the figures (e.g. a draft notice)
    slot   - optional opening chart, shown under the intro
-->
<script lang="ts">
  import { SITE_PAGES, sitePage, topicSlug, type LandingFact } from '$lib/data/site-map';

  export let view: string;
  export let facts: LandingFact[] | null = null;
  export let onInfo: (() => void) | null = null;
  export let note = '';

  $: page = sitePage(view);
  $: shownFacts = facts ?? page?.facts ?? [];
  $: others = SITE_PAGES.filter(p => p.view !== view);

  // Scroll to the section whose title carries data-topic="<topic>"
  function goTo(e: MouseEvent, topic: string) {
    const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('.main-content');
    const el = root?.querySelector<HTMLElement>(`[data-topic="${CSS.escape(topic)}"]`);
    if (!root || !el) return;
    e.preventDefault();
    const target = el.closest<HTMLElement>('.chapter-card') ?? el;
    const bar = root.querySelector<HTMLElement>('.page-topics');
    const top = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - (bar?.offsetHeight ?? 0) - 8;
    root.scrollTo({ top, behavior: 'smooth' });
  }
</script>

{#if page}
  <section class="landing" style="--c: {page.color}" aria-labelledby="landing-title-{page.view}">
    <div class="landing-top">
      <span class="landing-eyebrow"><i class="fa-solid {page.icon}"></i> {page.eyebrow}</span>
      {#if onInfo}
        <button type="button" class="landing-method" on:click={onInfo}><i class="fa-solid fa-circle-info"></i> Methodology</button>
      {/if}
    </div>
    <h1 id="landing-title-{page.view}" class="landing-title">{page.title}</h1>
    <p class="landing-intro">{page.intro}</p>
    <slot />

    {#if shownFacts.length}
      <div class="landing-facts">
        {#each shownFacts as f}
          <div class="landing-fact" style={f.color ? `--num: ${f.color}` : undefined}>
            {#if f.kicker}<span class="landing-kicker">{#if f.icon}<i class="fa-solid {f.icon}" aria-hidden="true"></i>{/if}{f.kicker}</span>{/if}
            {#if f.from}
              <span class="landing-move">
                <span class="landing-from">{f.from}<small>{f.fromYear ?? ''}</small></span>
                <i class="fa-solid fa-arrow-right-long" aria-hidden="true"></i>
                <span class="landing-fact-num">{f.value}<small>{f.toYear ?? ''}</small></span>
              </span>
            {:else}
              <span class="landing-fact-num">{f.value}</span>
            {/if}
            <!-- change pill sits beside the bar, so it never wraps under the figures -->
            {#if f.bar || f.delta}<span class="landing-bar-row">{#if f.bar}<span class="landing-bar" style="--from: {f.bar[0]}%; --to: {f.bar[1]}%" aria-hidden="true"><span></span><em></em></span>{/if}{#if f.delta}<span class="landing-delta">{f.delta}</span>{/if}</span>{/if}
            <span class="landing-fact-label">{f.label}</span>
            {#if f.source}<span class="landing-fact-src">{f.source}</span>{/if}
          </div>
        {/each}
      </div>
    {/if}
    {#if note}<p class="landing-note">{note}</p>{/if}

    <h2 class="landing-h2">What you will find here</h2>
    <ol class="landing-sections">
      {#each page.sections as s, i (s.topic)}
        <li>
          <a href="#topic={topicSlug(s.topic)}" on:click={(e) => goTo(e, s.topic)}>
            <span class="landing-sec-num">{String(i + 1).padStart(2, '0')}</span>
            <span class="landing-sec-title">{s.title} <i class="fa-solid fa-arrow-down"></i></span>
            <span class="landing-sec-text">{s.text}</span>
          </a>
        </li>
      {/each}
    </ol>

    <nav class="landing-others" aria-label="Other pages">
      <span>Other pages</span>
      {#each others as o (o.view)}
        <a href="/dashboard/{o.view}" style="--oc: {o.color}">{o.label}</a>
      {/each}
    </nav>
  </section>
{/if}

<style>
  .landing {
    --ct: color-mix(in srgb, var(--c) 82%, #000);
    padding: 56px 64px 48px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  }
  .landing-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 14px; }
  .landing-eyebrow {
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--ct);
  }
  .landing-eyebrow i { margin-right: 0.35rem; }
  .landing-method { font: inherit; font-size: 0.85rem; font-weight: 600; color: var(--ct); background: none; border: none; padding: 0; cursor: pointer; }
  .landing-method:hover, .landing-method:focus-visible { text-decoration: underline; }

  .landing-title {
    font-size: 2.4rem;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.025em;
    line-height: 1.15;
    margin: 0 0 18px;
    max-width: 980px;
  }
  .landing-intro {
    font-size: 1.05rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.75;
    margin: 0;
    max-width: 900px;
  }

  /* Key figures: same pattern as the Strategic Summary stats, numbers split by thin rules */
  .landing-facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: 32px;
    padding-top: 28px;
    border-top: 1px solid rgba(0, 0, 0, 0.12);
  }
  .landing-fact { display: flex; flex-direction: column; gap: 0.35rem; padding: 0 28px; border-left: 1px solid rgba(0, 0, 0, 0.12); }
  .landing-fact:first-child { padding-left: 0; border-left: none; }
  .landing-fact-num {
    font-size: 2.6rem;
    font-weight: 900;
    color: var(--num, var(--ct));
    letter-spacing: -0.03em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .landing-fact-label { font-size: 0.92rem; color: #1e293b; line-height: 1.5; }
  /* Start value, arrow, today's value and the change: the figure shows movement, not a single number */
  .landing-kicker { display: flex; align-items: center; gap: 0.6rem; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ct); margin-bottom: 0.5rem; }
  .landing-kicker i { flex: none; display: grid; place-items: center; width: 2.4rem; height: 2.4rem; border-radius: 50%; background: color-mix(in srgb, var(--c) 14%, #fff); font-size: 1.05rem; }
  .landing-move { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.35rem 0.7rem; }
  .landing-move small { display: block; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; color: #64748b; margin-top: 0.3rem; }
  .landing-from { font-size: 1.5rem; font-weight: 800; color: #94a3b8; line-height: 1; font-variant-numeric: tabular-nums; }
  .landing-move > i { color: var(--c); font-size: 1.1rem; align-self: center; }
  .landing-bar-row { display: flex; align-items: center; gap: 0.75rem; min-height: 1.8rem; }
  .landing-bar-row .landing-bar { flex: 1; min-width: 0; margin: 0; }
  .landing-delta { align-self: center; font-size: 0.82rem; font-weight: 800; color: #fff; background: var(--ct); border-radius: 999px; padding: 0.25rem 0.7rem; white-space: nowrap; }
  /* Bar runs from the start value to today's value when the page opens; the tick marks the start */
  .landing-bar { position: relative; display: block; height: 10px; border-radius: 999px; background: color-mix(in srgb, var(--c) 14%, #fff); margin: 0.5rem 0 0.25rem; overflow: hidden; }
  .landing-bar span { display: block; height: 100%; width: var(--to); border-radius: 999px; background: var(--num, var(--c)); animation: landing-bar-move 1.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.3s both; }
  .landing-bar em { position: absolute; top: 0; bottom: 0; left: var(--from); width: 2px; background: #0f172a; opacity: 0.55; }
  @keyframes landing-bar-move { from { width: var(--from); } to { width: var(--to); } }
  @media (prefers-reduced-motion: reduce) { .landing-bar span { animation: none; } }
  .landing-fact-src { font-size: 0.75rem; color: #64748b; }

  .landing-note { font-size: 0.8rem; color: #64748b; margin: 22px 0 0; }

  /* Section guide: numbered columns with a coloured top rule, no boxes */
  .landing-h2 {
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #64748b;
    margin: 44px 0 16px;
  }
  .landing-sections {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0 2.25rem;
  }
  .landing-sections a {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.8rem;
    row-gap: 0.25rem;
    padding: 16px 0 20px;
    border-top: 2px solid color-mix(in srgb, var(--c) 30%, transparent);
    text-decoration: none;
    color: inherit;
    transition: border-color 0.15s;
  }
  .landing-sections a:hover, .landing-sections a:focus-visible { border-top-color: var(--c); }
  .landing-sec-num {
    grid-row: span 2;
    font-size: 1.35rem;
    font-weight: 900;
    color: var(--ct);
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .landing-sec-title { font-size: 1rem; font-weight: 800; color: #0f172a; line-height: 1.3; }
  .landing-sec-title i { font-size: 0.7rem; color: var(--ct); margin-left: 0.25rem; opacity: 0; transition: opacity 0.15s; }
  .landing-sections a:hover .landing-sec-title, .landing-sections a:focus-visible .landing-sec-title { color: var(--ct); }
  .landing-sections a:hover .landing-sec-title i, .landing-sections a:focus-visible .landing-sec-title i { opacity: 1; }
  .landing-sec-text { font-size: 0.88rem; color: #475569; line-height: 1.55; }

  .landing-others {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.35rem 1.1rem;
    margin-top: 28px;
    padding-top: 16px;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    font-size: 0.85rem;
  }
  .landing-others span { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #94a3b8; }
  .landing-others a { color: #334155; font-weight: 600; text-decoration: none; }
  .landing-others a:hover, .landing-others a:focus-visible { color: var(--oc); text-decoration: underline; }

  @media (max-width: 1100px) {
    .landing-sections { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 768px) {
    .landing { padding: 28px 20px 24px; }
    .landing-title { font-size: 1.6rem; }
    .landing-facts { grid-template-columns: 1fr; gap: 18px; }
    .landing-fact { padding: 0; border-left: none; }
    .landing-sections { grid-template-columns: 1fr; }
  }
</style>
