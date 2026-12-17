<!--
  NcapTable.svelte (peer call 1 Dec 2026: "replace the NCAP map with a table or equivalent")
  Every country in the ncap table with its plan, status, year and document link, in one
  sortable list. Uses ncapCategoryOf from NcapLookup so the table, the map and the lookup
  always classify a country the same way.
-->
<script lang="ts">
  import { ncapCategoryOf, NCAP_COLORS, NCAP_LABELS, isHttpUrl, type NcapCategory } from './NcapLookup.svelte';
  import type { NcapRecord } from '$lib/services/dashboard-types';

  export let ncap: NcapRecord[] = [];

  const ORDER: NcapCategory[] = ['ncap', 'development', 'equivalent', 'unconfirmed', 'integrated'];
  const SHORT: Record<NcapCategory, string> = {
    ncap: 'NCAP adopted',
    development: 'NCAP in development',
    equivalent: 'Equivalent plan',
    unconfirmed: 'To be confirmed',
    integrated: 'Covered in broader strategies',
  };
  const dot = (c: NcapCategory) =>
    c === 'ncap' ? NCAP_COLORS.ncap : c === 'development' ? NCAP_COLORS.development : c === 'equivalent' ? NCAP_COLORS.equivalent : '#cbd5e1';

  type Row = { r: NcapRecord; cat: NcapCategory };
  $: rows = ncap
    .map(r => ({ r, cat: ncapCategoryOf(r) }))
    .filter((x): x is Row => x.cat != null);

  let filter: NcapCategory | 'all' = 'all';
  let sortKey: 'country' | 'status' | 'year' = 'status';
  let asc = true;

  $: counts = Object.fromEntries(ORDER.map(c => [c, rows.filter(x => x.cat === c).length])) as Record<NcapCategory, number>;
  $: shown = rows
    .filter(x => filter === 'all' || x.cat === filter)
    .sort((a, b) => {
      const name = (a.r.country_name ?? '').localeCompare(b.r.country_name ?? '');
      let d = 0;
      if (sortKey === 'country') d = name;
      else if (sortKey === 'year') d = (a.r.year ?? 0) - (b.r.year ?? 0) || name;
      else d = ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || (b.r.year ?? 0) - (a.r.year ?? 0) || name;
      return asc ? d : -d;
    });

  function sortBy(k: typeof sortKey) {
    if (sortKey === k) asc = !asc;
    else { sortKey = k; asc = k !== 'year'; }
  }
  const arrow = (k: typeof sortKey) => (sortKey === k ? (asc ? '▲' : '▼') : '');
</script>

<div class="nt">
  <div class="nt-filters" role="group" aria-label="Filter by status">
    <button type="button" class:on={filter === 'all'} on:click={() => (filter = 'all')}>All <b>{rows.length}</b></button>
    {#each ORDER as c}
      {#if counts[c]}
        <button type="button" class:on={filter === c} on:click={() => (filter = c)}>
          <span class="nt-dot" style="background:{dot(c)}"></span>{SHORT[c]} <b>{counts[c]}</b>
        </button>
      {/if}
    {/each}
  </div>

  <div class="nt-scroll">
    <table>
      <thead>
        <tr>
          <th><button type="button" on:click={() => sortBy('country')}>Country {arrow('country')}</button></th>
          <th><button type="button" on:click={() => sortBy('status')}>Status {arrow('status')}</button></th>
          <th class="nt-num"><button type="button" on:click={() => sortBy('year')}>Year {arrow('year')}</button></th>
          <th>Plan</th>
          <th>Document</th>
        </tr>
      </thead>
      <tbody>
        {#each shown as { r, cat } (r.country_code)}
          <tr>
            <td class="nt-country">{r.country_name}</td>
            <td><span class="nt-status"><span class="nt-dot" style="background:{dot(cat)}"></span>{SHORT[cat]}</span></td>
            <td class="nt-num">{r.year ?? ''}</td>
            <td class="nt-plan">{r.plan_name ?? ''}</td>
            <td class="nt-doc">
              {#if isHttpUrl(r.document_url)}
                <a href={r.document_url} target="_blank" rel="noopener">Open <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
              {:else if isHttpUrl(r.source_url)}
                <a class="nt-src" href={r.source_url} target="_blank" rel="noopener">Source <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
              {:else}
                <span class="nt-none">Not yet linked</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="nt-note">"Open" links to the plan document or an official record of it. "Source" links to the news or report that confirms the status where no document is public yet. {NCAP_LABELS.equivalent}: a national plan under another name that explicitly covers cooling.</p>
</div>

<style>
  .nt { margin-top: 1.5rem; }
  .nt-filters { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.75rem; }
  .nt-filters button {
    display: inline-flex; align-items: center; gap: 0.4rem; font: inherit; font-size: 0.8rem; font-weight: 600;
    color: #334155; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; padding: 0.3rem 0.75rem; cursor: pointer;
  }
  .nt-filters button b { color: #0f172a; }
  .nt-filters button.on { border-color: #3D6B6B; background: #f0f7f6; color: #1f4d4d; }
  .nt-filters button:hover, .nt-filters button:focus-visible { border-color: #3D6B6B; }
  .nt-dot { display: inline-block; width: 0.65rem; height: 0.65rem; border-radius: 50%; flex-shrink: 0; }
  .nt-scroll { overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 10px; max-height: 520px; overflow-y: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  thead th { position: sticky; top: 0; background: #f8fafc; text-align: left; font-weight: 800; color: #334155; border-bottom: 1px solid #e2e8f0; padding: 0; z-index: 1; }
  thead th button { font: inherit; font-weight: 800; color: inherit; background: none; border: none; padding: 0.6rem 0.75rem; cursor: pointer; width: 100%; text-align: inherit; }
  th:not(:has(button)) { padding: 0.6rem 0.75rem; }
  td { padding: 0.55rem 0.75rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; vertical-align: top; }
  tbody tr:hover { background: #f8fafc; }
  .nt-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .nt-country { font-weight: 700; white-space: nowrap; }
  .nt-status { display: inline-flex; align-items: center; gap: 0.4rem; white-space: nowrap; }
  .nt-plan { color: #475569; min-width: 220px; }
  .nt-doc { white-space: nowrap; }
  .nt-doc a { color: #0369a1; font-weight: 700; text-decoration: none; }
  .nt-doc a:hover { text-decoration: underline; }
  .nt-doc a.nt-src { color: #64748b; font-weight: 600; }
  .nt-none { color: #94a3b8; }
  .nt-note { font-size: 0.75rem; color: #64748b; margin: 0.6rem 0 0; line-height: 1.5; }
</style>
