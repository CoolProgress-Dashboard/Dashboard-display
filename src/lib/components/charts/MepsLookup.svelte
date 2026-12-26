<script lang="ts">
  // ME-25: country x appliance MEPS lookup. Pick a country and an appliance,
  // see its standards and labels (CLASP Policy Resource Center records in the
  // `meps` table) and, where we hold one, the verified MEPS level from the
  // July 2026 review (meps_level_timeline_v2, JSON fallback).
  import { EU } from '$lib/data/national-rules';
  import { isLabelRecord as isLabel, isMepsRecord as isMeps, ruleCodes } from '$lib/data/meps-rules';
  import mepsTimelineJson from '$lib/data/meps_timeline_v2.json';
  import type { Meps, MepsTimelineRecord } from '$lib/services/dashboard-types';

  export let mepsData: Meps[] = [];
  export let mepsTimeline: MepsTimelineRecord[] = [];

  $: effectiveTimeline = mepsTimeline.length > 0 ? mepsTimeline : (mepsTimelineJson as MepsTimelineRecord[]);

  const APPLIANCES = [
    { value: 'Air Conditioning', label: 'Household air conditioners', timeline: 'AC' },
    { value: 'Domestic Refrigeration', label: 'Household refrigerators', timeline: 'Refrigerator' },
    { value: 'Fans', label: 'Household fans', timeline: null }
  ];

  // The `meps` table uses ISO alpha-3 (EU as EUN); the timeline uses alpha-2.
  const TIMELINE_CODES: Record<string, string[]> = {
    BRA: ['BR'], CHE: ['CH'], CHN: ['CN'], IND: ['IN'], JPN: ['JP'], KOR: ['KR'],
    NGA: ['NG'], SAU: ['SA'], SGP: ['SG'], TUR: ['TR'], GBR: ['UK'], USA: ['US', 'US_N'],
    ZAF: ['ZA'], EUN: ['EU']
  };

  export let countries: { country_code: string; country_name: string }[] = [];
  export let selectedCountry = 'NGA';
  export let selectedAppliance = 'Air Conditioning';

  $: countryOptions = [...new Map(
    [...countries.filter(c => c.country_code === selectedCountry || EU.has(c.country_code)), ...mepsData]
      .filter(m => m.country_code && m.country_name)
      .map(m => [m.country_code, m.country_name as string])
  ).entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  $: ownCodes = ruleCodes(selectedCountry);

  // Deduplicate records that differ only by source row
  $: records = [...new Map(
    mepsData
      .filter(m => ownCodes.includes(m.country_code) && m.equipment_type === selectedAppliance)
      .map(m => [`${m.policy_name}|${m.policy_instrument}|${m.requirement_type}`, m])
  ).values()]
    .sort((a, b) => (b.year_revised ?? b.year_adopted ?? 0) - (a.year_revised ?? a.year_adopted ?? 0));

  $: mandatoryMeps = records.some(r => isMeps(r) && r.requirement_type !== 'Voluntary');
  $: anyMeps = records.some(isMeps);
  $: mepsApplies = records.some(r => isMeps(r) && !['not confirmed as in force', 'in preparation'].includes(statusWord(r)));
  $: anyLabel = records.some(isLabel);
  $: latestYear = records.reduce((y, r) => Math.max(y, r.year_revised ?? 0, r.year_adopted ?? 0), 0);

  $: countryName = countryOptions.find(c => c.code === selectedCountry)?.name ?? selectedCountry;
  $: applianceMeta = APPLIANCES.find(a => a.value === selectedAppliance)!;
  $: applianceLabel = applianceMeta.label.toLowerCase();

  $: summary = records.length === 0
    ? `No standards or labels for ${applianceLabel} in ${countryName} are recorded in the database.`
    : `${countryName} has ${anyMeps && !mepsApplies ? 'adopted or is preparing a' : selectedCountry === 'JPN' ? 'a mandatory average target per manufacturer instead of a' : mandatoryMeps ? 'a mandatory' : anyMeps ? 'a voluntary' : 'no'} minimum efficiency standard for ${applianceLabel}${anyLabel ? `${anyMeps ? ' and' : ', but'} an energy label` : ''}${latestYear ? `, last adopted or revised in ${latestYear}` : ''}.${anyMeps && !mepsApplies ? ' The standard is not confirmed as in force.' : ''}`;

  // MEPS level(s) from the July 2026 review. "Current" = latest record whose
  // status is in force; its start year is the first year of that unchanged
  // level (the dataset repeats flat continuation points). "Next" = the first
  // adopted-but-not-yet-effective step after it.
  $: levelRows = (() => {
    const codes = TIMELINE_CODES[EU.has(selectedCountry) ? 'EUN' : selectedCountry];
    if (!codes || !applianceMeta.timeline) return [];
    return codes.flatMap(code => {
      const recs = effectiveTimeline
        .filter(t => t.country_code === code && t.appliance_type === applianceMeta.timeline && t.meps_level_national != null)
        .sort((a, b) => a.year - b.year);
      if (!recs.length) return [];
      const inForce = recs.filter(t => t.status === 'in_force');
      const current = inForce.length ? inForce[inForce.length - 1] : null;
      let since = current?.year ?? null;
      if (current) {
        for (const t of [...inForce].reverse()) {
          if (t.meps_level_national === current.meps_level_national && t.metric_name === current.metric_name) since = t.year;
          else break;
        }
      }
      const next = recs.find(t => (t.status ?? '').startsWith('adopted_future') && (!current || t.year > current.year)) ?? null;
      return [{ name: recs[0].country_name, current, since, next, nextEstimated: (next?.status ?? '').includes('estimated') }];
    });
  })();

  // Values that are not a plain limit in force for every model (checked against the legal texts, December 2026)
  const LEVEL_WORDS: Record<string, { title: string; since: string; next?: string }> = {
    IND: { title: 'Lowest star class', since: 'in force since', next: ' for fixed-speed units, while inverter units need more than 4.29' },
    JPN: { title: 'Average efficiency that each manufacturer has to reach', since: 'in force since' },
    NGA: { title: 'Value of the older standard, which was not enforced', since: 'published in', next: ' (lowest class of the draft label, not confirmed as the legal minimum)' }
  };

  // Plain words for the instrument, the obligation and the status in the CLASP records
  const kind = (r: Meps) => [isMeps(r) && 'Minimum standard', isLabel(r) && 'energy label'].filter(Boolean).join(' and ').replace(/^e/, 'E') || (r.policy_instrument ?? '');
  const statusWord = (r: Meps) => {
    const s = (r.status ?? '').toLowerCase();
    return s.includes('superseded') ? 'replaced by a newer rule' : s.includes('force') || s === 'mandatory' ? 'in force' : s.includes('development') ? 'in preparation' : s.includes('adopted') ? 'not confirmed as in force' : '';
  };
  const describe = (r: Meps) => [
    `${kind(r)}${/^(voluntary|mandatory)$/i.test(r.requirement_type ?? '') ? ` (${r.requirement_type!.toLowerCase()})` : ''}`, statusWord(r),
    r.year_adopted && `adopted ${r.year_adopted}`, r.year_revised && r.year_revised !== r.year_adopted && `revised ${r.year_revised}`
  ].filter(Boolean).join(', ');
  // The unit in words; the national name stays for readers who know it
  const unit = (m?: string | null) => (m ?? '').replace(/\s*\(.*$/, '');

  const isUrl = (s?: string | null) => !!s && /^https?:\/\//.test(s);
</script>

<div class="ml-card">
  <div class="ml-head">
    <div class="ml-title"><i class="fa-solid fa-magnifying-glass"></i> Look up a country's standards</div>
    <p class="ml-sub">Choose a country and an appliance to see which rules apply.</p>
  </div>

  <div class="ml-controls">
    <label class="ml-field">
      <span>Country</span>
      <select bind:value={selectedCountry}>
        {#each countryOptions as c (c.code)}
          <option value={c.code}>{c.name}</option>
        {/each}
      </select>
    </label>
    <label class="ml-field">
      <span>Appliance</span>
      <select bind:value={selectedAppliance}>
        {#each APPLIANCES as a (a.value)}
          <option value={a.value}>{a.label}</option>
        {/each}
      </select>
    </label>
  </div>

  {#if mepsData.length === 0}
    <p class="ml-empty">Loading policy data…</p>
  {:else}
    <p class="ml-summary">{summary}</p>

    {#each levelRows as row}
      <div class="ml-level">
        <div class="ml-level-label">{LEVEL_WORDS[selectedCountry]?.title ?? 'Lowest efficiency allowed'}{levelRows.length > 1 ? ` (${row.name.replace('(South)', '(Southeast and Southwest)').replace('(North)', '(other regions)')})` : ''}</div>
        {#if row.current}
          <div class="ml-level-value">
            {row.current.meps_level_national} <span class="ml-metric">{unit(row.current.metric_name)}</span>
            <span class="ml-year">{LEVEL_WORDS[selectedCountry]?.since ?? 'in force since'} {row.since}</span>
          </div>
          {#if row.current.standard_version}<div class="ml-std">Rule: {row.current.standard_version}</div>{/if}
        {:else}
          <div class="ml-std">We have no national value in force on record.</div>
        {/if}
        {#if row.next}
          <div class="ml-next">
            Next step: {row.next.meps_level_national} {unit(row.next.metric_name)} from {row.next.year}{row.nextEstimated ? ' (HEAT estimate, because the official value is not published yet)' : ''}{LEVEL_WORDS[selectedCountry]?.next ?? ''}
          </div>
        {/if}
        {#if row.current?.source_url || row.next?.source_url}
          <a class="ml-link" href={row.current?.source_url ?? row.next?.source_url} target="_blank" rel="noopener noreferrer">Source <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        {/if}
      </div>
    {/each}

    {#if records.length}
      {#if levelRows.length}<p class="ml-sub ml-list-note">The list below comes from the CLASP policy database, corrected where our check of the laws in December 2026 found an error.</p>{/if}
      <ul class="ml-list">
        {#each records as r}
          <li>
            <div class="ml-rec-name">{r.policy_name ?? r.policy_instrument}</div>
            <div class="ml-rec-meta">
              <span>{describe(r)}</span>
              {#if isUrl(r.notes)}<a class="ml-link" href={r.notes} target="_blank" rel="noopener noreferrer">CLASP record <i class="fa-solid fa-arrow-up-right-from-square"></i></a>{/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}

  <p class="ml-caveat">
    <i class="fa-solid fa-triangle-exclamation"></i>
    Each country measures efficiency in its own way, for example as CSPF, ISEER, NSEER or EER, so do not compare these numbers between countries. The chart below converts them to one scale. Sources: CLASP Policy Resource Center for the rules, HEAT review of the legal texts (July 2026, Brazil and Saudi Arabia December 2026) for the values.
  </p>
</div>

<style>
  .ml-card {
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 1.25rem 1.4rem;
    margin-top: 1.25rem;
  }
  .ml-title { font-weight: 800; color: #0f172a; font-size: 1.05rem; }
  .ml-title i { color: #d97706; margin-right: 0.4rem; }
  .ml-sub { margin: 0.25rem 0 0; color: #475569; font-size: 0.85rem; }
  .ml-list-note { margin: 0.75rem 0; }
  .ml-controls { display: flex; gap: 1rem; flex-wrap: wrap; margin: 1rem 0; }
  .ml-field { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.04em; }
  .ml-field select {
    min-width: 14rem;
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
  .ml-field select:focus-visible { outline: 2px solid #d97706; outline-offset: 1px; }
  .ml-summary { font-size: 0.95rem; color: #0f172a; font-weight: 600; margin: 0 0 0.75rem; }
  .ml-empty { color: #64748b; font-size: 0.85rem; }
  .ml-level { border-left: 3px solid #d97706; padding: 0.25rem 0 0.25rem 1rem; margin-bottom: 0.75rem; }
  .ml-level-label { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #2d7d5a; }
  .ml-level-value { font-size: 1.3rem; font-weight: 800; color: #0f172a; }
  .ml-metric { font-size: 0.85rem; font-weight: 700; color: #334155; }
  .ml-year { font-size: 0.8rem; font-weight: 600; color: #475569; margin-left: 0.4rem; }
  .ml-std, .ml-next { font-size: 0.8rem; color: #334155; margin-top: 0.15rem; }
  .ml-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
  .ml-list li { border-top: 1px solid #e2e8f0; padding: 0.6rem 0 0.1rem; }
  .ml-rec-name { font-weight: 700; font-size: 0.88rem; color: #0f172a; }
  .ml-rec-meta { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; font-size: 0.75rem; color: #475569; margin-top: 0.25rem; }
  .ml-link { color: #0369a1; font-weight: 600; font-size: 0.75rem; text-decoration: none; }
  .ml-link i { font-size: 0.75rem; }
  .ml-caveat { margin: 1rem 0 0; font-size: 0.78rem; color: #475569; display: flex; gap: 0.45rem; align-items: flex-start; }
  .ml-caveat i { color: #b45309; margin-top: 0.15rem; }
</style>
