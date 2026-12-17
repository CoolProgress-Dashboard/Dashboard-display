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
    none: '#e5e7eb'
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
  export let ncap: NcapRecord[] = [];
  export let countries: { country_code: string; country_name: string }[] = [];

  let query = 'India';

  // All countries are searchable, so a user can also confirm that a country has
  // no plan on record. NCAP rows not in `countries` are added from the NCAP table.
  $: options = [...new Map([
    ...countries.filter(c => c.country_code && c.country_name).map(c => [c.country_code, c.country_name] as [string, string]),
    ...ncap.filter(n => n.country_code && n.country_name).map(n => [n.country_code, n.country_name] as [string, string])
  ]).entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  $: q = query.trim().toLowerCase();
  $: match = q
    ? (options.find(o => o.name.toLowerCase() === q || o.code.toLowerCase() === q)
      ?? (q.length >= 3 ? options.find(o => o.name.toLowerCase().startsWith(q)) : undefined))
    : undefined;

  $: record = match ? ncap.find(n => n.country_code === match!.code) : undefined;
  $: category = ncapCategoryOf(record);
  $: onMap = category === 'ncap' || category === 'development' || category === 'equivalent';
  $: dotColor = category === 'ncap' ? NCAP_COLORS.ncap
    : category === 'development' ? NCAP_COLORS.development
    : category === 'equivalent' ? NCAP_COLORS.equivalent
    : NCAP_COLORS.none;

  // Free-text note held in policy_available_pdf for "No, integrated into ..." rows
  $: integratedNote = category === 'integrated'
    ? (record?.policy_available_pdf ?? '').replace(/^no,\s*/i, '').replace(/\s+/g, ' ').trim()
    : '';

  // What today's data says about the document when no URL is stored yet
  $: docNote = (() => {
    if (!record || isHttpUrl(record.document_url)) return '';
    const pdf = (record.policy_available_pdf ?? '').trim().toLowerCase();
    if (pdf === 'yes') return 'A public document exists; its link is not yet in our database.';
    if (pdf.startsWith('presentation')) return 'Only a presentation of the plan is publicly available.';
    if (pdf === 'no' && category === 'ncap') return 'No public document of the plan has been found yet.';
    return '';
  })();

  $: cprSearch = match
    ? `https://app.climatepolicyradar.org/search?q=${encodeURIComponent(`${match.name} cooling action plan`)}`
    : '';

  // Browse lists, one per map colour
  $: groups = (['ncap', 'development', 'equivalent'] as NcapCategory[]).map(cat => ({
    cat,
    color: cat === 'ncap' ? NCAP_COLORS.ncap : cat === 'development' ? NCAP_COLORS.development : NCAP_COLORS.equivalent,
    items: ncap
      .filter(n => ncapCategoryOf(n) === cat)
      .map(n => ({ code: n.country_code, name: n.country_name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  })).filter(g => g.items.length > 0);
</script>

<div class="nl-card">
  <div class="nl-controls">
    <label class="nl-field">
      <span>Country</span>
      <input
        type="search"
        list="ncap-lookup-countries"
        placeholder="Type a country name"
        autocomplete="off"
        bind:value={query}
      />
      <datalist id="ncap-lookup-countries">
        {#each options as o (o.code)}
          <option value={o.name}></option>
        {/each}
      </datalist>
    </label>
  </div>

  {#if ncap.length === 0}
    <p class="nl-empty">Loading plan data…</p>
  {:else if !q}
    <p class="nl-empty">Start typing a country name, or pick one from the lists below.</p>
  {:else if !match}
    <p class="nl-empty">No country matches "{query}". Try the full country name.</p>
  {:else}
    <div class="nl-result" style="border-left-color: {onMap ? dotColor : '#cbd5e1'};">
      <div class="nl-country">{match.name}</div>
      {#if category}
        <div class="nl-status">
          <span class="nl-dot" style="background: {dotColor};"></span>
          {NCAP_LABELS[category]}
          {#if record?.year}<span class="nl-year">{category === 'development' ? 'expected' : 'adopted'} {record.year}</span>{/if}
        </div>
        {#if record?.plan_name}<div class="nl-plan">{record.plan_name}</div>{/if}
        {#if integratedNote}<p class="nl-note">{integratedNote.charAt(0).toUpperCase() + integratedNote.slice(1)}</p>{/if}
        {#if record?.remarks}<p class="nl-note">{record.remarks}</p>{/if}
        {#if category === 'unconfirmed'}
          <p class="nl-note">This country is listed in our plan table without a year or status, so its status is being checked.</p>
        {/if}
        <div class="nl-links">
          {#if isHttpUrl(record?.document_url)}
            <a class="nl-btn" href={record?.document_url} target="_blank" rel="noopener noreferrer">
              <i class="fa-solid fa-file-pdf"></i> Open the plan document
            </a>
          {/if}
          {#if isHttpUrl(record?.source_url)}
            <a class="nl-link" href={record?.source_url} target="_blank" rel="noopener noreferrer">
              Source{record?.source_name ? `: ${record.source_name}` : ''} <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </a>
          {/if}
        </div>
        {#if docNote}<p class="nl-doc-note">{docNote}</p>{/if}
      {:else}
        <div class="nl-status">
          <span class="nl-dot" style="background: {NCAP_COLORS.none};"></span>
          No NCAP or equivalent plan on record
        </div>
        <p class="nl-note">Countries without a dedicated plan may still regulate cooling through energy performance standards and refrigerant rules.</p>
      {/if}
      {#if !isHttpUrl(record?.document_url)}
        <a class="nl-link" href={cprSearch} target="_blank" rel="noopener noreferrer">
          Search Climate Policy Radar for {match.name} <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>
      {/if}
    </div>
  {/if}

  {#if groups.length}
    <div class="nl-browse">
      {#each groups as g (g.cat)}
        <div class="nl-group">
          <div class="nl-group-head">
            <span class="nl-dot" style="background: {g.color};"></span>
            {NCAP_LABELS[g.cat]} <span class="nl-count">({g.items.length})</span>
          </div>
          <div class="nl-chips">
            {#each g.items as it (it.code)}
              <button type="button" class="nl-chip" class:active={match?.code === it.code} on:click={() => (query = it.name)}>{it.name}</button>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .nl-card {
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 1.25rem 1.4rem;
    margin-top: 0.75rem;
  }
  .nl-controls { display: flex; gap: 1rem; flex-wrap: wrap; margin: 0 0 1rem; }
  .nl-field { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.04em; }
  .nl-field input {
    min-width: 16rem;
    padding: 0.5rem 0.6rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-size: 0.9rem;
    color: #0f172a;
    background: #f8fafc;
    text-transform: none;
    letter-spacing: normal;
    font-weight: 600;
  }
  .nl-field input:focus-visible { outline: 2px solid #0369a1; outline-offset: 1px; }
  .nl-empty { color: #64748b; font-size: 0.85rem; margin: 0 0 0.75rem; }
  .nl-result { background: #f8fafc; border-left: 4px solid #cbd5e1; border-radius: 0 8px 8px 0; padding: 0.8rem 1rem; margin-bottom: 1rem; }
  .nl-country { font-size: 1.15rem; font-weight: 800; color: #0f172a; }
  .nl-status { display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; font-size: 0.92rem; font-weight: 700; color: #1e293b; margin-top: 0.2rem; }
  .nl-year { font-size: 0.8rem; font-weight: 600; color: #475569; }
  .nl-plan { font-size: 0.88rem; font-weight: 600; color: #334155; margin-top: 0.25rem; }
  .nl-note { font-size: 0.82rem; color: #334155; margin: 0.35rem 0 0; line-height: 1.55; }
  .nl-doc-note { font-size: 0.78rem; color: #64748b; margin: 0.35rem 0 0.25rem; }
  .nl-links { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; margin-top: 0.5rem; }
  .nl-btn { display: inline-flex; align-items: center; gap: 0.35rem; background: #0369a1; color: #fff; font-size: 0.78rem; font-weight: 700; padding: 0.38rem 0.9rem; border-radius: 4px; text-decoration: none; }
  .nl-link { display: inline-block; color: #0369a1; font-weight: 600; font-size: 0.78rem; text-decoration: none; margin-top: 0.35rem; }
  .nl-link i { font-size: 0.6rem; }
  .nl-dot { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 3px; border: 1px solid rgba(15, 23, 42, 0.12); flex-shrink: 0; }
  .nl-browse { display: flex; flex-direction: column; gap: 0.75rem; }
  .nl-group-head { display: flex; align-items: center; gap: 0.4rem; font-size: 0.75rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 0.35rem; }
  .nl-count { color: #64748b; font-weight: 600; }
  .nl-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .nl-chip {
    font: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    color: #1e293b;
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 999px;
    padding: 0.2rem 0.65rem;
    cursor: pointer;
  }
  .nl-chip:hover, .nl-chip:focus-visible { border-color: #0369a1; color: #0369a1; }
  .nl-chip.active { border-color: #0369a1; background: #f0f7ff; color: #0369a1; }
</style>
