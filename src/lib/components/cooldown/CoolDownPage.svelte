<!--
  CoolDownPage.svelte
  Landing page of the new design (30 Dec 2026). The current design keeps ProgressPillar.svelte.
  Story: purpose, challenge, progress since 2020, cause, five connected questions, goal, news.
  All five topics start in 2020. Figures come from $lib/data/cool-progress.ts (emissions and JRAIA from the database).
  JRAIA figures are never written into this file.
-->
<script lang="ts">
  import './cool-down.css';
  import { onMount } from 'svelte';
  import Village from './Village.svelte';
  import YearChart from './YearChart.svelte';
  import { loadHouseholdYears, loadJraiaRegionalData, household } from '$lib/services/dashboard-data';
  import { storyStep, type StoryStep } from '$lib/data/story';
  import { YEARS, AT_HIGH_RISK, ALL_COUNTRIES, LOW_GWP, PLEDGE_POINTS, emissionsByYear, jraiaByYear, wayDone } from '$lib/data/cool-progress';
  import { globalCoolingPledge as gcp } from '$lib/data/partner-data';
  import { COOLING_2022, COOLING_BAU, COOLING_STEPS, afterStep } from '$lib/data/cooling-steps';
  import { partnerNews } from '$lib/data/partner-news';
  import { HEAT_SCENARIO_NAMES } from '$lib/components/shared/config';

  // Sources: the partners stand in front, our own model is explained in "Sources and method"
  type Source = { links: [string, string][]; rest: string; lead?: string };
  const GCW = 'https://www.unep.org/resources/global-cooling-watch-2025';
  const SEFORALL = 'https://www.seforall.org/global-cooling-access';
  const JRAIA: Source = { links: [['JRAIA', 'https://www.jraia.or.jp/english/']], rest: ', six world regions' };
  const MODEL: Source = { lead: 'Data: ', links: [['CLASP', 'https://www.clasp.ngo/tools/mepsy/'], ['IEA', 'https://www.iea.org/reports/the-future-of-cooling'], ['Ember', 'https://ember-energy.org/data/yearly-electricity-data/'], ['Green Cooling Initiative', 'https://www.green-cooling-initiative.org/country-data']], rest: ' (model calculation, 183 countries)' };
  const PARTNERS = [
    ['cool-coalition.png', 'Cool Coalition', 'https://coolcoalition.org'],
    ['seforall-logo.jpg', 'Sustainable Energy for All', 'https://www.seforall.org'],
    ['clasp-logo.png', 'CLASP', 'https://www.clasp.ngo'],
    ['u4e-logo.png', 'United for Efficiency', 'https://united4efficiency.org'],
    ['iea-logo.png', 'IEA', 'https://www.iea.org'],
    ['giz-logo.png', 'GIZ Proklima', 'https://www.green-cooling-initiative.org'],
    ['cpr-logo-dark.png', 'Climate Policy Radar', 'https://www.climatepolicyradar.org'],
  ];

  type Topic = StoryStep & {
    what: string; goal: string; source: Source; unit: string;
    change: string; small?: string; from: string; to: string; suffix?: string; way: number; points: { at: number; value: number }[];
    upIsGood: boolean; estimated?: boolean; endLabel?: string; note?: string;
    answer: string; tone: string; text: string;
  };

  let emissions: ReturnType<typeof emissionsByYear> = null;
  let jraia: ReturnType<typeof jraiaByYear> = null;
  let loading = true;
  onMount(async () => {
    const [h, j] = await Promise.all([loadHouseholdYears(YEARS).catch(() => []), loadJraiaRegionalData().catch(() => [])]);
    emissions = emissionsByYear(h);
    jraia = jraiaByYear(j);
    loading = false;
  });

  const whole = (v: number) => Math.round(v).toLocaleString('en-US');
  const signed = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}`;
  const change = (v: number[]) => (v[v.length - 1] / v[0] - 1) * 100;
  const line = (v: number[]) => v.map((value, at) => ({ at, value }));
  const last = (v: number[]) => v[v.length - 1];
  const bn = (v: number) => `${(v / 1000).toFixed(2)} bn`;
  const fifty = (v: number) => (Math.round(v / 50) * 50).toLocaleString('en-US');
  const wayText = (w: number) => (w < 0 ? `${Math.abs(Math.round(w))}% further away` : `${Math.round(w)}% of the way`);
  const AMBER = '#8a5200', GREEN = '#1d6f52', RED = '#a82c12';

  $: topics = [
    emissions && {
      ...storyStep('emissions'), goal: 'Zero emissions',
      what: 'CO₂e a year from cooling at home', unit: 'Mt CO₂e a year', source: MODEL,
      change: `${signed(change(emissions.total))}%`, from: whole(emissions.total[0]), to: whole(last(emissions.total)), suffix: ' Mt',
      way: wayDone(emissions.total[0], last(emissions.total), 0), points: line(emissions.total), upIsGood: false,
      answer: 'Not yet.', tone: RED,
      text: `Air conditioners, refrigerators and fans in homes emitted ${whole(last(emissions.total))} Mt CO₂e in 2025, ${Math.round(change(emissions.total))}% more than in 2020. The rise comes mainly from air conditioners.`,
    },
    jraia && {
      ...storyStep('meps'), goal: 'Inverters in all new units',
      what: 'of new home split air conditioners have an inverter', unit: 'Share of new units with an inverter', source: JRAIA,
      change: signed(Math.round(last(jraia.inverter)) - Math.round(jraia.inverter[0])), small: 'points',
      from: `${Math.round(jraia.inverter[0])}%*`, to: `${Math.round(last(jraia.inverter))}%`,
      way: wayDone(jraia.inverter[0], last(jraia.inverter), 100), points: line(jraia.inverter), upIsGood: true, estimated: true,
      answer: 'Yes, but progress has stalled.', tone: AMBER,
      text: `An inverter lets an air conditioner run at lower speed, which saves electricity. In 2025, ${Math.round(last(jraia.inverter))}% of new home split units had one, up from ${Math.round(jraia.inverter[0])}%* in 2020. There has been no gain since 2022.`,
    },
    jraia && {
      ...storyStep('kigali'), goal: `GWP below ${LOW_GWP}`,
      what: 'average refrigerant GWP of new home split air conditioners', unit: 'Average GWP', source: JRAIA,
      change: `${signed(change(jraia.gwp))}%`, from: `${fifty(jraia.gwp[0])}*`, to: whole(last(jraia.gwp)),
      way: wayDone(jraia.gwp[0], last(jraia.gwp), LOW_GWP), points: line(jraia.gwp), upIsGood: false, estimated: true,
      answer: 'Yes, much less.', tone: GREEN,
      text: `The average warming effect (GWP) of the refrigerant in new home split units fell by ${Math.abs(Math.round(change(jraia.gwp)))}%, from ${fifty(jraia.gwp[0])}* to ${whole(last(jraia.gwp))}. Most of this happened by 2023.`,
    },
    {
      ...storyStep('access'), goal: 'Nobody at high risk',
      what: 'people at high risk from lack of cooling', unit: 'People at high risk', source: { links: [['SEforALL', SEFORALL]], rest: ', 2026, 77 countries' },
      change: `${signed(change(AT_HIGH_RISK))}%`, from: bn(AT_HIGH_RISK[0]), to: bn(last(AT_HIGH_RISK)),
      way: wayDone(AT_HIGH_RISK[0], last(AT_HIGH_RISK), 0), points: line(AT_HIGH_RISK), upIsGood: false,
      answer: 'Hardly more than in 2020.', tone: AMBER,
      text: `${(last(AT_HIGH_RISK) / 1000).toFixed(2)} billion people in 77 countries are at high risk because they lack cooling. That is ${Math.round(AT_HIGH_RISK[0] - last(AT_HIGH_RISK))} million fewer than in 2020, but the number has risen again since 2023.`,
    },
    {
      ...storyStep('policy'), goal: `All ${ALL_COUNTRIES} countries`,
      what: 'countries in the Global Cooling Pledge', unit: 'Countries in the pledge', source: { links: [['UNEP Cool Coalition', 'https://coolcoalition.org/global-cooling-pledge/']], rest: ', October 2026' },
      change: `+${gcp.signatoryCountries}`, from: '0', to: `${gcp.signatoryCountries}`, suffix: ` of ${ALL_COUNTRIES}`,
      way: wayDone(0, gcp.signatoryCountries, ALL_COUNTRIES), points: PLEDGE_POINTS, upIsGood: true, endLabel: 'now',
      note: `${gcp.signatoryCountriesAtLaunch} at launch, Dec 2023`,
      answer: 'More and more.', tone: GREEN,
      text: `${gcp.signatoryCountries} of ${ALL_COUNTRIES} countries have joined the Global Cooling Pledge, which began in December 2023. Together they aim to cut emissions from all cooling by 68% by 2050, compared with 2022.`,
    },
  ].filter(Boolean) as Topic[];

  $: complete = topics.length === 5;
  $: p = emissions?.products;
  $: biggest = p ? Math.max(p.AC.from + p.REF.from + p.FAN.from, p.AC.to + p.REF.to + p.FAN.to) : 1;
  $: bars = p ? [{ year: 2020, v: [p.AC.from, p.REF.from, p.FAN.from] }, { year: 2025, v: [p.AC.to, p.REF.to, p.FAN.to] }] : [];
  $: products = p ? [
    { c: 'a', name: 'Air conditioners', v: p.AC, text: $household ? `In “${HEAT_SCENARIO_NAMES.BAU}”, their emissions would be ${(1 + $household.productGrowth.AC / 100).toFixed(1)} times as high in 2050 as in 2025.` : '' },
    { c: 'r', name: 'Refrigerators', v: p.REF, text: 'A new one in the EU used 62% less electricity in 2020 than in 1990 (European Commission).' },
    { c: 'f', name: 'Fans', v: p.FAN, text: 'A brushless motor halves the electricity of a ceiling fan (LBNL, 2013).' },
  ] : [];
  const news = partnerNews.filter(n => n.section === 'headlines').slice(0, 3);
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const atEnd = afterStep(COOLING_STEPS.length - 1).toFixed(1);
  const pos = (way: number) => `calc(var(--t) + var(--h)*${way / 100})`;
  const ESTIMATE = 'Estimate. JRAIA published no figures for 2018 to 2020, so these two 2020 values are calculated from the years 2017 and 2021.';
</script>

<div class="cool-frame">
<div class="cool-down">
  <header class="hero">
    <div class="w">
      <div class="open">
        <div>
          <h1>Cooling for everyone, without heating the planet</h1>
          <p><b>CoolProgress tracks the world’s progress towards sustainable cooling: efficient, climate-friendly and accessible to all.</b></p>
          <p>As temperatures rise, more people need cooling. If we get it right, cooling protects health and food without warming the planet further. We show what has improved, where progress is slow and where action is needed most.</p>
        </div>
        <Village />
      </div>
      <h2 class="chal">The cooling challenge</h2>
      <ul class="why">
        <li><b>{(last(AT_HIGH_RISK) / 1000).toFixed(2)} billion people</b>in 77 countries are at high risk because they lack access to cooling.<small><a href={SEFORALL} target="_blank" rel="noopener noreferrer">SEforALL, 2026</a>, value for 2025</small></li>
        <li><b>About 7%</b>of global greenhouse gas emissions already come from cooling.<small>{COOLING_2022} of 57.4 Gt in 2022 (<a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, 2025</a> and <a href="https://www.unep.org/resources/emissions-gap-report-2023" target="_blank" rel="noopener noreferrer">UNEP, 2023</a>)</small></li>
        <li><b>{COOLING_2022} to {COOLING_BAU} Gt</b>is how yearly emissions from cooling would rise between 2022 and 2050 without extra effort.<small><a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, 2025</a>, CO₂e, projection</small></li>
      </ul>
      <div class="mid2">
        <h2>How far have we come since 2020?</h2>
        <p>Five questions show the progress towards sustainable cooling. Each thermometer starts at 2020 and falls towards its goal. The bulb shows how much of the way is done.</p>
        {#if !loading && !complete}<p><b>Some figures could not be loaded. Please reload the page.</b></p>{/if}
      </div>
    </div>
    <div class="field">
      <div class="hs" style="top:0;height:var(--t)"><svg viewBox="0 0 1440 124" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2C120 2 120 18 240 18S360 2 480 2S600 18 720 18S840 2 960 2S1080 18 1200 18S1320 2 1440 2V124H0Z" fill="#f48d72" />
        <path d="M0 54C180 54 180 38 360 38S540 54 720 54S900 38 1080 38S1260 54 1440 54V124H0Z" fill="#f7ab95" />
        <path d="M0 77C120 77 120 91 240 91S360 77 480 77S600 91 720 91S840 77 960 77S1080 91 1200 91S1320 77 1440 77V124H0Z" fill="#fac8b8" />
      </svg></div>
      <div class="hs mid"></div>
      <div class="hs" style="top:calc(var(--t) + var(--h));bottom:0;background:#1d6b78"></div>
      <span class="further">Further away than in 2020 ↑</span>
      <div class="line20"><b>2020</b></div>
      {#each [20, 40, 60, 80] as level}<span class="lvl" style="top:{pos(level)}">{level}%</span>{/each}
      <div class="w"><div class="cols">
        {#each topics as t (t.view)}
          <article class="col" class:hot={t.way < 0}>
            <h2><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html t.icon}</svg>{t.short}</h2>
            <p class="q">{t.question}</p>
            {#if t.way >= 0}
              <div class="tube" style="top:calc(var(--t) + 1px);height:calc(var(--h)*{t.way / 100})"></div>
            {/if}
            <div class="bulb" style="top:calc({pos(t.way)} - 27px)">{Math.abs(Math.round(t.way))}%</div>
            <div class="todo" style="top:calc({pos(Math.max(t.way, 0))} + {t.way > 0 ? 27 : 2}px);bottom:calc(100% - var(--t) - var(--h))"></div>
            <div class="end"></div>
            <div class="txt">
              <p class="big">{t.change}{#if t.small}<small>{t.small}</small>{/if}</p>
              <p class="from">{t.from} to {t.to}{t.suffix ?? ''}</p>
              <p class="what">{t.what}</p>
              <p class="way">{wayText(t.way)}</p>
              <a class="xp" href="/dashboard/{t.view}">Explore →</a>
            </div>
            <p class="goal"><span>Goal</span>{t.goal}</p>
          </article>
        {/each}
      </div></div>
      <p class="gm m">Goal</p>
    </div>
  </header>

  <div class="w m">
    <ul class="ml">
      {#each topics as t (t.view)}
        <li><a href="/dashboard/{t.view}">
          <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html t.icon}</svg>
          <b class="n">{t.short}</b><b class="v">{t.change}{t.small ? ` ${t.small}` : ''}</b><span>{t.question} {wayText(t.way)}. <u>Explore</u></span>
        </a></li>
      {/each}
    </ul>
  </div>

  {#if p}
    <div class="pr" style="margin-top:0"><div class="w two">
      <div>
        <h2 class="s">Air conditioners cause the rise</h2>
        <p class="sub">CoolProgress looks closely at three products people use at home. Emissions from air conditioners grew by {whole(p.AC.to - p.AC.from)} Mt between 2020 and 2025. Emissions from refrigerators fell by {whole(p.REF.from - p.REF.to)} Mt.</p>
        <p class="src">CO₂e a year from cooling at home, electricity and refrigerants. {MODEL.lead ?? ''}{#each MODEL.links as [name, url], n}{n ? (n === MODEL.links.length - 1 ? ' and ' : ', ') : ''}<a href={url} target="_blank" rel="noopener noreferrer">{name}</a>{/each}.</p>
      </div>
      <div>
        {#each bars as b}
          <div class="bar">{b.year}<div class="st" style="width:{(b.v[0] + b.v[1] + b.v[2]) / biggest * 100}%">
            {#each b.v as v, i}<i class={['a', 'r', 'f'][i]} style="flex:{v}">{whole(v)}{b.year === 2025 && i < 2 ? ' Mt' : ''}</i>{/each}
          </div></div>
        {/each}
        <div class="key">
          {#each products as x}<div><span><i class={x.c}></i>{x.name}</span><b>{signed((x.v.to / x.v.from - 1) * 100)}%</b><small>{x.text}</small></div>{/each}
        </div>
      </div>
    </div></div>
  {/if}

  <section class="w">
    <h2 class="s">Four of the five answers are better than in 2020. Emissions still rise.</h2>
    <p class="sub">Five topics, one goal: this is the path to efficient, climate-friendly cooling for all.</p>
    <p class="src" style="max-width:70em;margin-top:14px"><b>*</b> {ESTIMATE}</p>
    <ol class="story">
      {#each topics as t, i (t.view)}
        <li class="ch" style="--b:{t.dot};--f:{t.ink ?? '#22303a'};--a:{t.tone}">
          <span class="no"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html t.icon}</svg></span>
          <div>
            <p class="t">{complete ? `${i + 1}. ` : ''}{t.name}</p>
            <h3>{t.question} <em>{t.answer}</em></h3>
            <p>{t.text}</p>
            <p class="nx">{t.next}</p>
            <p><a class="xp" style="margin:0" href="/dashboard/{t.view}">Explore {t.name} →</a></p>
          </div>
          <div>
            <YearChart points={t.points} first={t.from} last={t.to} upIsGood={t.upIsGood} worse={t.way < 0} estimated={t.estimated} endLabel={t.endLabel} note={t.note}
              label="{t.name}: {t.from} in 2020, {t.to} {t.endLabel === 'now' ? 'today' : 'in 2025'}" />
            <p class="src">{t.unit}. {t.source.lead ?? ''}{#each t.source.links as [name, url], n}{n ? (n === t.source.links.length - 1 ? ' and ' : ', ') : ''}<a href={url} target="_blank" rel="noopener noreferrer">{name}</a>{/each}{t.source.rest}{t.estimated ? ', 2020 estimated*' : ''}</p>
          </div>
        </li>
      {/each}
    </ol>
  </section>

  <div class="goalb"><div class="w">
    <h2 class="s">If we get cooling right, people and the climate both gain</h2>
    <p class="sub">The solutions are known: passive cooling, fans, efficient appliances, climate-friendly refrigerants and clean electricity. Together they could bring emissions close to zero, while more people gain access to cooling.</p>
    <ul class="gw">
      <li><b>{COOLING_BAU} to {atEnd} Gt</b>emissions from all cooling in 2050 with all five steps, instead of no extra effort</li>
      <li><b>3 billion</b>more people with better access to cooling by 2050 than without extra effort</li>
      <li><b>US$17 trillion</b>lower energy costs, added up over the years to 2050</li>
    </ul>
    <a class="xp" href="/dashboard/overview">See the five steps and how funding helps →</a>
    <p class="src">Source for all three figures: <a href={GCW} target="_blank" rel="noopener noreferrer">UNEP, Global Cooling Watch 2025</a> (<a href="https://www.unep.org/news-and-stories/press-release/amid-rising-heat-sustainable-cooling-can-slash-emissions-and-save" target="_blank" rel="noopener noreferrer">summary</a>). Projections in CO₂e a year. The {atEnd} Gt include clean electricity. The people and the savings are for the four cooling steps without clean electricity.</p>
  </div></div>

  <section class="w part">
    <h2 class="s">Built on the data and knowledge of our partners</h2>
    <ul>
      {#each PARTNERS as [file, name, url]}<li><a href={url} target="_blank" rel="noopener noreferrer"><img src="/images/{file}" alt={name} loading="lazy"></a></li>{/each}
    </ul>
  </section>

  <section class="w">
    <h2 class="s">Recent cooling news</h2>
    <div class="news">
      {#each news as n (n.id)}
        <article><time datetime={n.date}>{n.dateLabel ?? day(n.date)}</time><h3>{n.headline}</h3><p>{n.summary}</p>
          {#if n.links.length}<a href={n.links[0].url} target="_blank" rel="noopener noreferrer">{n.links[0].label} →</a>{/if}</article>
      {/each}
    </div>
    <p style="margin-top:24px"><a class="xp" href="/dashboard/news">All cooling news →</a></p>
  </section>

  <div class="strip" style="margin-top:80px" aria-hidden="true"><i style="flex:1;background:#c93a1d"></i><i style="flex:2;background:#ef7355"></i><i style="flex:3;background:#fac8b8"></i><i style="flex:2;background:#cfe9c9"></i><i style="flex:3;background:#5fb096"></i><i style="flex:1;background:#1d6b78"></i></div>
  <footer style="margin-top:0"><div class="w">
    <h2 style="margin-bottom:16px">Sources and method</h2>
    <details><summary>How the share of the way to the goal is calculated</summary><p>For each topic we take the distance between the 2020 value and the goal, and show how much of it is covered today. The goals are zero emissions, inverters in all new units, an average refrigerant GWP below {LOW_GWP}, nobody at high risk and all {ALL_COUNTRIES} countries in the pledge. They are our own reference points. Only the Global Cooling Pledge sets an official target: 68% lower emissions from all cooling by 2050 than in 2022.</p></details>
    <details><summary>Which 2020 values are measured and which are estimated</summary><p><b>*</b> {ESTIMATE} The 2017 GWP is a HEAT estimate.</p><p>The 2020 emissions come from the HEAT model for 183 countries, as do the values for later years. The 2020 number of people at high risk is published by SEforALL. The Global Cooling Pledge began in December 2023, so its value for 2020 is zero: {gcp.signatoryCountriesAtLaunch} countries joined at the launch and {gcp.signatoryCountries} had joined by October 2026.</p></details>
    <details><summary>What the emissions cover</summary><p>Air conditioners, refrigerators and fans in homes, with electricity and refrigerants. All cooling together, with shops, offices and the cold chain, emitted {COOLING_2022} Gt in 2022 (UNEP, 2025). UNEP gives no value for 2020. More on the <a href="/dashboard/emissions">Emissions page</a>.</p></details>
    <details><summary>What the JRAIA figures cover</summary><p>New split air conditioners for homes in six world regions, weighted by demand. JRAIA does not publish every region, for example Africa. The 2025 values are JRAIA estimates. An inverter lets the compressor run at lower speed, which saves electricity. GWP is the global warming potential over 100 years. See the <a href="/dashboard/sources">Source Book</a>.</p></details>
  </div></footer>
</div>
</div>
