<script lang="ts">
  import { page } from '$app/stores';
  import { goto, afterNavigate } from '$app/navigation';
  import { onMount } from 'svelte';
  import '$lib/styles/dashboard.css';
  import Sidebar from '$lib/components/layout/Sidebar.svelte';
  import Header from '$lib/components/layout/Header.svelte';
  import PageTopics from '$lib/components/layout/PageTopics.svelte';
  import BreakingNewsRibbon from '$lib/components/layout/BreakingNewsRibbon.svelte';
  import '$lib/components/cooldown/cool-theme.css';
  import DesignSwitch from '$lib/components/cooldown/DesignSwitch.svelte';
  import StoryThread from '$lib/components/cooldown/StoryThread.svelte';
  import { newDesign } from '$lib/stores/design';
  import { PillarModal } from '$lib/components/shared';
  import { VIEW_META } from '$lib/components/shared/config';
  import { pillarModalOpen } from '$lib/stores/ui';
  import type { LayoutData } from './$types';

  export let data: LayoutData;

  // Derive active view from URL: /dashboard/emissions -> 'emissions'.
  // filter(Boolean) keeps a trailing slash (/dashboard/meps/) from breaking it.
  $: currentView = $page.url.pathname.split('/').filter(Boolean).at(-1) ?? 'progress';

  // Views that render their own heading. The shared Header (and its h1) is
  // only rendered for views not listed here and with a VIEW_META entry.
  const PILLAR_VIEWS = ['progress', 'overview', 'emissions', 'meps', 'kigali', 'access', 'policy', 'news', 'feedback'];

  // Browser tab title per view
  const VIEW_TITLES: Record<string, string> = {
    progress: 'Progress',
    overview: 'Strategic Summary',
    emissions: 'Emissions',
    meps: 'Product Efficiency',
    kigali: 'Refrigerant Transition',
    access: 'Access & Vulnerability',
    policy: 'National Plans & Commitments',
    news: 'Cool News',
    review: 'Cool News review',
    feedback: 'Give Feedback',
    sources: 'Source Book',
    data: 'Key Data Tables',
    mindmap: 'Mind Map',
  };
  $: pageTitle = VIEW_TITLES[currentView] ? `${VIEW_TITLES[currentView]} | CoolProgress` : 'CoolProgress: Global Cooling Dashboard';

  // Accent colour of the current page for the "On this page" bar
  const PAGE_COLORS: Record<string, string> = {
    overview: '#0369a1', progress: '#15803d', emissions: '#dc2626', meps: '#d97706',
    kigali: '#0891b2', access: '#2D7D5A', policy: '#7c3aed',
  };
  $: pageColor = PAGE_COLORS[currentView] ?? '#0369a1';
  $: viewMeta = VIEW_META[currentView];
  $: headerVisible = !PILLAR_VIEWS.includes(currentView) && !!viewMeta;

  // Pages scroll inside .main-content, which SvelteKit does not reset: start every page at the top.
  // Links to a section (#topic=...) and country changes on the same page keep their position.
  let mainContent: HTMLElement;
  afterNavigate(({ from, to, type }) => {
    const samePage = from?.url?.pathname === to?.url.pathname; // from.url is null on the first load, despite its type
    if (to?.url.hash || (samePage && type !== 'link')) return;
    mainContent.scrollTop = 0;
  });

  onMount(() => {
    (window as any).__dashboardSetCountry = (code: string) => {
      const url = new URL(window.location.href);
      url.searchParams.set('country', code);
      goto(url.pathname + url.search, { replaceState: true, noScroll: true });
    };

    (window as any).__dashboardClearCountry = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('country');
      goto(url.pathname + url.search, { replaceState: true, noScroll: true });
    };

    return () => {
      delete (window as any).__dashboardSetCountry;
      delete (window as any).__dashboardClearCountry;
    };
  });
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <link
    rel="stylesheet"
    href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
  />
  {#if $newDesign}
    <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;600;700;800&display=swap" rel="stylesheet">
  {/if}
</svelte:head>

<div class="dashboard-body" class:cool={$newDesign} id={$newDesign ? 'cool' : undefined} data-view={$newDesign ? currentView : undefined}>
  <div id="status" style="display:none"></div>

  <div class="main-container">
    <Sidebar {currentView} countries={data?.countries ?? []} />

    <main class="main-content" bind:this={mainContent}>
      <BreakingNewsRibbon />
      <PageTopics color={pageColor} />
      {#if headerVisible && viewMeta}
        <Header
          headline={viewMeta.headline}
          subhead={viewMeta.subhead}
          methodology={viewMeta.methodology ?? ''}
          sources={viewMeta.sources}
          visible={headerVisible}
          showPillarInfo={false}
          onPillarInfoClick={() => pillarModalOpen.set(true)}
        />
      {/if}
      {#if $newDesign}<StoryThread view={currentView} part="top" />{/if}
      <slot />
      {#if $newDesign}<StoryThread view={currentView} part="end" />{/if}
    </main>
  </div>

  <DesignSwitch />

  <div class="tooltip" id="tooltip"></div>

  <PillarModal
    {currentView}
    visible={$pillarModalOpen}
    onClose={() => pillarModalOpen.set(false)}
  />
</div>
