<script lang="ts">
  import MepsPillar from '$lib/components/pillars/MepsPillar.svelte';
  import { pillarModalOpen } from '$lib/stores/ui';
  import { completeMeps } from '$lib/data/meps-rules';
  import type { PageData } from './$types';

  export let data: PageData;

  // Region/equipment summaries from MEPS records. The instrument (MEPS vs
  // label) lives in policy_instrument; requirement_type holds
  // Mandatory/Voluntary, so it must not be used here (ME-35). Counts are
  // unique countries, matching the pillar's own classification.
  const isMeps = (r: { policy_instrument?: string | null }) =>
    !!(r.policy_instrument?.includes('MEPS') || r.policy_instrument?.includes('Minimum Performance Standard'));
  const isLabel = (r: { policy_instrument?: string | null }) => !!r.policy_instrument?.includes('Label');

  $: mepsRegionData = (() => {
    const regionMap = new Map<string, { meps: Set<string>; labels: Set<string>; all: Set<string> }>();
    (data.meps ?? []).forEach((r) => {
      if (!r.region) return;
      if (!regionMap.has(r.region)) regionMap.set(r.region, { meps: new Set(), labels: new Set(), all: new Set() });
      const entry = regionMap.get(r.region)!;
      entry.all.add(r.country_code);
      if (isMeps(r)) entry.meps.add(r.country_code);
      if (isLabel(r)) entry.labels.add(r.country_code);
    });
    return Array.from(regionMap.entries()).map(([name, v]) => ({ name, meps: v.meps.size, labels: v.labels.size, total: v.all.size }));
  })();

  $: mepsEquipmentData = (() => {
    const typeMap = new Map<string, { meps: Set<string>; labels: Set<string> }>();
    (data.meps ?? []).forEach((r) => {
      if (!r.equipment_type) return;
      if (!typeMap.has(r.equipment_type)) typeMap.set(r.equipment_type, { meps: new Set(), labels: new Set() });
      const entry = typeMap.get(r.equipment_type)!;
      if (isMeps(r)) entry.meps.add(r.country_code);
      if (isLabel(r)) entry.labels.add(r.country_code);
    });
    return Array.from(typeMap.entries()).map(([type, v]) => ({ type, meps: v.meps.size, labels: v.labels.size }));
  })();
</script>

<MepsPillar
  active={true}
  mepsData={completeMeps(data.meps ?? [])}
  countries={data.countries ?? []}
  {mepsRegionData}
  {mepsEquipmentData}
  mepsShowRegionCard={true}
  mepsEquipmentCountryHtml=""
  mepsTimeline={data.mepsTimeline ?? []}
  mepsLevels={data.mepsLevels ?? []}
  onPillarInfoClick={() => pillarModalOpen.set(true)}
/>
