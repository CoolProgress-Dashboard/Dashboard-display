# Look and feel guide

How every page of the CoolProgress dashboard should look. Read this before you change or add a page, chart or text.
Agreed state: 23 December 2026. Reference pages: Progress and Emissions.

## The short version

1. One page, one storyline, no repetition. Start with the answer, then show the evidence.
2. Use the building blocks that exist. Do not design a new card, button or title.
3. One page colour per page, for accents only. Data colours always mean the same thing.
4. Solid lines only. Mark estimates and projections in words, never with dashes or patterns.
5. Every figure has a year and a source. HEAT's own calculations are named as such.
6. Plain, full sentences. No jargon, no em dashes.
7. It must work on a phone.

## Colours

**Page colours.** Used for the small line above the title, key figures, the short tick above a chart, selected buttons and links to the page. They are set in `src/lib/data/site-map.ts` and, as `--c`, in `src/lib/styles/dashboard.css`. Both must match.

| Page | Colour | Icon |
|---|---|---|
| Progress, Cool News, Give Feedback, Source Book, Key Data Tables, Mind Map | `#15803d` | `fa-gauge-high`, `fa-newspaper`, `fa-comment-dots`, `fa-book`, `fa-table`, `fa-diagram-project` |
| Strategic Summary | `#0369a1` | `fa-compass` |
| 1. Emissions | `#dc2626` | `fa-smog` |
| 2. Product Efficiency | `#d97706` | `fa-bolt` |
| 3. Refrigerant Transition | `#0891b2` | `fa-flask` |
| 4. Access & Vulnerability | `#2d7d5a` | `fa-people-roof` |
| 5. National Plans & Commitments | `#7c3aed` | `fa-scale-balanced` |

For text in the page colour use `var(--ct)`, a darker version that stays readable.

**New design (test, 30 December 2026).** A second look for the whole dashboard. Every page has its own address in it: `/new/emissions` is `/dashboard/emissions` in the new design (`src/hooks.ts`). Write links as `/dashboard/...`; the new design turns them into `/new/...`. A switch at the bottom right opens the same page in the other design. It shows only in a browser that has opened the new design, so the current pages look the same to everybody else. Its files are in `src/lib/components/cooldown/`: `cool-down.css` for the landing page and `cool-theme.css` for all other pages. The address rules are in `src/lib/data/design-path.ts`, the store is `src/lib/stores/design.ts`, and the five questions that link the pillars are in `src/lib/data/story.ts`.

- Font: Hanken Grotesk, also inside charts. Page title 34 to 51 px, section title 28 to 36 px, chart title 21 px, text 18 px, sources and notes 14 to 15 px.
- Each pillar has one band colour: coral, light coral, sand, light green, green. Text on it is always dark (`#22303a`).
- Data colours, contents and order are the same in both designs. Change a text or chart once, in the component.
- Our own model is called "Model calculation" under charts. The method pages name HEAT.

If this design is not chosen, delete the folder, the files named here and this paragraph.

**Neutral colours**

| Use | Colour |
|---|---|
| Titles | `#0f172a` |
| Body text | `#1e293b` |
| Subtitles, labels | `#475569` |
| Sources, notes | `#64748b` |
| Links in sources and notes | `#0369a1` |
| Card and section borders | `#e2e8f0` |
| Button and field borders | `#cbd5e1` |
| Page background, cards | `#f8fafc`, `#ffffff` |

**Meaning colours**

| Meaning | Colour |
|---|---|
| The move is good | `#15803d` with an arrow and the word "Progress" |
| The move is bad | `#b91c1c` with an arrow and the words "Wrong direction" |

The arrow follows the number; the colour says whether that is good. Plain counts have no arrow. Never use colour alone.

**Data colours** live in `src/lib/components/shared/colors.ts`. Import them, do not type them again. Important sets: `APPLIANCE` (air conditioners, fans, refrigerators), `SCENARIO`, `GWP_BAND` (refrigerants, everywhere; a GWP value shown as a key figure also takes the colour of its band, for example 998 in the orange of High, not the pillar colour), `ACCESS_RISK`, `STATUS`, `NO_DATA`. A product, scenario or refrigerant keeps its colour on every page.

**Good or bad on the Progress page.** The five key figures follow one rule (`src/lib/data/progress-status.ts`), never a colour picked by hand. The arrow and its word are green when the figure moves the right way by at least 1% a year, otherwise red ("Too slow" or "Wrong direction"). The number is red when the arrow is red, green from three quarters of the way to the goal, and orange in between. Refrigerants keep the colour of their GWP band.

