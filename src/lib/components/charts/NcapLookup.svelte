<script context="module" lang="ts">
  // PO-27 / PO-28: one place that decides how an `ncap` row is classified, so
  // the NCAP map (PolicyPillar), its legend and this lookup always agree.
  //
  // Preferred inputs are the proposed columns plan_type / plan_status
  // (sql/ncap_links_equivalents.sql). Until they exist, the category is derived
  // from today's columns only: `year` (adoption year) and `policy_available_pdf`
  // (free text: "Yes", "No", "Under development", "No, integrates ...").
  // Nothing is invented: rows that fit no rule are "to be confirmed".
  import type { NcapRecord } from '$lib/services/dashboard-types';

  export type NcapCategory = 'ncap' | 'development' | 'equivalent' | 'integrated' | 'unconfirmed';

  export const NCAP_COLORS = {
    ncap: '#6BADA0',
    development: '#A0D0CA',
    equivalent: '#5A8FC2',
    none: '#b8c0cc'
  } as const;

  export const NCAP_LABELS: Record<NcapCategory, string> = {
    ncap: 'National Cooling Action Plan',
    development: 'NCAP in development',
    equivalent: 'Equivalent cooling plan',
    integrated: 'No dedicated plan; cooling covered in broader strategies',
    unconfirmed: 'Listed, status to be confirmed'
  };

  export function ncapCategoryOf(r: Partial<NcapRecord> | null | undefined): NcapCategory | null {
    if (!r) return null;
    const type = (r.plan_type ?? '').trim().toLowerCase();
    const status = (r.plan_status ?? '').trim().toLowerCase();
    const pdf = (r.policy_available_pdf ?? '').trim().toLowerCase();

    if (status === 'none') return null;
    if (type === 'equivalent') return 'equivalent';
    if (status) {
      if (status.includes('develop') || status.includes('draft')) return 'development';
      if (status.includes('integrat')) return 'integrated';
      if (status.includes('adopt') || status.includes('publish')) return 'ncap';
    }
    if (pdf.startsWith('under development')) return 'development';
    if (r.year != null) return 'ncap';
    if (pdf.startsWith('no,')) return 'integrated';
    return 'unconfirmed';
  }

  /** Map fill for a country on the NCAP tab (grey when no plan is on record). */
  export function ncapFill(r: Partial<NcapRecord> | null | undefined): string {
    const cat = ncapCategoryOf(r);
    if (cat === 'ncap') return NCAP_COLORS.ncap;
    if (cat === 'development') return NCAP_COLORS.development;
    if (cat === 'equivalent') return NCAP_COLORS.equivalent;
    return NCAP_COLORS.none;
  }

  export const isHttpUrl = (s?: string | null): s is string => !!s && /^https?:\/\//i.test(s.trim());
</script>

