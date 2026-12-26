<!--
  ActionAreas.svelte
  The table under the five-step chart of the Strategic Summary: one row per step, in the same order.
  "Who can act" and "What funding can do" are HEAT's reading
  of the measures in UNEP Global Cooling Watch 2025, not a quote; the note under the table says so.
-->
<script lang="ts">
  import { COOLING_STEPS } from '$lib/data/cooling-steps';
  import { sitePage } from '$lib/data/site-map';

  type Area = { what: string; gap: string; source: string; url: string; act: string; fund: string; page: string };
  const GCW = 'https://www.unep.org/resources/global-cooling-watch-2025';
  // same order as COOLING_STEPS
  const AREAS: Area[] = [
    {
      what: 'Shade, insulation and reflective roofs keep buildings cooler, so they need less cooling from machines.',
      gap: 'Only 19 countries require shading in their building codes for homes.', source: 'UNEP, 2025', url: GCW,
      act: 'Building ministries and cities make these measures part of their building rules and check them.',
      fund: 'Grants can pay for better rules and for inspectors, before new homes are built.', page: 'policy',
    },
    {
      what: 'Fans, and coolers that work with evaporating water, replace air conditioners or run together with them.',
      gap: 'Only 20 countries in the CLASP database have a binding efficiency standard for fans.', source: 'CLASP, 2026, counted by HEAT', url: 'https://cprc-clasp.ngo/',
      act: 'Energy ministries set standards for fans. Public buyers choose efficient ones.',
      fund: 'Grants can set up joint purchasing by cities and power companies, so that efficient fans cost less.', page: 'meps',
    },
    {
      what: 'Better appliances give the same cooling with less electricity.',
      gap: 'Worldwide, the average new air conditioner uses about twice as much electricity as the best models available, for the same cooling.', source: 'IEA, 2025', url: 'https://www.iea.org/commentaries/staying-cool-without-overheating-the-energy-system',
      act: 'Governments raise their minimum standards. Manufacturers stop selling the least efficient models.',
      fund: 'Funding can equip test laboratories and help households where efficient models cost more.', page: 'meps',
    },
    {
      what: 'Countries phase down climate-warming refrigerants faster than the Kigali Amendment, the global agreement on these gases, requires.',
      gap: 'Of the 83 developing countries with a plan approved up to 2025, only 30 go beyond the first cut that the Kigali Amendment requires.', source: 'Multilateral Fund, meeting reports, counted by HEAT', url: 'https://www.multilateralfund.org/meetings',
      act: 'Environment ministries set tighter limits. Manufacturers change their products.',
      fund: 'Funding can help factories to switch and train technicians to prevent leaks.', page: 'kigali',
    },
    {
      what: 'Wind, solar and other clean sources replace fossil fuels.',
      gap: 'In 2025, 57% of the world\'s electricity still came from fossil fuels.', source: 'Ember, 2026', url: 'https://ember-energy.org/latest-insights/global-electricity-review-2026/electricity-demand-and-supply-trends',
      act: 'Energy ministries and power companies replace fossil power plants.',
      fund: 'Low-interest loans and guarantees can help power companies in hot countries to build solar and wind power.', page: 'emissions',
    },
  ];
  const name = (view: string) => sitePage(view)?.label.replace(/^\d\. /, '');
</script>

<table class="areas">
  <thead>
    <tr><th scope="col">Step</th><th scope="col">What is missing today</th><th scope="col">Who can act</th><th scope="col">What funding can do</th></tr>
  </thead>
  <tbody>
    {#each COOLING_STEPS as s, i}
      {@const a = AREAS[i]}
      <tr>
        <th scope="row">
          <span class="area-name">{i + 1}. {s.name}</span>
          <span class="area-what">{a.what}</span>
          <a href="/dashboard/{a.page}">{name(a.page)} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </th>
        <td><b class="area-head">What is missing today</b>{a.gap} <a class="area-src" href={a.url} target="_blank" rel="noopener noreferrer">{a.source}</a></td>
        <td><b class="area-head">Who can act</b>{a.act}</td>
        <td><b class="area-head">What funding can do</b>{a.fund}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .areas { width: 100%; border-collapse: collapse; margin: 28px 0 12px; table-layout: fixed; }
  th, td { text-align: left; vertical-align: top; padding: 14px 24px 14px 0; border-bottom: 1px solid #e2e8f0; font-size: 0.92rem; line-height: 1.55; color: #1e293b; font-weight: 400; }
  th:last-child, td:last-child { padding-right: 0; }
  thead th { font-size: 0.85rem; font-weight: 800; color: #475569; padding-top: 0; border-bottom: 1px solid #cbd5e1; }
  .area-name { display: block; font-size: 1rem; font-weight: 800; color: #0f172a; line-height: 1.35; }
  .area-what { display: block; font-size: 0.85rem; color: #475569; line-height: 1.5; margin-top: 2px; }
  th a { display: inline-block; font-size: 0.85rem; font-weight: 700; color: var(--ct); text-decoration: none; padding: 4px 0; }
  th a:hover { text-decoration: underline; }
  .area-src { display: block; font-size: 0.78rem; color: #0369a1; text-decoration: underline; text-underline-offset: 2px; padding: 4px 0; width: fit-content; }
  .area-head { display: none; }

  @media (max-width: 768px) {
    .areas, tbody, tr, th, td { display: block; }
    thead { display: none; }
    tr { padding: 16px 0; border-bottom: 1px solid #e2e8f0; }
    tbody tr:first-child { border-top: 1px solid #cbd5e1; }
    th, td { padding: 0; border: none; }
    td { margin-top: 10px; }
    th a { padding: 6px 0; }
    .area-head { display: block; font-size: 0.82rem; font-weight: 800; color: #475569; }
  }
</style>
