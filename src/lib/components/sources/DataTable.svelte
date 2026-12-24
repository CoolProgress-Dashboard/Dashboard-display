<!--
  DataTable.svelte
  One readable table with its source and a csv file that is made in the browser.
  The csv file holds the same figures, with the full name of each standard.
-->
<script lang="ts">
  import { cellText, toCsv, type Table } from '$lib/services/key-data';
  import { isHttpUrl } from '$lib/components/charts/NcapLookup.svelte';

  export let title: string;
  export let subtitle: string;
  export let table: Table;
  /** Plain text, also the last line of the csv file */
  export let source: string;
  export let sourceUrl = '';
  /** A limit of the figures, shown below the table and in the csv file */
  export let note = '';
  /** Name of the csv file without the ending */
  export let file: string;
  export let loading = false;

  let box = 0;
  let wide = 0;

  const isNumber = (kind?: string) => !!kind && !['link', 'short', 'long'].includes(kind);

  // A 'long' column is a reason: it stands below the cell before it, and in its own column in the csv file
  $: hasReason = (i: number) => table.columns[i + 1]?.kind === 'long';

  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(table, `${title}. ${subtitle}. Source: ${source}.${note && ` ${note}`}`)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `coolprogress-${file}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

<div class="dt">
  <h3 class="chart-title">{title}</h3>
  <p class="chart-subtitle">{subtitle}</p>
  {#if table.rows.length}
    <button type="button" class="chart-pill" on:click={download} aria-label="Download as csv: {title}"><i class="fa-solid fa-download" aria-hidden="true"></i> Download csv</button>
    {#if wide > box + 2}<p class="dt-note">Scroll the table sideways to see all columns.</p>{/if}
    <!-- svelte-ignore a11y-no-noninteractive-tabindex (a keyboard user scrolls the table with the arrow keys) -->
    <div class="dt-scroll" role="region" aria-label={title} tabindex="0" bind:clientWidth={box}>
      <table bind:offsetWidth={wide}>
        <thead><tr>{#each table.columns as c, i}{#if c.kind !== 'long'}<th scope="col" class:num={isNumber(c.kind)} class:wide={hasReason(i)}>{c.label.replace('Mt CO₂e', 'Mt\u00a0CO₂e')}</th>{/if}{/each}</tr></thead>
        <tbody>
          {#each table.rows as row}
            <tr>
              {#each row as v, i}
                {#if i === 0}<th scope="row">{cellText(v)}</th>
                {:else if table.columns[i].kind === 'link'}
                  <td>{#if typeof v === 'string' && isHttpUrl(v)}<a href={v} target="_blank" rel="noopener noreferrer" aria-label="Open the document: {row[0]}">Open</a>{:else}No link{/if}</td>
                {:else if table.columns[i].kind !== 'long'}<td class:num={isNumber(table.columns[i].kind)}>{cellText(v, table.columns[i].kind)}{#if hasReason(i) && row[i + 1]}<small>{row[i + 1]}</small>{/if}</td>{/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="sec-body" role="status">{loading ? 'Loading the data…' : 'The data could not be loaded. Please try again later.'}</p>
  {/if}
  {#if note && table.rows.length}<p class="dt-note">{note}</p>{/if}
  <p class="chart-source">Source: {#if sourceUrl}<a href={sourceUrl} target={sourceUrl.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">{source}</a>{:else}{source}{/if}<slot /></p>
</div>

<style>
  .dt { margin-top: 2.25rem; }
  .dt-scroll { margin-top: 0.75rem; max-height: 420px; overflow: auto; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  thead th { position: sticky; top: 0; z-index: 1; background: #f8fafc; font-weight: 800; color: #334155; border-bottom: 1px solid #e2e8f0; vertical-align: bottom; min-width: 6rem; }
  th, td { padding: 0.55rem 0.75rem; text-align: left; vertical-align: top; }
  tbody th, td { border-bottom: 1px solid #f1f5f9; color: #1e293b; }
  tbody th { font-weight: 700; min-width: 8rem; }
  /* The first column stays in view when a wide table scrolls sideways */
  tr > th:first-child { position: sticky; left: 0; background: #fff; }
  thead tr > th:first-child { z-index: 2; background: #f8fafc; }
  .dt-note { margin: 0.6rem 0 0; font-size: 0.85rem; line-height: 1.5; color: #475569; }
  @media (max-width: 768px) { tbody th { min-width: 6.5rem; } }
  thead th.wide { min-width: 11rem; }
  td small { display: block; font-size: 0.75rem; line-height: 1.4; color: #475569; }
  .num { text-align: right; }
  td a { color: #0369a1; font-weight: 700; }
</style>