<script lang="ts">
  // PO-28: NCAP search engine, styled like the MEPS lookup on the Product
  // Efficiency page. Type a country name or ISO code, narrow by status, read the
  // plan card. A click on the policy map sets ?country=XXX in the URL (see
  // __dashboardSetCountry in the dashboard layout); this component follows it.
  import { page } from '$app/stores';

  export let ncap: NcapRecord[] = [];
  export let countries: { country_code: string; country_name: string; region?: string | null }[] = [];

  type Filter = 'all' | 'ncap' | 'development' | 'equivalent' | 'integrated';
  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All countries' },
    { key: 'ncap', label: 'Adopted' },
    { key: 'development', label: 'In development' },
    { key: 'equivalent', label: 'Equivalent' },
    { key: 'integrated', label: 'Integrated' }
  ];

  const uid = `ncap-${Math.random().toString(36).slice(2, 8)}`;
  const listId = `${uid}-list`;

  const colorOf = (cat: NcapCategory | null) =>
    cat === 'ncap' ? NCAP_COLORS.ncap
    : cat === 'development' ? NCAP_COLORS.development
    : cat === 'equivalent' ? NCAP_COLORS.equivalent
    : NCAP_COLORS.none;
  // Integrated and unconfirmed are grey on the map; a slightly darker grey keeps them visible on white
  const swatchOf = (cat: NcapCategory | null) =>
    cat === 'integrated' || cat === 'unconfirmed' ? '#cbd5e1' : colorOf(cat);

  let selectedCode = 'IND';
  let query = '';
  let open = false;
  let activeIndex = 0;
  let filter: Filter = 'all';

  // All countries are searchable, so a user can also confirm that a country has
  // no plan on record. NCAP rows not in `countries` are added from the NCAP table.
  $: byCode = new Map(ncap.filter(n => n.country_code).map(n => [n.country_code, n] as [string, NcapRecord]));
  $: regionOf = new Map(countries.filter(c => c.country_code).map(c => [c.country_code, c.region ?? null] as [string, string | null]));
  $: options = [...new Map([
    ...countries.filter(c => c.country_code && c.country_name).map(c => [c.country_code, c.country_name] as [string, string]),
    ...ncap.filter(n => n.country_code && n.country_name).map(n => [n.country_code, n.country_name] as [string, string])
  ]).entries()]
    .map(([code, name]) => ({ code, name, cat: ncapCategoryOf(byCode.get(code)) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  $: counts = Object.fromEntries(
    FILTERS.map(f => [f.key, f.key === 'all' ? options.length : options.filter(o => o.cat === f.key).length])
  ) as Record<Filter, number>;
  $: pool = filter === 'all' ? options : options.filter(o => o.cat === filter);

  // Suggestions: exact ISO code first, then names starting with the query,
  // then a word starting with it, then names containing it
  $: q = query.trim().toLowerCase();
  $: suggestions = (q
    ? pool
        .map(o => {
          const n = o.name.toLowerCase();
          const rank = o.code.toLowerCase() === q ? 0
            : n.startsWith(q) ? 1
            : n.split(/[\s(,-]+/).some(w => w.startsWith(q)) ? 2
            : n.includes(q) ? 3 : 9;
          return { o, rank };
        })
        .filter(x => x.rank < 9)
        .sort((a, b) => a.rank - b.rank || a.o.name.localeCompare(b.o.name))
        .map(x => x.o)
    : pool
  ).slice(0, 10);
  $: if (activeIndex >= suggestions.length) activeIndex = Math.max(0, suggestions.length - 1);

  // Follow map clicks and the sidebar country picker (both set ?country=XXX).
  // Re-checked when options load, so a deep link works before data arrives.
  // Must stay ABOVE `$: selected`: Svelte runs independent reactive statements in
  // source order, so a selectedCode change made later in the same tick is not seen.
  let lastUrlCode: string | null = null;
  $: urlCode = $page.url.searchParams.get('country');
  $: followUrl(urlCode, options);
  function followUrl(code: string | null, opts: typeof options) {
    if (!code || code === lastUrlCode || !opts.some(o => o.code === code)) return;
    lastUrlCode = code;
    select(code);
  }

  $: selected = options.find(o => o.code === selectedCode);
  $: record = selected ? byCode.get(selected.code) : undefined;
  $: category = ncapCategoryOf(record);

  function select(code: string) {
    if (!options.some(x => x.code === code)) return;
    selectedCode = code;
    query = '';
    open = false;
    activeIndex = 0;
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { open = true; return; }
      activeIndex = suggestions.length ? (activeIndex + 1) % suggestions.length : 0;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { open = true; return; }
      activeIndex = suggestions.length ? (activeIndex - 1 + suggestions.length) % suggestions.length : 0;
    } else if (e.key === 'Enter') {
      if (open && suggestions[activeIndex]) {
        e.preventDefault();
        select(suggestions[activeIndex].code);
      }
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); open = false; }
      else if (query) { e.preventDefault(); query = ''; }
    }
  }

  function setFilter(f: Filter) {
    filter = f;
    activeIndex = 0;
  }

  // Free-text note held in policy_available_pdf for "No, integrated into ..." rows
  $: integratedNote = category === 'integrated'
    ? (record?.policy_available_pdf ?? '').replace(/^no,\s*/i, '').replace(/\s+/g, ' ').trim()
    : '';

  $: hasDoc = isHttpUrl(record?.document_url);
  $: hasSource = isHttpUrl(record?.source_url);
  // Only the plan document itself is linked; news and partner pages are named, not linked
  $: planHref = hasDoc ? (record?.document_url ?? '').trim() : '';

  // What today's data says about the document when no URL is stored yet
  $: docNote = (() => {
    if (!record || hasDoc) return '';
    const pdf = (record.policy_available_pdf ?? '').trim().toLowerCase();
    if (pdf === 'yes') return 'A public document exists; its link is not yet in our database.';
    if (pdf.startsWith('presentation')) return 'Only a presentation of the plan is publicly available.';
    if (pdf === 'no' && category === 'ncap') return 'No public document of the plan has been found yet.';
    return '';
  })();

  $: verified = (() => {
    const v = record?.verified_on;
    if (!v) return '';
    const d = new Date(v);
    return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  })();

  $: yearLabel = record?.year ? `${category === 'development' ? 'expected' : 'adopted'} ${record.year}` : '';

  $: cprSearch = selected
    ? `https://app.climatepolicyradar.org/search?q=${encodeURIComponent(`${selected.name} cooling action plan`)}`
    : '';

  // Neighbours: other countries in the same region with a plan shown on the map
  $: region = selected ? regionOf.get(selected.code) ?? null : null;
  $: neighbours = region
    ? options
        .filter(o => o.code !== selected?.code && regionOf.get(o.code) === region
          && (o.cat === 'ncap' || o.cat === 'development' || o.cat === 'equivalent'))
        .slice(0, 12)
    : [];

  // Browse list for the chosen status
  $: browse = filter === 'all' ? [] : pool;
  $: filterLabel = FILTERS.find(f => f.key === filter)?.label ?? '';
</script>

<div class="nl-card">
  <div class="nl-head">
    <div class="nl-title"><i class="fa-solid fa-magnifying-glass"></i> Look up a country's cooling plan</div>
    <p class="nl-howto">Type a country name or its three letter ISO code, or click a country on the map above. Use the arrow keys and Enter to pick from the list, and the status buttons to narrow it.</p>
  </div>

  <div class="nl-controls">
    <div class="nl-field">
      <label for="{uid}-input">Country</label>
      <div class="nl-combo">
        <input
          id="{uid}-input"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={listId}
          aria-activedescendant={open && suggestions[activeIndex] ? `${uid}-opt-${suggestions[activeIndex].code}` : undefined}
          placeholder={selected ? `${selected.name}: type to search another country` : 'Country name or ISO code'}
          autocomplete="off"
          spellcheck="false"
          bind:value={query}
          on:input={() => { open = true; activeIndex = 0; }}
          on:focus={() => (open = true)}
          on:blur={() => setTimeout(() => (open = false), 120)}
          on:keydown={onKeydown}
        />
        {#if open && suggestions.length > 0}
          <ul class="nl-list" id={listId} role="listbox" aria-label="Matching countries">
            {#each suggestions as s, i (s.code)}
              <li
                id="{uid}-opt-{s.code}"
                role="option"
                aria-selected={i === activeIndex}
                class:active={i === activeIndex}
                on:mousedown|preventDefault={() => select(s.code)}
                on:mouseenter={() => (activeIndex = i)}
              >
                <span class="nl-dot" style="background: {swatchOf(s.cat)};"></span>
                <span class="nl-opt-name">{s.name}</span>
                <span class="nl-opt-code">{s.code}</span>
              </li>
            {/each}
          </ul>
        {:else if open && q}
          <div class="nl-list nl-list-empty" id={listId} role="status">No country matches "{query}"{filter !== 'all' ? ' with this status' : ''}.</div>
        {/if}
      </div>
    </div>
  </div>

  <div class="nl-filters" role="group" aria-label="Filter countries by plan status">
    {#each FILTERS as f (f.key)}
      <button type="button" class="nl-filter" class:on={filter === f.key} aria-pressed={filter === f.key} on:click={() => setFilter(f.key)}>
        {#if f.key !== 'all'}<span class="nl-dot" style="background: {swatchOf(f.key)};"></span>{/if}
        {f.label} <span class="nl-count">{counts[f.key] ?? 0}</span>
      </button>
    {/each}
  </div>

  {#if ncap.length === 0}
    <p class="nl-empty">Loading plan data…</p>
  {:else if selected}
    <div class="nl-result" aria-live="polite">
      <div class="nl-country">{selected.name} <span class="nl-iso">{selected.code}</span></div>
      {#if category}
        <div class="nl-status">
          <span class="nl-dot" style="background: {swatchOf(category)};"></span>
          {NCAP_LABELS[category]}
          {#if yearLabel}<span class="nl-year">{yearLabel}</span>{/if}
        </div>
        {#if record?.plan_name}<div class="nl-plan">{record.plan_name}</div>{/if}
        {#if integratedNote}<p class="nl-note">{integratedNote.charAt(0).toUpperCase() + integratedNote.slice(1)}</p>{/if}
        {#if category === 'unconfirmed'}
          <p class="nl-note">This country is listed in our plan table without a year or status, so its status is being checked.</p>
        {/if}
        {#if planHref}
          <a class="nl-open" href={planHref} target="_blank" rel="noopener noreferrer">
            Open the plan <i class="fa-solid fa-arrow-up-right-from-square"></i>
          </a>
        {:else if !docNote && (category === 'ncap' || category === 'development')}
          <p class="nl-doc-note">No public document of the plan yet.</p>
        {/if}
        {#if docNote}<p class="nl-doc-note">{docNote}</p>{/if}
        {#if (hasSource && hasDoc) || record?.source_name || verified}
          <p class="nl-meta">
            {#if hasSource && hasDoc}
              <a href={record?.source_url} target="_blank" rel="noopener noreferrer">Source{record?.source_name ? `: ${record.source_name}` : ''}</a>
            {:else if record?.source_name}
              <span>Status reported by: {record.source_name}</span>
            {/if}
            {#if verified}<span>Verified {verified}</span>{/if}
          </p>
        {/if}
      {:else}
        <div class="nl-status">
          <span class="nl-dot" style="background: {NCAP_COLORS.none};"></span>
          No national cooling plan recorded
        </div>
        <p class="nl-note">Countries without a dedicated plan may still regulate cooling through energy performance standards and refrigerant rules.</p>
      {/if}
      {#if !hasDoc}
        <a class="nl-link" href={cprSearch} target="_blank" rel="noopener noreferrer">
          Search Climate Policy Radar for {selected.name} <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>
      {/if}

      {#if neighbours.length}
        <div class="nl-sub">Plans elsewhere in {region}</div>
        <div class="nl-chips">
          {#each neighbours as n (n.code)}
            <button type="button" class="nl-chip" on:click={() => select(n.code)}>
              <span class="nl-dot" style="background: {swatchOf(n.cat)};"></span>{n.name}
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  {#if browse.length}
    <div class="nl-browse">
      <div class="nl-sub">{filterLabel}: {browse.length} {browse.length === 1 ? 'country' : 'countries'}</div>
      <div class="nl-chips">
        {#each browse as b (b.code)}
          <button type="button" class="nl-chip" class:active={selected?.code === b.code} aria-pressed={selected?.code === b.code} on:click={() => select(b.code)}>{b.name}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .nl-card {
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 12px;
    padding: 1.25rem 1.4rem;
    margin-top: 1rem;
  }
  .nl-title { font-weight: 900; color: #0f172a; font-size: 1.1rem; }
  .nl-title i { color: #0369a1; margin-right: 0.4rem; }
  .nl-howto { margin: 0.35rem 0 0; color: #475569; font-size: 0.9rem; line-height: 1.55; }
  .nl-controls { display: flex; gap: 1rem; flex-wrap: wrap; margin: 1rem 0 0.75rem; }
  .nl-field { display: flex; flex-direction: column; gap: 0.3rem; }
  .nl-field label { font-size: 0.75rem; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.14em; }
  .nl-combo { position: relative; }
  .nl-combo input {
    width: 22rem;
    max-width: 100%;
    padding: 0.5rem 0.6rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    color: #0f172a;
    background: #f8fafc;
  }
  .nl-combo input::placeholder { color: #64748b; font-weight: 500; }
  .nl-combo input:focus-visible { outline: 2px solid #0369a1; outline-offset: 1px; }
  .nl-list {
    position: absolute;
    z-index: 20;
    top: calc(100% + 4px);
    left: 0;
    width: 22rem;
    max-width: 90vw;
    max-height: 18rem;
    overflow-y: auto;
    margin: 0;
    padding: 0.25rem 0;
    list-style: none;
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 8px;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
  }
  .nl-list li { display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.7rem; font-size: 0.92rem; color: #0f172a; cursor: pointer; }
  .nl-list li.active { background: #f0f7ff; color: #0369a1; }
  .nl-list-empty { padding: 0.5rem 0.7rem; font-size: 0.88rem; color: #64748b; }
  .nl-opt-name { flex: 1; }
  .nl-opt-code { font-size: 0.75rem; font-weight: 700; color: #64748b; letter-spacing: 0.06em; }
  .nl-filters { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 1rem; }
  .nl-filter {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    color: #334155;
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 999px;
    padding: 0.25rem 0.75rem;
    cursor: pointer;
  }
  .nl-filter:hover, .nl-filter:focus-visible { border-color: #0369a1; color: #0369a1; }
  .nl-filter.on { border-color: #0369a1; background: #f0f7ff; color: #0369a1; }
  .nl-filter.on .nl-count { color: inherit; }
  .nl-count { color: #64748b; font-weight: 700; }
  .nl-empty { color: #64748b; font-size: 0.9rem; margin: 0; }
  .nl-result { border-top: 1px solid rgba(0, 0, 0, 0.06); padding-top: 1rem; }
  .nl-country { font-size: 1.4rem; font-weight: 900; color: #0f172a; letter-spacing: -0.01em; }
  .nl-iso { font-size: 0.8rem; font-weight: 700; color: #64748b; letter-spacing: 0.08em; margin-left: 0.3rem; }
  .nl-status { display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; font-size: 1rem; font-weight: 700; color: #1e293b; margin-top: 0.3rem; }
  .nl-year { font-size: 0.88rem; font-weight: 600; color: #475569; }
  .nl-plan { font-size: 1rem; color: #334155; margin-top: 0.3rem; font-style: italic; }
  .nl-note { font-size: 0.9rem; color: #334155; margin: 0.4rem 0 0; line-height: 1.6; }
  .nl-open {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.75rem;
    background: #0369a1;
    color: #fff;
    font-size: 0.9rem;
    font-weight: 700;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    text-decoration: none;
  }
  .nl-open:hover, .nl-open:focus-visible { background: #075985; }
  .nl-open i { font-size: 0.75rem; }
  .nl-doc-note { font-size: 0.85rem; color: #64748b; margin: 0.5rem 0 0; }
  .nl-meta { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.85rem; color: #64748b; margin: 0.6rem 0 0; }
  .nl-meta a { color: #0369a1; font-weight: 600; text-decoration: none; }
  .nl-link { display: inline-block; color: #0369a1; font-weight: 600; font-size: 0.88rem; text-decoration: none; margin-top: 0.6rem; }
  .nl-link i { font-size: 0.75rem; }
  .nl-sub { font-size: 0.75rem; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.14em; margin: 1.1rem 0 0.45rem; }
  .nl-dot { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 3px; border: 1px solid rgba(15, 23, 42, 0.12); flex-shrink: 0; }
  .nl-browse { border-top: 1px solid rgba(0, 0, 0, 0.06); margin-top: 1rem; }
  .nl-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .nl-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    color: #1e293b;
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 999px;
    padding: 0.2rem 0.65rem;
    cursor: pointer;
  }
  .nl-chip:hover, .nl-chip:focus-visible { border-color: #0369a1; color: #0369a1; }
  .nl-chip.active { border-color: #0369a1; background: #f0f7ff; color: #0369a1; }
  @media (max-width: 560px) {
    .nl-field, .nl-combo, .nl-combo input, .nl-list { width: 100%; }
  }
</style>
