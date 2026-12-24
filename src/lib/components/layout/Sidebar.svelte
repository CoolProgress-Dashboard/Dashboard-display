<script lang="ts">
  import { page } from '$app/stores';
  import { goto, afterNavigate } from '$app/navigation';
  import { FEATURED_NEWS, NEWS_COUNT } from '$lib/data/partner-news';
  import { loadNewsTask, type NewsTask } from '$lib/services/news-role';
  import type { Country } from '$lib/services/dashboard-types';

  export let currentView: string = 'overview'; // kept for legacy compatibility
  export let countries: Country[] = [];

  // Active view comes from the URL
  // filter(Boolean) so a trailing slash (/dashboard/meps/) still marks the right item
  $: activeView = $page.url.pathname.split('/').filter(Boolean).at(-1) ?? 'progress';
  // Feedback link carries the page the user came from (FB-02)
  const FEEDBACK_SOURCES = ['progress', 'overview', 'emissions', 'meps', 'kigali', 'access', 'policy', 'news'];
  $: feedbackFrom = activeView === 'feedback'
    ? ($page.url.searchParams.get('from') ?? '')
    : (FEEDBACK_SOURCES.includes(activeView) ? activeView : '');
  $: feedbackHref = feedbackFrom ? `/dashboard/feedback?from=${encodeURIComponent(feedbackFrom)}` : '/dashboard/feedback';
  $: selectedCountry = $page.url.searchParams.get('country') ?? '';

  function handleCountryChange(e: Event) {
    const value = (e.currentTarget as HTMLSelectElement).value;
    const url = new URL($page.url);
    if (value) {
      url.searchParams.set('country', value);
    } else {
      url.searchParams.delete('country');
    }
    goto(url.toString(), { replaceState: true, noScroll: true });
  }

  // Entry for the named news reviewers only; the count is refreshed on every page change
  let newsTask: NewsTask | null = null;
  // Phones: the pane is a top bar with a menu button; it closes once the reader has picked a page or a country
  let menuOpen = false;
  let menuButton: HTMLButtonElement;
  $: selectedName = countries.find(c => c.country_code === selectedCountry)?.country_name ?? '';
  afterNavigate(() => { menuOpen = false; });
  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && menuOpen) { menuOpen = false; menuButton.focus(); }
  }
  afterNavigate(async () => { newsTask = await loadNewsTask().catch(() => null); });

  const navLinks = [
    { view: 'progress',  label: 'Progress',                 icon: 'fa-gauge-high',     color: '#15803d' },
    { view: 'overview',  label: 'Strategic Summary',       icon: 'fa-compass',         color: '#0369a1' },
    { view: 'emissions', label: '1. Emissions',             icon: 'fa-smog',           color: '#dc2626' },
    { view: 'meps',      label: '2. Product Efficiency',    icon: 'fa-bolt',           color: '#d97706' },
    { view: 'kigali',    label: '3. Refrigerant Transition',icon: 'fa-flask',          color: '#0891b2' },
    { view: 'access',    label: '4. Access & Vulnerability',icon: 'fa-people-roof',    color: '#2D7D5A' },
    { view: 'policy',    label: '5. National Plans & Commitments',  icon: 'fa-scale-balanced', color: '#7c3aed' },
  ];
</script>

<svelte:window on:keydown={onKeydown} />

