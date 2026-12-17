<script lang="ts">
  // Each lever links to the dashboard pillar that tracks it (OV-23). Pillar
  // names match the sidebar. Building and passive cooling has no pillar yet.
  const pillars = [
    {
      id: 'access',
      icon: 'fa-people-group',
      color: '#2D7D5A',
      label: 'Access to Cooling',
      description: 'Ensuring cooling for all as a fundamental human right and a life-saving necessity.',
      bullets: [
        'More than 1 billion people face life-threatening heat without adequate cooling',
        'Leapfrogging to efficient, affordable technology bridges the equity gap',
        'Cold chains for food and medicine are as critical as household cooling'
      ],
      route: 'access',
      pillarName: '4. Access & Vulnerability',
      comingSoon: false
    },
    {
      id: 'buildings',
      icon: 'fa-building',
      color: '#64748b',
      label: 'Building & Passive Cooling',
      description: 'Thermally focused building designs (insulation, shading, ventilation, and cool roofs) cut cooling demand at the source while enhancing thermal comfort.',
      bullets: [
        'Passive measures lower indoor temperatures by about 2.2°C on average and save about 29% of cooling energy, at near-zero operating cost (UNEP Global Cooling Watch 2025)',
        'Essential for new construction in fast-urbanising hot-climate regions',
        'First and most cost-effective step in the cooling hierarchy'
      ],
      route: null,
      pillarName: null,
      comingSoon: false
    },
    {
      id: 'kigali',
      icon: 'fa-snowflake',
      color: '#5A8FC2',
      label: 'Climate Friendly Refrigerants',
      description: 'Moving to low- and ultra-low-GWP refrigerants under the Kigali Amendment, and managing them across their lifecycle: a strategic shift that can avoid up to 0.5°C of warming by 2100.',
      bullets: [
        'HFC refrigerants are hundreds to thousands of times more warming than CO₂ per kilogram over 100 years (R-32: 675, R-410A: 2,088; IPCC AR4)',
        'The shift is from high-GWP HFCs, through medium-GWP options such as R-32 (<750), to low-GWP (<150) and ultra-low-GWP (<10) alternatives such as R-290 and R-600a',
        'Lifecycle management, from leak prevention to end-of-life recovery, is as important as the refrigerant choice'
      ],
      route: 'kigali',
      pillarName: '3. Refrigerant Transition',
      comingSoon: false
    },
    {
      id: 'meps',
      icon: 'fa-bolt',
      color: '#D4A843',
      label: 'Energy Efficient Products',
      description: 'Shielding global energy grids by ensuring every unit sold meets a high-efficiency standard.',
      bullets: [
        'The best ACs on sale are up to 5 times as efficient as the least efficient (IEA, 2018)',
        'Minimum energy performance standards (MEPS) and energy labels close the efficiency gap across markets',
        'Prevents a 10 to 15 year lock-in of inefficient stock in growing markets'
      ],
      route: 'meps',
      pillarName: '2. Product Efficiency',
      comingSoon: false
    }
  ];
</script>

<div class="way-forward-section">
  <div class="way-forward-header">
    <span class="way-forward-eyebrow">The Way Forward</span>
    <h2 class="way-forward-title">Four Levers for Sustainable Cooling</h2>
    <p class="way-forward-subtitle">Progress on all four levers is needed to stay on the sustainable pathway. The five dashboard pillars track them: 1. Emissions shows their combined effect, while 2. Product Efficiency, 3. Refrigerant Transition, 4. Access &amp; Vulnerability and 5. National Plans &amp; Commitments follow each lever and the plans behind it.</p>
  </div>

  <div class="way-forward-grid">
    {#each pillars as pillar}
      <div class="way-item" style="--way-color: {pillar.color}">
        <div class="way-accent-bar"></div>
        <div class="way-item-top">
          <div class="way-icon">
            <i class="fa-solid {pillar.icon}"></i>
          </div>
        </div>
        <h3 class="way-title">{pillar.label}</h3>
        <p class="way-desc">{pillar.description}</p>
        <ul class="way-bullets">
          {#each pillar.bullets as bullet}
            <li>{bullet}</li>
          {/each}
        </ul>
        {#if pillar.route}
          <a class="way-link" href={`/dashboard/${pillar.route}`}>Explore {pillar.pillarName} <i class="fa-solid fa-arrow-right"></i></a>
        {:else}
          <span class="way-link way-link-muted">Not yet tracked on a dedicated pillar</span>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .way-forward-section {
    background: transparent;
    border-radius: 0;
    padding: 56px 64px;
  }

  .way-forward-header {
    margin-bottom: 40px;
  }

  .way-forward-eyebrow {
    display: inline-block;
    font-size: 0.82rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #0369a1;
    margin-bottom: 12px;
  }

  .way-forward-title {
    font-size: 1.5rem;
    font-weight: 900;
    color: #0f172a;
    margin: 0 0 8px 0;
    letter-spacing: -0.02em;
  }

  .way-forward-subtitle {
    font-size: 0.9rem;
    font-weight: 500;
    color: #334155;
    margin: 0;
    line-height: 1.6;
  }

  .way-forward-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0;
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 8px;
    overflow: hidden;
    background: rgba(255,255,255,0.55);
  }

  .way-item {
    padding: 0 32px 40px;
    border-right: 1px solid rgba(0,0,0,0.07);
    display: flex;
    flex-direction: column;
    gap: 14px;
    transition: background 0.2s ease;
    position: relative;
    overflow: hidden;
  }

  .way-item:last-child { border-right: none; }

  .way-item:hover {
    background: #f8fafc;
  }

  .way-accent-bar {
    height: 4px;
    background: var(--way-color);
    margin: 0 -32px 28px;
    opacity: 0.75;
    transition: opacity 0.2s ease;
  }

  .way-item:hover .way-accent-bar {
    opacity: 1;
  }

  .way-item-top {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 4px;
  }

  .way-icon {
    width: 64px; height: 64px;
    border-radius: 14px;
    background: color-mix(in srgb, var(--way-color) 14%, transparent);
    color: var(--way-color);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.65rem;
    flex-shrink: 0;
  }

  .way-title {
    font-size: 1.1rem;
    font-weight: 800;
    color: var(--way-color);
    margin: 0;
    line-height: 1.3;
  }

  .way-desc {
    font-size: 0.92rem;
    font-weight: 500;
    color: #1e293b;
    line-height: 1.7;
    margin: 0;
  }

  .way-bullets {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }

  .way-bullets li {
    font-size: 0.84rem;
    color: #475569;
    line-height: 1.5;
    padding-left: 1.1em;
    position: relative;
  }

  .way-bullets li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.55em;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--way-color);
    opacity: 0.75;
  }

  .way-link {
    margin-top: 4px;
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--way-color);
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .way-link:hover { text-decoration: underline; }

  .way-link-muted {
    color: #64748b;
    font-weight: 500;
  }

  @media (max-width: 900px) {
    .way-forward-grid { grid-template-columns: repeat(2, 1fr); }
    .way-item { border-right: 1px solid rgba(0,0,0,0.07); border-bottom: 1px solid rgba(0,0,0,0.07); }
    .way-item:nth-child(even) { border-right: none; }
  }

  @media (max-width: 540px) {
    .way-forward-section { padding: 32px 24px; }
    .way-forward-grid { grid-template-columns: 1fr; }
    .way-item { border-right: none; }
  }
</style>
