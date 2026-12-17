/**
 * CoolProgress Dashboard V2 - View Meta (refreshed)
 *
 * Drop-in replacement for the inline `viewMeta` object in +page.svelte.
 * Combines story hooks from pillar-content.ts
 * with the original source attributions (logos, URLs) and additional
 * partner links from pillar-partner-links.ts.
 *
 * Usage in +page.svelte:
 *   import { viewMetaV2 as viewMeta } from '$lib/data/view-meta-v2';
 */

export interface ViewMetaSource {
	name: string;
	url: string;
	logo?: string;
	logos?: string[];
	logoLarge?: boolean;
}

export interface ViewMetaEntry {
	headline: string;
	subhead: string;
	insight: string;
	entryStat?: string;
	methodology?: string;
	sources: ViewMetaSource[];
}

export type ViewMetaMap = Record<string, ViewMetaEntry>;

export const viewMetaV2: ViewMetaMap = {
	overview: {
		headline: 'Cooling drives about 7% of global greenhouse gas emissions. Without action that reaches 7.2 billion tonnes CO\u2082e a year by 2050.',
		subhead: 'The CoolProgress Dashboard tracks whether the world is on the sustainable cooling pathway.',
		insight:
			'Cooling and refrigeration emitted about 4.1 Gt CO\u2082e in 2022 (UNEP Global Cooling Watch 2025). On current trends this almost doubles to 7.2 Gt a year by 2050. ' +
			'A sustainable cooling pathway (passive cooling, efficient appliances and the Kigali phase-down) brings 2050 emissions 64% below business as usual, ' +
			'or 97% below with rapid power-sector decarbonisation.',
		entryStat: '4.1 Gt CO\u2082e in 2022; sustainable pathway 64% below business as usual by 2050 (UNEP Global Cooling Watch 2025)',
		sources: [
			{
				name: 'HEAT GmbH',
				url: 'https://www.heat-international.de/',
				logo: '/images/heat-logo.png'
			},
			{
				name: 'CLASP',
				url: 'https://www.clasp.ngo/',
				logo: '/images/clasp-logo.png'
			},
			{
				name: 'IEA',
				url: 'https://www.iea.org/reports/the-future-of-cooling',
				logo: '/images/iea-logo.png'
			}
		]
	},

	emissions: {
		headline: 'Cooling emissions almost double by 2050 unless we act now',
		subhead:
			'From 4.1 Gt CO\u2082e in 2022 to 7.2 Gt a year by 2050 under business as usual. A sustainable pathway is 64% below that.',
		insight:
			'The whole cooling sector emitted about 4.1 Gt CO\u2082e in 2022, about two thirds indirect (electricity) and one third direct (refrigerant leaks). ' +
			'Efficient appliances, low-GWP refrigerants and passive cooling bring 2050 emissions 64% below business as usual, ' +
			'or 97% below with rapid power-sector decarbonisation (UNEP Global Cooling Watch 2025).',
		entryStat: '4.1 Gt (2022) to 7.2 Gt (2050, business as usual); sustainable pathway 64% below (UNEP Global Cooling Watch 2025)',
		sources: [
			{
				name: 'HEAT GmbH',
				url: 'https://www.heat-international.de/',
				logo: '/images/heat-logo.png'
			},
			{
				name: 'Mepsy by CLASP',
				url: 'https://www.clasp.ngo/tools/mepsy/',
				logo: '/images/clasp-logo.png'
			},
			{
				name: 'IEA STEPS',
				url: 'https://www.iea.org/reports/world-energy-outlook-2025'
			}
		]
	},

	meps: {
		headline: 'The efficiency gap is one of the cheapest climate solutions we are ignoring',
		subhead: 'The best ACs on sale are up to 5 times more efficient than the worst. Strong MEPS could save about 1,300 TWh a year by 2050.',
		insight:
			'If emerging and developing economies adopted MEPS at the U4E Model Regulation level, they would save about 1,300 TWh of electricity a year by 2050, ' +
			'roughly two thirds of India\u2019s annual electricity output (UN SDSN CEET, Energy Rating Labels brief 2024, based on U4E Country Savings Assessments).',
		entryStat: 'About 1,300 TWh a year by 2050: potential MEPS savings in emerging and developing economies (UN SDSN CEET, Energy Rating Labels brief 2024)',
		sources: [
			{
				name: 'CLASP Policy Resource Center (CPRC)',
				url: 'https://www.clasp.ngo/tools/clasp-policy-resource-center/',
				logo: '/images/clasp-logo.png'
			},
			{
				name: 'United for Efficiency (U4E)',
				url: 'https://united4efficiency.org'
			},
			{
				name: 'U4E Model Regulation Guidelines',
				url: 'https://united4efficiency.org/resources/model-regulation-guidelines/'
			}
		]
	},

	kigali: {
		headline: '175 parties have ratified Kigali. But ratification is not implementation.',
		subhead:
			'Full implementation of the Kigali Amendment avoids up to 0.5\u00B0C of warming by 2100 (0.3 to 0.5\u00B0C), if commitments become refrigerant transitions on the ground.',
		insight:
			'175 parties (174 countries plus the EU) have ratified. Non-A5 countries must reach 15% of baseline by 2036. ' +
			'The transition runs from high-GWP HFCs (R-410A: GWP 2,088, IPCC AR4) toward natural refrigerants (R-290 propane: GWP 3). ' +
			'China and India already manufacture R-290 split ACs at scale. The real test: manufacturing conversion, technician training, and F-gas recovery.',
		entryStat: '175 parties (174 countries plus the EU) have ratified Kigali',
		sources: [
			{
				name: 'UNEP Ozone Secretariat',
				url: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed'
			},
			{
				name: 'MLF Project Database',
				url: 'https://www.multilateralfund.org/about'
			},
			{
				name: 'Kigali Amendment Tracker',
				url: 'https://ozone.unep.org/'
			},
			{
				name: 'Montreal Protocol',
				url: 'https://ozone.unep.org/treaties/montreal-protocol'
			}
		]
	},

	access: {
		headline: 'More than 1 billion people face dangerous heat without cooling',
		subhead:
			'Cooling is health infrastructure. 420,000 die annually from food spoiled by broken cold chains.',
		insight:
			'Urban poor (695M) and rural poor (309M) are most at risk. In Africa, only 5% of households own an AC. ' +
			'40% of food production in Africa is lost post-harvest. Heat stress could reduce global working hours by 2.2% by 2030, equivalent to 80 million jobs. ' +
			'Passive cooling, solar cold chains, and community centers can close the gap sustainably.',
		entryStat: 'More than 1 billion people at high risk; 420,000 deaths a year from unsafe food',
		sources: [
			{
				name: 'SEforALL Chilling Prospects 2025',
				url: 'https://www.seforall.org/data-stories/chilling-prospects-2025',
				logo: '/images/seforall-logo.jpg',
				logoLarge: true
			},
		]
	},

	policy: {
		headline: '71 countries pledged. Fewer than 30% of NDCs mention cooling.',
		subhead:
			'The gap between political commitment and policy implementation is the central challenge of cooling governance.',
		insight:
			'71 nations signed the Global Cooling Pledge at COP28. 49 have MEPS, 37 include cooling in NDCs, 40 have building codes. ' +
			'Yet fewer than 30% of NDCs explicitly mention cooling, and only ~20 countries have completed NCAPs. ' +
			'The most effective NCAPs link directly to NDC targets with funded implementation timelines.',
		entryStat: '76 Global Cooling Pledge countries (Oct 2026); of 72 reporting signatories, 50 include cooling in NDCs and 25 have NCAPs (Nov 2025)',
		sources: [
			{
				name: 'Cool Coalition Pledge',
				url: 'https://coolcoalition.org/global-cooling-pledge/',
				logo: '/images/unep.png',
				logoLarge: true
			},
			{
				name: 'Net Zero Appliances NDC Toolkit',
				url: 'https://www.clasp.ngo/tools/ndc-appliance-efficiency-toolkit/',
				logo: '/images/clasp-logo.png'
			},
			{
				name: 'Find NCAPs at Climate Policy Radar',
				url: 'https://www.climatepolicyradar.org/',
				logo: '/images/cpr-logo-dark.png'
			},
			{
				name: 'SEforALL Cooling for All',
				url: 'https://www.seforall.org/cooling-for-all'
			},
			{
				name: 'Green Climate Fund',
				url: 'https://www.greenclimate.fund'
			}
		]
	}
};