## Type

IBM Plex Sans everywhere, also inside charts (`CHART_FONT` in `scenario-lines.ts`).

| Element | Size | Weight |
|---|---|---|
| Page title | 2.4rem, phone 1.6rem | 900 |
| Section title (`.sec-title`) | 1.85rem, phone 1.4rem | 800 |
| Chart title | 1.05rem | 800 |
| Key figure | 2.6rem | 900 |
| Introduction | 1.05rem | 500 |
| Body text (`.sec-body`) | 1rem | 400 |
| Chart subtitle | 0.85rem | 400 |
| Source line | 0.78rem | 400 |

Nothing new below 0.75rem. Titles and text are left aligned.

## Page structure

1. **Opening** (`PageLanding.svelte`): small line, title, introduction, at most three key figures. The text is in `site-map.ts`.
2. **Sections** (`.chapter-card`): one title, one short text, one chart or map. A thin line between sections.
3. **Details** in a fold-out (`.page-fold`), closed at the start.
4. **Footnotes and sources** at the end.

- The left menu and the "On this page" bar are the only navigation.
- Text, charts and maps start and end at the same edges: 64px at the sides on a computer, 20px on a phone.
- On the landing page, all five Explore links must be visible without scrolling at 1280 by 800 pixels.
- Say a fact once. If another page explains it, link there.

## Building blocks

| Block | Use it for | Look |
|---|---|---|
| White card | Something the reader operates, such as a country lookup | White, 1px border, 12px corners, no shadow |
| Side note | A remark or a link to more | 3px line on the left in the page colour, no box |
| Button above a chart (`.chart-pill`) | Choosing what a chart shows | Rounded, at least 32px high; the selected one is filled with the page colour |
| Pillar card (`PillarProgressStrip.svelte`) | The five cards on Progress | Newest figure large, arrow, change in words, small trend line that starts at zero |
| Product column | The three key products | 3px line on top, share as a figure, two sentences |

## Charts and maps

- Order: short tick in the page colour, title, subtitle, buttons, chart, source.
- The title says what the reader sees. The subtitle gives unit, years and scope.
- Solid lines, straight between the data years. No smoothing.
- Write value and name at the end of a line instead of a legend, where there is room.
- Bars and small trend lines start at zero.
- Progress charts for inverters and refrigerants show 2017, 2021 and the latest year with data (2025, for North America 2024).
- Map classes are fixed, so a colour means the same amount in every year. Missing data is `NO_DATA`.
- When two pages show different figures for the same topic, say why next to the figure.

## Words

- Short, plain, complete sentences that a reader outside the field understands.
- No em dashes, internal codes, database names or working notes.
- Same names everywhere: air conditioners, refrigerators, fans; Kigali+; Global Cooling Pledge.
- One fixed name per scenario, in charts, texts, tables and downloads:

| Name | What it means, in these words |
|---|---|
| No new policies | The number of units rises. Emissions per kWh of electricity stay at the last measured level, and new units change refrigerant only as seen in sales so far. Laws in force are counted, for example the EU rules for refrigerants and power plants. Use `BAU_MEANING` from `shared/config.ts`. |
| Agreed Kigali steps | As above, with the refrigerant limits agreed under the Kigali Amendment. |
| Kigali+ | As above, with a faster change of refrigerants than agreed. |
| Current policies (IEA) | Electricity gets cleaner as in the Current Policies Scenario of the IEA. |
| Net zero (national targets) | Emission-free electricity by each country's own target year, with Kigali+. Countries without a target follow Current policies (IEA). |
| Net zero (IEA pathway) | Emission-free electricity by the years of the IEA net zero pathway, with Kigali+. |
| Business as usual (UNEP) | Only for UNEP's own scenario, which covers all cooling. Never for our figures. |

- "Electricity emissions" come from power plants, "refrigerant emissions" from leaks and disposal. Do not switch to "indirect" and "direct" in the texts.
- "In homes" is the scope of our figures. Name the scope again next to any figure for all buildings or all cooling.
- State facts: figure, year, unit, scope and source. No judging words such as "dramatic" or "alarming". Say "would" for scenarios and "is" only for measured or reported figures. A cause is named only when a source supports it.
- Write "uncertain" next to the value of a country when the data mark it so, and give the reason in plain words close by.
- Write "HEAT estimate", "HEAT calculation" or "projection" next to the figure.
- Megatons and gigatons always have exactly one decimal: 2,141.9 Mt and 6.1 Gt. Use `mt()` from `shared/config.ts`. Values that would round to 0.0 read "below 0.1". Axis marks may be whole numbers, and a figure quoted from another publication keeps the precision of that publication.
- Numbers in English style: 1,075 and 6.1 Gt. Use "CO₂e", with the small 2.
- Use a published source, such as IEA, UNEP or SEforALL, before an own estimate.

