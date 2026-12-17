<!--
  HomeLanding.svelte (OV-24 landing page + OV-25 recent events, Noah/CCC 9 Nov 2026)
  The front door: what CoolProgress is, then two ways in. Read the Strategic Summary,
  or go straight to a pillar page and one of its topics. Recent events come from the
  Cool News feed (partner-news.ts), so the box stays current when that feed is refreshed.
-->
<script lang="ts">
  import { SUMMARY_PAGE, PROGRESS_PAGE, PILLAR_PAGES, topicHref, type SitePage } from '$lib/data/site-map';
  import { partnerNews, NEWS_LAST_UPDATED, SECTION_META } from '$lib/data/partner-news';

  export let active = true;
  // Embedded at the top of the Progress page (Manuel, 17 Dec: no separate Home page)
  export let embedded = false;
  // false = pillar cards and recent events only (the Progress page has its own hero)
  export let hero = true;

  // Recent events: newest first, highlights and upcoming events only, three items
  const recent = [...partnerNews]
    .filter(n => n.section === 'headlines' || n.section === 'events')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const fmtDate = (iso: string) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const pages: SitePage[] = PILLAR_PAGES;
</script>

<svelte:element this={embedded ? 'div' : 'section'} id="view-home" class={embedded ? 'home-embedded' : 'view-section'} class:active>
  <div class="home">

    <!-- 1 · What CoolProgress is -->
    {#if hero}
    <header class="home-hero">
      <span class="home-eyebrow">Welcome to CoolProgress</span>
      <h1>Tracking how the world is cutting the climate impact of cooling, and where it still falls short.</h1>
      <p class="home-lead">
        Cooling keeps people safe as the world heats up, but air conditioners and fridges use a lot of electricity and leak
        refrigerants that warm the planet. CoolProgress brings together public data on emissions, efficient products,
        refrigerants, access to cooling and national plans, so anyone can see what is changing, country by country.
      </p>
      <div class="home-ways">
        <a class="home-way home-way-primary" href="/dashboard/{SUMMARY_PAGE.view}">
          <i class="fa-solid {SUMMARY_PAGE.icon}"></i>
          <span>
            <strong>Start with the Strategic Summary</strong>
            <small>{SUMMARY_PAGE.question}</small>
          </span>
          <i class="fa-solid fa-arrow-right home-way-arrow"></i>
        </a>
        <a class="home-way" href={embedded ? '#topic=inverter-share' : '/dashboard/' + PROGRESS_PAGE.view} style="--c: {PROGRESS_PAGE.color}">
          <i class="fa-solid {PROGRESS_PAGE.icon}"></i>
          <span>
            <strong>{embedded ? 'See the progress below' : 'See the progress'}</strong>
            <small>{PROGRESS_PAGE.question}</small>
          </span>
          <i class="fa-solid fa-arrow-right home-way-arrow"></i>
        </a>
      </div>
    </header>
    {/if}

    <div class="home-grid">
      <!-- 2 · Pillars and their topics -->
      <div class="home-pillars">
        <h2 class="home-h2" data-topic={embedded ? 'Explore the dashboard' : undefined}>{hero ? 'Or go straight to a topic' : 'Explore the dashboard'}</h2>
        <p class="home-sub">Five pillars, each answering one question. Pick a pillar, or jump straight to a topic inside it.</p>
        <ol class="home-cards">
          {#each pages as p, i (p.view)}
            <li class="home-card" style="--c: {p.color}">
              <a class="home-card-head" href="/dashboard/{p.view}">
                <span class="home-card-icon"><i class="fa-solid {p.icon}"></i></span>
                <span class="home-card-title"><span class="home-card-num">{i + 1}</span>{p.label}</span>
                <i class="fa-solid fa-arrow-right home-card-arrow"></i>
              </a>
              <p class="home-card-q">{p.question}</p>
              {#if p.topics.length}
                <ul class="home-topics">
                  {#each p.topics as t}
                    <li><a href={topicHref(p.view, t)}>{t}</a></li>
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ol>
      </div>

      <!-- 3 · Recent events (OV-25) -->
      <aside class="home-events" aria-labelledby="home-events-title">
        <h2 class="home-h2" id="home-events-title"><i class="fa-solid fa-calendar-day"></i> Recent events</h2>
        <ul>
          {#each recent as n (n.id)}
            <li style="--c: {n.color}">
              <span class="home-ev-meta">
                <i class="fa-solid {n.icon}"></i>
                {SECTION_META[n.section].label} · {n.dateLabel ?? fmtDate(n.date)}
              </span>
              <strong>{n.headline}</strong>
              {#if n.links[0]}
                <a href={n.links[0].url} target="_blank" rel="noopener">{n.links[0].label} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
              {/if}
            </li>
          {/each}
        </ul>
        <a class="home-events-all" href="/dashboard/news">All cooling news <i class="fa-solid fa-arrow-right"></i></a>
        <p class="home-events-note">From the Clean Cooling Collaborative weekly digest, last updated {fmtDate(NEWS_LAST_UPDATED)}.</p>
      </aside>
    </div>
  </div>
</svelte:element>

<style>
  .home { max-width: 1240px; margin: 0 auto; }

  .home-hero {
    background: linear-gradient(135deg, #0c2a43 0%, #0f3b5c 60%, #115e59 100%);
    color: #f8fafc;
    border-radius: 16px;
    padding: 2.5rem 2.75rem 2.25rem;
    margin-bottom: 1.75rem;
  }
  .home-eyebrow {
    display: inline-block;
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #7dd3fc;
    margin-bottom: 0.9rem;
  }
  .home-hero h1 {
    font-size: 2.1rem;
    font-weight: 900;
    line-height: 1.18;
    letter-spacing: -0.025em;
    margin: 0 0 1rem;
    max-width: 880px;
    color: #f8fafc;
  }
  .home-lead { font-size: 1.02rem; line-height: 1.65; color: #cbd5e1; max-width: 820px; margin: 0 0 1.6rem; }

  .home-ways { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; max-width: 900px; }
  .home-way {
    --c: #38bdf8;
    display: flex;
    align-items: center;
    gap: 0.9rem;
    padding: 1rem 1.15rem;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.16);
    color: #f8fafc;
    text-decoration: none;
    transition: background 0.15s, border-color 0.15s, transform 0.15s;
  }
  .home-way:hover, .home-way:focus-visible { background: rgba(255, 255, 255, 0.13); border-color: rgba(255, 255, 255, 0.4); transform: translateY(-1px); }
  .home-way > i:first-child { font-size: 1.3rem; color: #7dd3fc; width: 1.5rem; text-align: center; }
  .home-way-primary { background: #f8fafc; color: #0f172a; border-color: #f8fafc; }
  .home-way-primary:hover, .home-way-primary:focus-visible { background: #fff; border-color: #fff; }
  .home-way-primary > i:first-child { color: #0369a1; }
  .home-way span { display: flex; flex-direction: column; gap: 0.15rem; flex: 1; }
  .home-way strong { font-size: 1rem; font-weight: 800; }
  .home-way small { font-size: 0.8rem; line-height: 1.4; opacity: 0.8; }
  .home-way-arrow { opacity: 0.7; }

  .home-grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 2rem; align-items: start; }

  .home-h2 { font-size: 1.3rem; font-weight: 900; color: #0f172a; letter-spacing: -0.02em; margin: 0 0 0.35rem; display: flex; align-items: center; gap: 0.5rem; }
  .home-h2 i { color: #0369a1; font-size: 1rem; }
  .home-sub { font-size: 0.92rem; color: #475569; margin: 0 0 1rem; }

  .home-cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; }
  .home-card {
    background: #fff;
    border: 1px solid #e2e8f0;
    border-top: 3px solid var(--c);
    border-radius: 12px;
    padding: 1rem 1.1rem 1.05rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .home-card-head { display: flex; align-items: center; gap: 0.65rem; text-decoration: none; color: #0f172a; }
  .home-card-head:hover .home-card-title, .home-card-head:focus-visible .home-card-title { color: var(--c); }
  .home-card-icon {
    width: 2.1rem; height: 2.1rem; flex-shrink: 0; border-radius: 9px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--c) 12%, #fff); color: var(--c); font-size: 0.95rem;
  }
  .home-card-title { flex: 1; font-size: 1.02rem; font-weight: 800; display: flex; align-items: baseline; gap: 0.4rem; transition: color 0.15s; }
  .home-card-num { font-size: 0.78rem; font-weight: 800; color: var(--c); }
  .home-card-arrow { color: #94a3b8; font-size: 0.8rem; }
  .home-card-q { font-size: 0.86rem; color: #334155; line-height: 1.5; margin: 0; }
  .home-topics { list-style: none; margin: 0.15rem 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .home-topics a {
    display: inline-block; font-size: 0.76rem; font-weight: 600; color: #334155; text-decoration: none;
    border: 1px solid #e2e8f0; border-radius: 999px; padding: 0.2rem 0.65rem; background: #f8fafc;
    transition: border-color 0.15s, color 0.15s;
  }
  .home-topics a:hover, .home-topics a:focus-visible { border-color: var(--c); color: var(--c); }

  .home-events { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.1rem 1.15rem; position: sticky; top: 4rem; }
  .home-events ul { list-style: none; margin: 0.6rem 0 0.75rem; padding: 0; display: flex; flex-direction: column; gap: 0.85rem; }
  .home-events li { display: flex; flex-direction: column; gap: 0.2rem; padding-left: 0.7rem; border-left: 3px solid var(--c); }
  .home-ev-meta { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; }
  .home-ev-meta i { color: var(--c); margin-right: 0.2rem; }
  .home-events strong { font-size: 0.88rem; color: #0f172a; line-height: 1.4; }
  .home-events li a { font-size: 0.78rem; color: #0369a1; text-decoration: none; font-weight: 600; }
  .home-events li a:hover { text-decoration: underline; }
  .home-events-all { font-size: 0.82rem; font-weight: 700; color: #0369a1; text-decoration: none; }
  .home-events-all:hover { text-decoration: underline; }
  .home-events-note { font-size: 0.72rem; color: #94a3b8; margin: 0.5rem 0 0; }

  @media (max-width: 1100px) {
    .home-grid { grid-template-columns: 1fr; }
    .home-events { position: static; }
  }
  @media (max-width: 760px) {
    .home-hero { padding: 1.6rem 1.25rem; }
    .home-hero h1 { font-size: 1.5rem; }
    .home-ways, .home-cards { grid-template-columns: 1fr; }
  }
</style>
