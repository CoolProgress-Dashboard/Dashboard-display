<!--
  SourceBook.svelte
  Most public sources by category with their rating, the new sources that are not used yet, and the update calendar.
  Data: src/lib/data/source-book.json, copied by scripts/update_source_book.mjs
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import PageLanding from '$lib/components/shared/PageLanding.svelte';
  import book from '$lib/data/source-book.json';
  import RulesList from '$lib/components/shared/RulesList.svelte';
  import { RULES, RULES_DATE, RULE_COUNTRIES, rulesOf } from '$lib/data/national-rules';
  import { calendar, lastChecked, matches, plainDate, whyRating, type Source } from '$lib/services/source-book';

  let first = 5;
  onMount(() => { if (window.matchMedia('(max-width: 768px)').matches) first = 3; }); // a shorter page on a phone
  const today = new Date().toISOString().slice(0, 10);
  const known = book.categories.flatMap((c) => c.known).length;
  const used = book.categories.flatMap((c) => c.known).filter((s) => s.used_for.length).length;
  const unopened = (book.categories.flatMap((c) => [...c.known, ...c.fresh]) as Source[]).filter((s) => s.opened === false).length;
  const fresh = book.categories.flatMap((c) => c.fresh).length;
  const w = book.weights;
  const nextDue = calendar(book.categories, '').flatMap((g) => g.rows).map((r) => r.next_due).sort()[0];

  let search = '';
  let category = '';
  let onlyUsed = true;
  let country = 'DEU';
  const ruleChecks = [...new Set(RULES.map((r) => r.due))].sort().map((due) => ({ due, n: RULES.filter((r) => r.due === due).length }));
  let opened: Record<string, boolean> = {};

  $: filtered = !!(search.trim() || category);
  $: shown = book.categories.filter((c) => !category || c.name === category)
    .map((c) => ({ name: c.name, known: (c.known as Source[]).filter((s) => matches(s, search) && (!onlyUsed || s.used_for?.length)), all: (c.known as Source[]).filter((s) => matches(s, search)), fresh: (c.fresh as Source[]).filter((s) => matches(s, search)) }));
  $: PARTS = [
    { key: 'known' as const, topic: 'Sources', title: 'Which sources stand behind the dashboard?', none: onlyUsed ? 'No source fits this choice. Untick the box above to search all sources.' : 'No source fits this search.',
      text: 'The most relevant sources come first in each category. A source with a lower rating can stand above one with a higher rating, because relevance decides first.' },
    { key: 'fresh' as const, topic: 'New sources', title: 'Which new sources could close a gap?', none: 'No new source fits this search.',
      text: 'We have found these sources but do not use them yet. Each entry says which gap it could close.' },
  ];
  $: total = (key: 'known' | 'fresh') => shown.reduce((n, c) => n + c[key].length, 0);
  // The calendar holds every source, also those that are not used today
  $: groups = calendar(shown.map((c) => ({ ...c, known: c.all })), today);
</script>