## Phones and accessibility

- No sideways scrolling at 390px width. Columns stack.
- Arrows and icons that carry meaning have a text label.
- Buttons and links can be reached with the keyboard and show a visible outline.
- Movement stops when the reader's device asks for reduced motion.

## Scorecard

Score every new or changed page before it is published. Give each criterion 1 to 10 (10 is best) and a confidence level in percent: how sure you are that another careful reviewer lands within one point. Multiply each score by its weight, add up and divide by 100. Leave out a criterion that does not exist on the page, for example charts on a sign-in page, and divide by the remaining weights.

| No. | Criterion | Weight | 9 to 10 | 5 to 6 | 1 to 3 |
|---|---|---|---|---|---|
| 1 | **Storyline** | 15 | Opens with the answer; each section adds one step; nothing is repeated | Clear topic, but some repetition or a section without a purpose | A collection of charts and texts |
| 2 | **Same building blocks** | 15 | Only existing titles, cards, buttons, fold-outs and source lines | One or two own designs | Looks like another website |
| 3 | **Colour** | 10 | Page colour for accents only; data and meaning colours as in this guide | One colour used with a second meaning | Colours chosen freely |
| 4 | **Type** | 10 | Sizes and weights as in the table; nothing below 0.75rem | A few sizes differ | Several styles for the same element |
| 5 | **Spacing and edges** | 10 | Text, charts and maps share the same edges; even gaps; no holes | One block is out of line | Uneven widths and gaps |
| 6 | **Charts and maps** | 15 | Frame, solid lines, labels at the lines, zero baseline, clear title and unit | Readable, but one rule is missed | Hard to read or misleading |
| 7 | **Figures and sources** | 10 | Every figure has year, unit and source; estimates are named; no contradiction with other pages | A source or year is missing | Figures contradict each other |
| 8 | **Words** | 5 | Plain, short, full sentences; same names as elsewhere | Some jargon | Hard to follow for outsiders |
| 9 | **First view and navigation** | 5 | The main message and the way on are visible without scrolling | The main message needs scrolling | The reader has to search |
| 10 | **Phone and accessibility** | 5 | Works at 390px, by keyboard and without relying on colour | Small flaws on a phone | Cut off or unusable |

**Pass mark:** at least 8.0 in total, and no criterion below 6.

**Stop, whatever the score:** a figure without a source, an estimate that is not marked, two pages that contradict each other without an explanation, dashed lines, sideways scrolling on a phone, or a failing automatic check.

**How to score**

1. Take pictures at 1440, 1280 and 390 pixels width and put them next to Progress and Emissions.
2. Someone who did not make the change scores it. An independent review agent is fine.
3. Write one sentence of evidence for every score below 9.
4. Fix the lowest score with the highest weight first, then score again.
5. Compare with the last score of the same page. A change must not lower it.

Use this form in the pull request or the project notes:

```text
Page:            Date:            Scored by:
1 Storyline __ (__%)  2 Building blocks __ (__%)  3 Colour __ (__%)  4 Type __ (__%)
5 Spacing __ (__%)  6 Charts __ (__%)  7 Figures and sources __ (__%)  8 Words __ (__%)
9 First view __ (__%)  10 Phone __ (__%)
Total: __ of 10 (confidence __%)    Last score: __    Stops: none / ...
Evidence for scores below 9:
```

## Before you publish

1. `npm test`, `npm run check` and `npm run build` pass.
2. Look at the page at 1440, 1280 and 390 pixels width.
3. Fill in the scorecard. The page passes with at least 8.0 and no stop.
4. Show pictures and get approval.

## What is checked automatically

`src/tests/look-and-feel.test.ts` runs with `npm test` and on every pull request. It fails when:

- a dashed or dotted line appears,
- a colour is used that is not in the list of known colours,
- a new font appears,
- the page colours in `site-map.ts`, `dashboard.css` and this guide differ.

**A new colour is needed?** Check first whether an existing one fits. If not, agree on it, then add it to `src/tests/look-and-feel.colors.json` and to this guide.

**Known leftovers.** The code still holds older colours and styles, for example the purple and cyan set and `PillarHeader.svelte`. Do not copy them. When you touch such a place, move it to this guide and remove the colour from the list.