<aside class="sidebar-left" class:open={menuOpen}>
  <div class="sidebar-logo">
    <div class="logo-mark">
      <i class="fa-solid fa-temperature-arrow-down"></i>
    </div>
    <div class="logo-text">COOL<span>PROGRESS</span></div>
    <button
      type="button"
      class="menu-toggle"
      aria-expanded={menuOpen}
      bind:this={menuButton}
      on:click={() => { menuOpen = !menuOpen; }}
    >
      {#if selectedName && !menuOpen}<span class="menu-country">{selectedName}</span>{/if}
      <i class="fa-solid {menuOpen ? 'fa-xmark' : 'fa-bars'}" aria-hidden="true"></i>
      {menuOpen ? 'Close' : 'Menu'}
    </button>
  </div>

  <div class="sidebar-filters">
    <label class="filter-label" for="country-filter">Country Selected</label>
    <select
      id="country-filter"
      class="filter-select"
      value={selectedCountry}
      on:change={handleCountryChange}
    >
      <option value="">All Countries</option>
      {#each countries.sort((a, b) => (a.country_name ?? '').localeCompare(b.country_name ?? '')) as country (country.country_code)}
        <option value={country.country_code}>{country.country_name}</option>
      {/each}
    </select>
  </div>

  <div class="nav-section">
    <h3>Navigation Pillars</h3>
    {#each navLinks as link}
      <a
        href="/dashboard/{link.view}"
        class="nav-btn nav-item"
        class:active={activeView === link.view}
        data-view={link.view}
        style="--nav-color: {link.color}; --nav-bg: {link.color}12"
      >
        <span class="nav-icon"><i class="fa-solid {link.icon}"></i></span>
        <span>{link.label}</span>
      </a>
    {/each}
  </div>

  <div class="nav-section nav-section-partners">
    {#if newsTask}
      <a
        href="/dashboard/news/review"
        class="nav-btn nav-item nav-item-feedback"
        class:active={activeView === 'review'}
        title={newsTask.title}
      >
        <span class="nav-icon"><i class="fa-solid fa-clipboard-check"></i></span>
        <span>{newsTask.label}</span>
        {#if newsTask.open}<span class="cnw-count">{newsTask.open}</span>{/if}
      </a>
    {/if}
    <a
      href={feedbackHref}
      class="nav-btn nav-item nav-item-feedback"
      class:active={activeView === 'feedback'}
      data-view="feedback"
    >
      <span class="nav-icon"><i class="fa-solid fa-comment-dots"></i></span>
      <span>Give Feedback</span>
    </a>
    <p class="nav-quiet">
      {#each [['mindmap', 'Mind Map'], ['sources', 'Source Book'], ['data', 'Key Data Tables']] as [view, label]}
        <a href="/dashboard/{view}" data-view={view} aria-current={activeView === view ? 'page' : undefined}>{label}</a>
      {/each}
    </p>
  </div>

  <!-- Cool News: fixed widget pinned to the bottom of the left pane; hidden on the news page itself -->
  {#if activeView !== 'news'}
    <a
      href="/dashboard/news"
      class="cool-news-widget"
      data-view="news"
      style="--fc: {FEATURED_NEWS.color}"
    >
      <div class="cnw-head">
        <span class="cnw-eyebrow"><i class="fa-solid fa-newspaper"></i> Cool News</span>
        <span class="cnw-count">{NEWS_COUNT}</span>
      </div>
      <div class="cnw-feature">
        <p class="cnw-feature-text">{FEATURED_NEWS.headline}</p>
      </div>
      <span class="cnw-all">Read all cooling news <i class="fa-solid fa-arrow-right"></i></span>
    </a>
  {/if}
</aside>

<style>
  /* The left pane reads as a pane: soft grey ground and a clear edge (21 Dec 2026) */
  .sidebar-left {
    background: #f1f5f9;
    border-right: 1px solid #cbd5e1;
  }

  /* Anchor nav links styled like the old nav buttons; always bold, heavier when selected */
  .nav-btn {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
    color: var(--nav-color, #334155);
    font-weight: 600;
  }

  /* Per-pillar active state using CSS variable set via inline style */
  .nav-btn.active {
    background: #ffffff !important;
    color: var(--nav-color, #0369a1) !important;
    font-weight: 700;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  }

  .nav-btn.active .nav-icon {
    color: var(--nav-color, #0369a1);
  }

  /* Override the global ::before bar color */
  .nav-btn.active::before {
    background: var(--nav-color, #0369a1) !important;
  }

  /* Feedback nav item */
  .nav-item-feedback {
    --nav-color: #1a6b5a;
    --nav-bg: #1a6b5a12;
  }

  /* Source Book and Key Data Tables: background pages, so plain small links in one row */
  .nav-quiet { display: flex; flex-wrap: wrap; gap: 0 1.1rem; margin: 0.25rem 0 0; padding: 0 1.5rem; font-size: 0.8rem; }
  .nav-quiet a { display: inline-flex; align-items: center; min-height: 32px; color: #475569; text-decoration: none; }
  .nav-quiet a:hover, .nav-quiet a[aria-current] { color: #1a6b5a; text-decoration: underline; text-underline-offset: 3px; }

  /* Cool News: fixed light widget pinned to the bottom of the left pane */
  .cool-news-widget {
    margin: auto 0.75rem 0.9rem;
    display: block;
    text-decoration: none;
    background: #f8fafc;
    border: 2px solid #2D7D5A;
    border-radius: 12px;
    padding: 0.9rem 1rem 0.85rem;
    transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
  }
  .cool-news-widget:hover {
    border-color: #24664a;
    box-shadow: 0 8px 22px rgba(15, 42, 71, 0.12);
    transform: translateY(-2px);
  }

  .cnw-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.6rem;
  }
  .cnw-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: #0d9488;
  }
  .cnw-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 0.3rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: #ffffff;
    background: #0d9488;
    border-radius: 9px;
  }

  .cnw-feature {
    display: flex;
    gap: 0.6rem;
    align-items: flex-start;
    margin-bottom: 0.7rem;
  }
  .cnw-feature-text {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.4;
    color: #1e293b;
    font-weight: 600;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .cnw-all {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: #0f2a47;
  }
  .cnw-all i { transition: transform 0.15s ease; }
  .cool-news-widget:hover .cnw-all i { transform: translateX(3px); }

  .menu-toggle { display: none; }

  /* Phones and small tablets: top bar, opened to the full pane by the menu button */
  @media (max-width: 900px) {
    .sidebar-left { height: 56px; overflow: hidden; position: static; border-right: 0; }
    .sidebar-left:not(.open) > :not(.sidebar-logo) { display: none; }
    .sidebar-left.open { position: fixed; inset: 0; height: 100dvh; overflow-y: auto; z-index: 100; }
    .sidebar-logo { height: 56px; flex-shrink: 0; padding: 0 1rem; position: sticky; top: 0; z-index: 1; }
    .logo-mark { width: 32px; height: 32px; border-radius: 9px; }
    .menu-toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      min-width: 0;
      min-height: 44px;
      margin-left: auto;
      padding: 0 0.25rem;
      border: 0;
      background: none;
      font: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      color: #0f172a;
      cursor: pointer;
    }
    .menu-country {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 6.5rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: #1a6b5a;
    }
    .filter-select { font-size: 1rem; min-height: 44px; }
    .nav-btn, .nav-quiet a { min-height: 44px; }
  }
</style>