<section id="view-sources" class="view-section active">
  <PageLanding view="sources" facts={[
    { value: String(known), label: `sources in ${book.categories.length} categories, ${used} of them used on the pages today`, source: `Source Book, ${plainDate(book.date)}` },
    { value: String(fresh), label: 'new sources that are not used yet', source: `Source Book, ${plainDate(book.date)}` },
    { value: plainDate(nextDue).replace(/ \d{4}$/, ''), label: `${nextDue.slice(0, 4)} is when the next check is due`, source: 'Update calendar below' },
  ]} />

  <div class="chapter-card revealed">
    <h2 class="sec-title">How to read the rating</h2>
    <p class="sec-body">The rating goes from 1 to 10, where 10 is best, and combines relevance for this dashboard ({w.relevance}%), authority of the publisher ({w.authority}%), how recent the source is ({w.recency}%) and how freely it can be used ({w.openness}%).</p>
    <p class="sec-body">The confidence in percent says how sure we are of the rating. It is lower when we could not open the source or do not yet know its terms of use. Relevance is a first judgement by HEAT. For {unopened} sources our automatic check could not open the link. They show “Link not confirmed yet” until a person has opened it.</p>
    <p class="sec-body">Most public sources are listed. We leave out sources without a direct public link, press reports that only serve as checks, one paid product, sources that a newer one has replaced, and our own calculations, which the <a href="/methodology">method pages</a> explain. The reports of the <a href="https://www.jraia.or.jp/english/" target="_blank" rel="noopener noreferrer">Japan Refrigeration and Air Conditioning Industry Association (JRAIA)</a> support several charts. They are named at these charts and not rated here.</p>

    <div class="sb-controls">
      <label>Search
        <input type="search" bind:value={search} placeholder="Name, publisher or topic" autocomplete="off" />
      </label>
      <label>Category
        <select bind:value={category}>
          <option value="">All categories</option>
          {#each book.categories as c}<option>{c.name}</option>{/each}
        </select>
      </label>
      <label class="sb-check"><input type="checkbox" bind:checked={onlyUsed} /> Show only sources used on the pages today</label>
      <p role="status">{total('known')} of {known} sources and {total('fresh')} of {fresh} new sources</p>
    </div>
  </div>

  {#each PARTS as part}
    <div class="chapter-card revealed">
      <h2 data-topic={part.topic} class="sec-title">{part.title}</h2>
      <p class="sec-body">{part.text}</p>
      {#each shown as c (c.name)}
        {@const list = c[part.key]}
        {@const id = `${part.key} ${c.name}`}
        {#if list.length}
          <div class="sb-cat">
            <h3 class="chart-title">{c.name}</h3>
            <p class="chart-subtitle">{list.length} {list.length === 1 ? 'source' : 'sources'}</p>
            <ol>
              {#each filtered || opened[id] ? list : list.slice(0, first) as s, i (s.id)}
                <li>
                  <span class="sb-rank" aria-hidden="true">{i + 1}</span>
                  <div class="sb-main">
                    <a class="sb-name" href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>
                    <span class="sb-pub">{s.publisher}{s.edition === 'unknown' ? '' : `. Edition: ${s.edition.replace(/\d{4}-\d\d-\d\d/g, (d) => plainDate(d))}`}</span>
                    {#if s.collection}<p>{s.collection}{#if s.id === 'nat-cooling-plans'}{' '}The plans of all countries are linked in the <a href="/dashboard/data#topic=national-plans">Key Data Tables</a>.{/if}</p>{/if}
                    {#if s.closes_gap}<p>{s.closes_gap}</p>
                    {:else if s.used_for?.length}
                      <details><summary>Used for {s.used_for.length} {s.used_for.length === 1 ? 'topic' : 'topics'}</summary><ul>{#each s.used_for as u}<li>{u}</li>{/each}</ul></details>
                    {:else}<p>Not used for a figure on the pages today.</p>{/if}
                  </div>
                  <div class="sb-rating">
                    <span class="sb-label">Rating (1 to 10)</span>
                    <strong>{s.total.toFixed(1)}</strong> <span class="sb-conf">Confidence {s.confidence}%</span>
                    <p>{whyRating(s)}</p>
                    <span class="sb-pub">Relevance {s.relevance}, authority {s.authority}, recent {s.recency}, free to use {s.openness}</span>
                  </div>
                  <dl>
                    <div><dt>Update</dt><dd>{s.update === 'fixed (no update)' ? 'None expected' : s.update[0].toUpperCase() + s.update.slice(1)}</dd></div>
                    <div><dt>Last checked</dt><dd>{lastChecked(s)}</dd></div>
                    <div><dt>Next check</dt><dd>{plainDate(s.next_due)}</dd></div>
                  </dl>
                </li>
              {/each}
            </ol>
            {#if !filtered && list.length > first}
              <button type="button" class="chart-pill" aria-expanded={!!opened[id]} on:click={() => (opened = { ...opened, [id]: !opened[id] })}>{opened[id] ? `Show the first ${first} only` : `Show all ${list.length} sources`}<span class="sr-only"> in {c.name}</span></button>
            {/if}
          </div>
        {/if}
      {/each}
      {#if !total(part.key)}<p class="sec-body">{part.none}</p>{/if}
    </div>
  {/each}

  <div class="chapter-card revealed">
    <h2 data-topic="National rules" class="sec-title">Which national rules stand behind the data?</h2>
    <p class="sec-body">The list holds {RULES.length} laws, efficiency standards, energy labels and cooling plans of {RULE_COUNTRIES.length} countries. EU rules count for all 27 members. Laws in force also count in our scenario “No new policies”, if they set a limit and a date. The <a href="/dashboard/policy">map of national rules</a> compares the countries.</p>
    <div class="sb-controls">
      <label>Country
        <select bind:value={country}>{#each RULE_COUNTRIES as [code, name]}<option value={code}>{name}</option>{/each}</select>
      </label>
    </div>
    <RulesList rules={rulesOf(country)} showNextCheck />
    <p class="chart-source">Checked on {plainDate(RULES_DATE)}.</p>
  </div>

  <div class="chapter-card revealed">
    <h2 data-topic="Update calendar" class="sec-title">When is each source checked again?</h2>
    <p class="sec-body">Each group lists the next check first. The dates are planned checks for a new edition. Nothing changes on the website by itself. A person decides whether a new figure goes on the website.</p>
    {#each groups as g (g.name)}
      <details class="page-fold">
        <summary>{g.name}: {g.rows.length} {g.rows.length === 1 ? 'source' : 'sources'}{g.rows.length ? `, next check on ${plainDate(g.rows[0].next_due)}` : ''}</summary>
        <div class="sb-scroll">
          {#if g.note}<p class="sec-body">{g.note}</p>{/if}
          {#if g.rows.length}
            <table>
              <thead><tr><th scope="col">Next check</th><th scope="col">Source and pages to update</th><th scope="col">Last checked</th></tr></thead>
              <tbody>
                {#each g.rows as r (r.id)}
                  <tr><td class="sb-date">{plainDate(r.next_due)}{#if r.due}<strong> Due now</strong>{/if}</td><th scope="row"><a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a><span class="sb-pub">{r.pages}</span></th><td class="sb-date">{r.checked}</td></tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </div>
      </details>
    {/each}
    <details class="page-fold">
      <summary>National rules: {RULES.length} rules, next check on {plainDate(ruleChecks[0].due)}</summary>
      <div class="sb-scroll"><table>
        <thead><tr><th scope="col">Next check</th><th scope="col">Number of rules</th></tr></thead>
        <tbody>{#each ruleChecks as r}<tr><td class="sb-date">{plainDate(r.due)}</td><td>{r.n}</td></tr>{/each}</tbody>
      </table></div>
    </details>
    <p class="chart-source">Source: HEAT, {plainDate(book.date)}. The main figures are in the <a href="/dashboard/data">Key Data Tables</a>.</p>
  </div>
</section>

<style>
  .sb-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 1rem; margin-top: 1.5rem; padding: 1rem 1.25rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
  .sb-controls label { display: flex; flex-direction: column; gap: 0.3rem; flex: 1 1 16rem; min-width: 0; font-size: 0.85rem; font-weight: 700; color: #334155; }
  .sb-controls :is(input, select) { width: 100%; min-height: 44px; padding: 0.5rem 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font: inherit; font-size: 1rem; font-weight: 500; color: #0f172a; }
  .sb-controls input:focus-visible { outline: 2px solid var(--ct); outline-offset: 2px; }
  .sb-controls .sb-check { flex: 1 1 100%; flex-direction: row; align-items: center; gap: 0.5rem; min-height: 32px; font-weight: 600; }
  .sb-check input { width: 1.1rem; min-height: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--ct); }
  .sb-controls p { flex-basis: 100%; margin: 0; font-size: 0.85rem; color: #475569; }

  .sb-cat { margin-top: 2.25rem; }
  ol { list-style: none; margin: 0 0 0.9rem; padding: 0; border-top: 1px solid #e2e8f0; }
  ol > li { display: grid; grid-template-columns: 1.75rem minmax(0, 1.6fr) minmax(0, 1.1fr) 11.5rem; gap: 0.5rem 1.25rem; padding: 1rem 0; border-bottom: 1px solid #e2e8f0; font-size: 0.88rem; line-height: 1.5; color: #1e293b; }
  .sb-rank { font-weight: 800; color: #64748b; font-variant-numeric: tabular-nums; }
  .sb-name { display: block; font-size: 1rem; font-weight: 700; line-height: 1.35; color: #0369a1; overflow-wrap: anywhere; }
  .sb-pub { display: block; font-size: 0.78rem; font-weight: 400; color: #64748b; }
  li p { margin: 0.35rem 0 0; color: #1e293b; }
  .sb-rating p { margin: 0.15rem 0; }
  .sb-label { display: block; font-size: 0.78rem; font-weight: 700; color: #475569; }
  .sb-rating strong { font-size: 1.35rem; font-weight: 900; color: var(--ct); font-variant-numeric: tabular-nums; }
  .sb-conf { font-weight: 600; color: #475569; }
  li details { margin-top: 0.35rem; }
  li summary { cursor: pointer; padding: 0.2rem 0; font-weight: 600; color: #475569; }
  li ul { list-style: disc; margin: 0.35rem 0 0; padding-left: 1.1rem; }
  dl { margin: 0; display: grid; gap: 0.2rem; align-content: start; }
  dl div { display: flex; justify-content: space-between; gap: 0.5rem; }
  dt { color: #64748b; white-space: nowrap; }
  dd { margin: 0; font-weight: 600; text-align: right; }

  .sb-scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  th, td { padding: 0.55rem 0.75rem 0.55rem 0; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; color: #1e293b; }
  thead th { font-weight: 800; color: #334155; }
  tbody th { font-weight: 600; }
  tbody th a { display: inline-block; padding: 0.15rem 0; color: #0369a1; }
  li p a, .sec-body a { color: #0369a1; }
  .sb-date { white-space: nowrap; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  @media (max-width: 1100px) { ol > li { grid-template-columns: 1.75rem minmax(0, 1fr); } ol > li > :not(.sb-rank) { grid-column: 2; } }
</style>
