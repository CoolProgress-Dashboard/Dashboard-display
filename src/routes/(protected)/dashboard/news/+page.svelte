<script lang="ts">
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import { onMount } from 'svelte';
  import { partnerNews, NEWS_LAST_UPDATED, type NewsItem } from '$lib/data/partner-news';
  import { supabaseBrowser } from '$lib/supabase/client';

  // Items approved on /dashboard/news/review come first, ahead of the weekly digest
  const CATEGORY_STYLE: Record<string, [string, string]> = {
    kigali: ['fa-flask', '#0891b2'], pledge: ['fa-handshake', '#7c3aed'],
    ncap: ['fa-scale-balanced', '#7c3aed'], news: ['fa-newspaper', '#0369a1']
  };
  let approved: NewsItem[] = [];
  let canReview = false;
  onMount(async () => {
    const db = supabaseBrowser as any; // news tables are not in the generated types yet
    const [cand, rev] = await Promise.all([
      db.from('news_candidates').select('*').eq('status', 'approved').order('reviewed_at', { ascending: false }),
      db.from('news_reviewers').select('email').limit(1)
    ]);
    approved = (cand.data ?? []).map((c: any) => ({
      id: c.id, section: 'headlines', icon: (CATEGORY_STYLE[c.category] ?? CATEGORY_STYLE.news)[0],
      color: (CATEGORY_STYLE[c.category] ?? CATEGORY_STYLE.news)[1], date: c.event_date ?? '',
      headline: c.headline, summary: c.summary ?? '', links: [{ label: c.source_label, url: c.source_url }]
    }));
    canReview = (rev.data ?? []).length > 0;
  });
  $: allNews = [...approved, ...partnerNews];

  // Format an ISO date (YYYY-MM-DD) as e.g. "6 Sep 2026"
  function formatNewsDate(iso: string): string {
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
</script>

<section class="news-page">
  <PageLanding view="news" note="Last updated {formatNewsDate(NEWS_LAST_UPDATED)}" />
  <div class="news-page-inner">
    {#if canReview}<p><a href="/dashboard/news/review">Review new items waiting for approval</a></p>{/if}

    <div class="news-list">
      {#each allNews as item (item.id)}
        <article class="news-item" style="--c: {item.color}">
          <span class="news-ico"><i class="fa-solid {item.icon}"></i></span>
          <div class="news-body">
            {#if item.dateLabel || item.date}
              <span class="news-date">{item.dateLabel ?? formatNewsDate(item.date)}</span>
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
    font-size: 0.72rem;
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
