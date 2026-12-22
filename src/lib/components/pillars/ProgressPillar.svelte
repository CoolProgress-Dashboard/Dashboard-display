<script lang="ts">
  import JraiaProgress from './JraiaProgress.svelte';
  import { partnerNews } from '$lib/data/partner-news';

  export let active = true;

  const recentNews = partnerNews.filter(n => n.section === 'headlines').slice(0, 3);
</script>

<!-- The landing page of the dashboard: the five pillars, how far each has moved, and recent news.
     The inverter and refrigerant charts live on the Product Efficiency and Refrigerant Transition pages. -->
<section id="view-progress" class="view-section" class:active>
  <div class="pillar-stack">
    <JraiaProgress section="cards" />

    <!-- ═══ RECENT COOLING DEVELOPMENTS (OV-25 visibility on default landing page) ═══ -->
    <div class="chapter-card revealed">
      <div class="pg-news-head">
        <div>
          <span class="pg-eyebrow" style="margin-bottom:6px;">Cool News</span>
          <h2 class="pg-section-title" style="margin-bottom:0;">Recent Cooling Developments</h2>
        </div>
        <a href="/dashboard/news" class="pg-news-all">All updates (latest CCC digest: September 2026) <i class="fa-solid fa-arrow-right"></i></a>
      </div>
      <div class="pg-news-strip">
        {#each recentNews as item (item.id)}
          <article class="pg-news-card">
            <div class="pg-news-meta">
              <i class="fa-solid {item.icon}" style="color:{item.color}"></i>
              <span>{item.dateLabel ?? item.date}</span>
            </div>
            <h3 class="pg-news-title">{item.headline}</h3>
            <p class="pg-news-summary">{item.summary}</p>
            {#if item.links.length}
              <a href={item.links[0].url} target="_blank" rel="noopener noreferrer" class="pg-news-link">
                {item.links[0].label} <i class="fa-solid fa-arrow-up-right-from-square"></i>
              </a>
            {/if}
          </article>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .pg-eyebrow {
    display: inline-block;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #15803d;
    margin-bottom: 16px;
  }
  .pg-section-title {
    font-size: 1.9rem;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.025em;
    margin: 0 0 16px;
    line-height: 1.2;
  }
  .pg-news-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.1rem; }
  .pg-news-all { font-size: 0.85rem; font-weight: 700; color: #0369a1; text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem; }
  .pg-news-all:hover { text-decoration: underline; }
  .pg-news-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
  .pg-news-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem 1rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .pg-news-meta { display: flex; align-items: center; gap: 0.4rem; font-size: 0.75rem; font-weight: 700; color: #64748b; }
  .pg-news-title { font-size: 0.92rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.35; }
  .pg-news-summary { font-size: 0.82rem; color: #475569; margin: 0; line-height: 1.45; flex: 1; }
  .pg-news-link { font-size: 0.78rem; font-weight: 700; color: #0369a1; text-decoration: none; margin-top: 0.15rem; }
  .pg-news-link:hover { text-decoration: underline; }
  @media (max-width: 900px) { .pg-news-strip { grid-template-columns: 1fr; } }
  @media (max-width: 768px) { .pg-section-title { font-size: 1.25rem; } }
</style>
