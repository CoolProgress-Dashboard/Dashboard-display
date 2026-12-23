<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { onMount } from 'svelte';
  import { partnerNews, NEWS_LAST_UPDATED, type NewsItem } from '$lib/data/partner-news';
  import { supabaseBrowser } from '$lib/supabase/client';
  import { AUDIENCES, audiencesOf } from '$lib/data/news-lens.js';

  // Items approved on /dashboard/news/review come first, ahead of the weekly digest
  const CATEGORY_STYLE: Record<string, [string, string]> = {
    kigali: ['fa-flask', '#0891b2'], pledge: ['fa-handshake', '#7c3aed'],
    ncap: ['fa-scale-balanced', '#7c3aed'], news: ['fa-newspaper', '#0369a1']
  };
  let approved: NewsItem[] = [];
  let canReview = false;
  let lastUpdated = NEWS_LAST_UPDATED;
  onMount(async () => {
    const db = supabaseBrowser as any; // news tables are not in the generated types yet
    const [cand, rev] = await Promise.all([
      db.from('news_candidates').select('*').eq('status', 'approved').order('event_date', { ascending: false, nullsFirst: false }),
      db.from('news_reviewers').select('email').limit(1)
    ]);
    approved = (cand.data ?? []).map((c: any) => ({
      id: c.id, section: 'headlines', icon: (CATEGORY_STYLE[c.category] ?? CATEGORY_STYLE.news)[0],
      color: (CATEGORY_STYLE[c.category] ?? CATEGORY_STYLE.news)[1], date: c.event_date ?? '',
      headline: c.headline, summary: c.summary ?? '', links: [{ label: c.source_label, url: c.source_url }],
      needle: c.score >= 7 ? (c.score_reason ?? '') : undefined, changesSite: !!c.site_update
    }));
    canReview = (rev.data ?? []).length > 0;
    lastUpdated = [lastUpdated, ...(cand.data ?? []).map((c: any) => (c.reviewed_at ?? '').slice(0, 10))].sort().pop()!;
  });
  $: allNews = [...approved, ...partnerNews].map((i) => ({
    ...i, who: i.needle ? audiencesOf(`${i.headline} ${i.summary} ${i.needle}`, i.changesSite) : []
  }));

  // "Moves the needle": decisions, laws, plans, money and market changes, then by who they matter to
  let needleOnly = false;
  let who = '';
  $: needle = allNews.filter((i) => i.needle);
  $: shown = !needleOnly ? allNews : needle.filter((i) => !who || i.who.some((w) => w === who));
  const labelsOf = (keys: string[]) => AUDIENCES.filter((a) => keys.includes(a.key)).map((a) => a.label).join(', ');

  // Format an ISO date (YYYY-MM-DD) as e.g. "6 Sep 2026"
  function formatNewsDate(iso: string): string {
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
</script>

<section class="news-page">
  <PageLanding view="news" note="Last updated {formatNewsDate(lastUpdated)}" />
  <div class="news-page-inner">
    {#if canReview}<p><a href="/dashboard/news/review">Review new items waiting for approval</a></p>{/if}

    <div class="news-filter" role="group" aria-label="Which news to show">
      <button type="button" class="chart-pill" class:active={!needleOnly} aria-pressed={!needleOnly} on:click={() => { needleOnly = false; who = ''; }}>All news ({allNews.length})</button>
      <button type="button" class="chart-pill" class:active={needleOnly} aria-pressed={needleOnly} on:click={() => (needleOnly = true)}>Moves the needle ({needle.length})</button>
    </div>
    {#if needleOnly}
      <p class="news-rule">Decisions, laws, plans, money and market changes that bring sustainable cooling closer. Heat records, studies and opinion pieces stay in “All news”.</p>
      <div class="news-filter" role="group" aria-label="Who the news matters to">
        <span class="news-filter-label">Matters to:</span>
        <button type="button" class="chart-pill" class:active={!who} aria-pressed={!who} on:click={() => (who = '')}>Everyone</button>
        {#each AUDIENCES as a (a.key)}
          {@const n = needle.filter((i) => i.who.includes(a.key)).length}
          <button type="button" class="chart-pill" class:active={who === a.key} aria-pressed={who === a.key} disabled={!n} on:click={() => (who = a.key)}>{a.label} ({n})</button>
        {/each}
      </div>
    {/if}

    <div class="news-list">
      {#each shown as item (item.id)}
        <article class="news-item" style="--c: {item.color}">
          <span class="news-ico"><i class="fa-solid {item.icon}"></i></span>
          <div class="news-body">
            {#if item.dateLabel || item.date || item.needle}
              <span class="news-date">{item.dateLabel ?? formatNewsDate(item.date)}{#if item.needle && !needleOnly}<span class="news-tag">Moves the needle</span>{/if}</span>
            {/if}
            {#if item.links.length === 1}
              <a class="news-headline" href={item.links[0].url} target="_blank" rel="noopener noreferrer"
                >{item.headline} <span class="news-src">| {item.links[0].label}</span></a>
            {:else}
              <h3 class="news-headline news-headline-static">
                {item.headline}
                <span class="news-src">| {#each item.links as link, i}<a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer">{link.label}</a>{#if i < item.links.length - 1} · {/if}{/each}</span>
              </h3>
            {/if}
            {#if item.summary}
              <p class="news-summary">{item.summary}</p>
            {/if}
            {#if needleOnly && item.needle}
              <p class="news-summary news-why"><strong>Why it matters:</strong> {item.needle}</p>
              {#if item.who.length}<p class="news-who">Matters to: {labelsOf(item.who)}</p>{/if}
            {/if}
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>

<style>
  .news-page { padding: 0 24px; } /* same edges as the pillar pages */
  @media (max-width: 768px) { .news-page { padding: 0; } }
  .news-page-inner { padding: 24px 64px 48px; }
  @media (max-width: 768px) { .news-page-inner { padding: 16px 20px 32px; } }

  .news-filter { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; }
  .news-filter button:disabled { opacity: 0.5; cursor: default; }
  .news-filter-label { font-size: 0.82rem; font-weight: 600; color: #475569; }
  .news-rule { margin: 0 0 12px; font-size: 0.95rem; color: #475569; line-height: 1.55; }
  .news-tag { color: #15803d; margin-left: 0.8rem; }
  .news-why { margin-top: 0.4rem; color: #334155; }
  .news-who { margin: 0.4rem 0 0; font-size: 0.82rem; color: #64748b; }

  /* Editorial single feed: hairline between items, no boxes, no color bars */
  .news-list { display: flex; flex-direction: column; }
  .news-item {
    display: flex;
    align-items: flex-start;
    gap: 1.25rem;
    padding: 1.5rem 0;
    border-bottom: 1px solid #e9edf2;
  }
  .news-item:last-child { border-bottom: none; }

  /* Icons carry the only colour on the page */
  .news-ico {
    flex-shrink: 0;
    width: 2.6rem;
    text-align: center;
    font-size: 1.45rem;
    color: var(--c, #1e3a5f);
    padding-top: 0.15rem;
  }

  .news-body { flex: 1 1 auto; min-width: 0; }
  .news-date {
    display: block;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: #64748b;
    margin-bottom: 0.3rem;
  }
  .news-headline {
    display: block;
    font-size: 1.15rem;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.32;
    letter-spacing: -0.2px;
    margin: 0 0 0.45rem;
    text-decoration: none;
  }
  a.news-headline:hover { text-decoration: underline; text-underline-offset: 3px; }
  .news-headline-static { cursor: default; }

  /* Source outlet appended to the headline, e.g. "… | Carbon Brief" */
  .news-src {
    font-weight: 600;
    color: #64748b;
  }
  .news-headline-static .news-src a {
    color: #64748b;
    text-decoration: none;
  }
  .news-headline-static .news-src a:hover {
    color: #0f172a;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .news-summary {
    font-size: 0.98rem;
    color: #475569;
    line-height: 1.62;
    margin: 0;
  }

  @media (max-width: 600px) {
    .news-ico { display: none; }
  }
</style>
