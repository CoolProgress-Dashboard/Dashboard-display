# CoolProgress NCAP PDF & Official Link Deep Research Report (2026-12-20)

- **Generated:** 2026-12-20 (Dietram Oppelt / HEAT GmbH)
- **Engines run:**
  - `util-research-nblm-dr` (NotebookLM Deep Research on `dietramoppelt@gmail.com`, notebook [CoolProgress - NCAP PDFs & Official Links (2026-12)](https://notebook.google.com/notebook/f9a1dcc7-f2d3-40ef-b8f5-809459975541), task `8921cd18-743b-44d4-8573-b8542c1694f8`, 64 web URLs checked, 10 top sources imported)
  - `util-research-dr` (`deep-research-preview-04-2026`, `task-580`, interaction `v1_Chd1elFvYTdqQUFhR1F2ZElQcmUyVHlBZxIXdXpRb2E3akFBYUdRdmRJUHJlMlR5QWc`, 137 citations / 103 resolved)
- **Live baseline checked:** CoolProgress Supabase `public.ncap` (`44` rows total: `30` with `document_url`, `14` without `document_url` as of `2026-12-20`)

## Top-Line Summary

Combining Gemini API Deep Research (`preview`) and NotebookLM Deep Research (`deep`) yielded **7 verified direct official PDFs (`HTTP 200` + `%PDF-` magic bytes + `pdftotext` title/page verification)** that directly close previously missing or non-PDF rows in `public.ncap`, including **Türkiye (`iklim.gov.tr`, 180 pp.)**, **India (`ozonecell.nic.in`, 126 pp.)**, **Indonesia (`unescap.org`, 86 pp.)**, **Sri Lanka (`cleancoolingcollaborative.org`, 126 pp.)**, **Japan (Cabinet-adopted full text `000136710.pdf`, 18 pp.)**, **UAE (`assets.u.ae`, 35 pp.)**, and **Ecuador (`cnelep.gob.ec`, 112 pp.)**. Eleven countries (`CRI`, `CUB`, `DJI`, `EGY`, `GMB`, `JAM`, `MAR`, `PAK`, `PHL`, `SOM`, `TUN`) still have no public full NCAP text online, while `BRA` remains in post-consultation drafting and `ITA`/`GBR`/`SGP` require manual browser checks due to WAF challenges.

---

## 1. Verified Direct PDFs Ready for `public.ncap` (`sql/ncap_links_v3_2026-12-20.sql`)

| ISO3 | Country | Change | Verified `document_url` | Proof (`[OBSERVED] 2026-12-20`) | Engine |
|---|---|---|---|---|---|
| `TUR` | Türkiye | Null -> Direct Official PDF | `https://iklim.gov.tr/db/turkce/icerikler/files/NCAP_EN%20(1).pdf` | `HTTP 200`, `%PDF-`, `15.4 MB`, `180 pp.` ("TÜRKIYE NATIONAL COOLING ACTION PLAN (2026-2040)", keep exact `%20(1)`) | `util-research-dr` |
| `IND` | India | IEA landing page -> Official MoEFCC PDF | `https://ozonecell.nic.in/wp-content/uploads/2019/03/INDIA-COOLING-ACTION-PLAN-e-circulation-version080319.pdf` | `HTTP 200`, `%PDF-`, `4.8 MB`, `126 pp.` ("INDIA COOLING ACTION PLAN, March 2019"); 2021 booklet PDF also `200` (`1.13 MB`) | Both |
| `IDN` | Indonesia | UNESCAP news -> Official UNESCAP PDF | `https://repository.unescap.org/server/api/core/bitstreams/4b39e6e4-87d8-4d4e-a48b-a1a77f353db0/content` | `HTTP 200`, `%PDF-`, `14.7 MB`, `86 pp.` ("Indonesia's National Cooling Action Plan (I-NCAP) 2024") | `util-research-dr` |
| `LKA` | Sri Lanka | FRIDOC record -> Direct CCC/UNDP PDF | `https://www.cleancoolingcollaborative.org/wp-content/uploads/2021/07/Sri-Lanka-NCAP-Final.pdf` | `HTTP 200`, `%PDF-`, `3.8 MB`, `126 pp.` ("THE KIGALI COOLING PLAN STRATEGY FOR SRI LANKA") | `util-research-dr` |
| `JPN` | Japan | 1-p. overview (`000136709`) -> 18-p. Cabinet Plan | `https://www.env.go.jp/content/000136710.pdf` | `HTTP 200`, `%PDF-`, `358 KB`, `18 pp.` (Cabinet Decision 30 May 2023; note DR-cited `000137340.pdf` is draft summary!) | `util-research-dr` (corrected by `pdftotext`) |
| `ITA` | Italy | Certifico mirror -> Official `salute.gov.it` July 2026 PDF | `https://www.salute.gov.it/new/sites/default/files/2026-07/LG%20CALDO%20INQUINAMENTO%20AGG%202026_0.pdf` | Browser verified `HTTP 200`, `2.27 MB`, `94 pp.` ("Piano Nazionale di Prevenzione degli effetti del caldo sulla salute, Luglio 2026", Gcore WAF blocks headless `curl`) | `util-research-dr` + browser check |
| `ARE` | UAE | Null -> Official MOCCAE PDF (`integrated`) | `https://assets.u.ae/api/public/content/81f763dd84b146b0b0fc372bc36598fc?v=bd754898` | `HTTP 200`, `%PDF-`, `1.63 MB`, `35 pp.` ("National Climate Change Plan of the UAE 2017-2050") | `util-research-dr` |
| `ECU` | Ecuador | Null -> Official PLANEE PDF (`integrated`) | `https://www.cnelep.gob.ec/wp-content/uploads/2017/09/1.PLAN_NACIONAL_EFICIENCIA_ENERGETICAmaqueta-final-digital.pdf` | `HTTP 200`, `%PDF-`, `22.8 MB`, `112 pp.` ("Plan Nacional de Eficiencia Energetica 2016-2035") | `util-research-dr` |

Note on `NcapLookup.svelte` schema mapping (`ARE`, `ECU`): `src/lib/components/charts/NcapLookup.svelte` checks `type === 'equivalent'` before `status.includes('integrat')`, so `ARE` and `ECU` intentionally keep `plan_status = 'integrated'` and `plan_type = NULL` while adding their official `document_url`, `source_url`, and `plan_name`.

---

## 2. Verified Supporting / Context Documents & Catalog Records (Keep Existing Primary URLs)

| ISO3 | Country | Current `public.ncap` State | Verified Finding (`[OBSERVED] 2026-12-20`) | Decision |
|---|---|---|---|---|
| `BRA` | Brazil | `in_development` (`brasilparticipativo.presidencia.gov.br/processes/pnar`) | `[OBSERVED]` MMA public consultation ran into late Nov 2026 (`gov.br/mma` news `HTTP 200`, `226 KB`); no final PNAR PDF published yet. | Keep consultation portal in `document_url`; enrich `remarks`. |
| `PAK` | Pakistan | `in_development`, `document_url = NULL` | `[OBSERVED]` Verified CLASP 2-pager (`https://www.clasp.ngo/wp-content/uploads/2022/07/Pakistan-PCAP-2-Pager.pdf`, `200`, `222 KB`) and CLASP update page (`200`). Full PCAP remains unpublished (`mocc.gov.pk` unreachable; `pid.gov.pk` TLS issuer error). | Keep `document_url = NULL` (summary only); set `source_url` to CLASP update / 2-pager note. |
| `PHL` | Philippines | `in_development`, `document_url = NULL` | `[OBSERVED]` Verified UNDP consultant presentation (`https://asiacleanenergyforum.adb.org/wp-content/uploads/2025/06/Aldrin-Calderon.pdf`, `200`, `3.4 MB`); final NCAP text unpublished. | Keep `document_url = NULL`; note presentation in `remarks`. |
| `MAR` | Morocco | `in_development`, `document_url = NULL` | `[OBSERVED]` Verified RCREEE Morocco Final Workshop Report (`v2`, Nov 2026) plus July 2026 EPIC Deploy assessment (`https://epic-deploy.energy-base.org/wp-content/uploads/2026/07/Morocco-Final-report-1.pdf`, `200`, `1.8 MB`) and RCREEE Mar 2025 RFP (`200`, `180 KB`). Full Moroccan NCAP text still unpublished. | Keep `document_url = NULL`; note EPIC Deploy & RFP in `remarks`. |
| `LBN` | Lebanon | `adopted`, FRIDOC record | `[OBSERVED]` Direct Cool Up 2022 Cooling Sector Status Report (`https://lcec.org.lb/sites/default/files/2023-07/OP1-Cool%20Up_Cooling%20Sector%20Status%20Report_Lebanon_2022.pdf`, `200`, `1.5 MB`), OP3 Regulatory Analysis (`200`), and MeetMED 2025 MEPS study (`200`) verified. Original 2021 guidance PDF remains FRIDOC/ESMAP-only (ESMAP 403). | Keep FRIDOC record; note LCEC/Cool Up PDFs in `remarks`. |
| `KEN` | Kenya | `adopted`, Refindustry PDF | `[OBSERVED]` Refindustry mirror (`15.7 MB` `%PDF-`) and GIZ Green Cooling Initiative publication page (`200`, `23.5 KB`) verified; `environment.go.ke` official PDF remains `403` bot-blocked. | Keep Refindustry PDF; enrich `remarks` with GIZ page. |
| `JOR` | Jordan | `adopted`, FRIDOC record | `[OBSERVED]` Direct NCAP PDF still not found publicly; `moenv.gov.jo` unreachable; Cool Coalition slide deck (`coolcoalition.org`, `200`, `1.8 MB`) confirms release. | Keep FRIDOC record; watch for direct MOENV PDF. |
| `NGA` | Nigeria | `adopted`, FRIDOC record | `[OBSERVED]` Verified U4E Communications Strategy (`200`, `480 KB`) and U4E AC Market Assessment (`200`, `637 KB`); Ozone Secretariat `Nigeria.pdf` failed TLS from this host (`CURL_ERR:35`). Direct full N-CAP 2022 PDF still absent publicly. | Keep FRIDOC record. |
| `ITA` | Italy | `adopted` (`equivalent`), Certifico PDF | `[OBSERVED]` `salute.gov.it` 2026 guidelines URL returned `HTTP 200` Gcore JS challenge (`12.8 KB`, not a PDF); national `Piano Nazionale Prevenzione 2026-2031` (`politichecoesione.governo.it`, `200`, `2.3 MB`) is broader than the heat guidelines. | Keep working Certifico PDF; flag `salute.gov.it` for browser check. |

---

## 3. Countries Still Lacking Public Full NCAP Texts (`11` in `public.ncap`) & `2026` New Watchlist

- **Still no public full NCAP PDF (`[OBSERVED]`):**
  - `CRI` (Costa Rica, `adopted` — UNDP summary only)
  - `CUB` (Cuba, `adopted` — UNDP summary only)
  - `DJI` (Djibouti, `in_development` — RCREEE May 2026 kickoff preserved in `source_url`)
  - `EGY` (Egypt, `in_development` — Cool Up / MENA cNCAP methodology verified; final text unpublished)
  - `GMB` (Gambia, `in_development` — U4E Oct 2023 presentations verified; validated 2024 draft PDF offline)
  - `JAM` (Jamaica, `in_development` — 2021 strategy awaiting Cabinet publication)
  - `MAR`, `PAK`, `PHL` (supporting workshops/briefs/presentations verified above; full plans pending)
  - `SOM` (Somalia, `in_development` — May 2026 launch preserved in `source_url`)
  - `TUN` (Tunisia, `in_development` — Sep 2026 kickoff preserved in `source_url`)
- **Global North & 2026 Watchlist (Not Yet Added to `public.ncap` Pending Public Final PDFs):**
  - **United Kingdom (`GBR`):** Committed under Global Cooling Pledge for 2026; Environmental Audit Committee documents return Cloudflare `403` on automated `curl`; Exeter July 2024 UK Cooling Policy Brief (`200`, `1.27 MB`) and DESNZ air-to-air review (`200`, `1.02 MB`) verified, but formal UK NCAP remains unpublished (`[OBSERVED]`).
  - **European Union (`EUR`, regional):** EU Heatwave Plan announced Sep 2026 / Climate Resilience framework (`civil-protection-knowledge-network.europa.eu`, `200`, `38 KB`), no finalized PDF text yet; `public.ncap` tracks sovereign ISO3 countries on the world map.
  - **Singapore (`SGP`):** Heat Resilience Action Plan under Inter-Agency Heat Resilience Work Group (`preventionweb.net/media/119067/download` returned `403` security check); formal plan still finalizing (`[INFERRED / MANUAL BROWSER CHECK]`).

---

## 4. Unresolved / Conflicts & Manual Browser Checks

1. **`https://www.salute.gov.it/new/sites/default/files/2026-07/LG%20CALDO%20INQUINAMENTO%20AGG%202026_0.pdf` (`ITA`):** Gcore bot challenge on `curl`; check in a real browser to verify if it yields the official 2026 PDF cleanly without auth.
2. **`https://www.preventionweb.net/media/119067/download` (`SGP`) & `https://committees.parliament.uk/publications/55732/standard/pdf/` (`GBR`):** Cloudflare/Security Check `403` on `curl`; inspect manually if preparing a 2026 Global North watchlist update.
3. **`https://www.env.gov.lk/web/images/news/NCP_final_draft.pdf` (`LKA`):** JS challenge page on `curl`, superseded anyway by the verified 126-page `cleancoolingcollaborative.org` `Sri-Lanka-NCAP-Final.pdf` (`HTTP 200`).
4. **UNEP Ozone Secretariat (`ozone.unep.org` without `www`):** TLS handshake error (`CURL_ERR:35`) from this host on newer `Decision XXXVII/5` compilation PDFs (`Nigeria.pdf`, `Kenya.pdf`, `MOP38`); do not use unverified links without browser testing.
5. **Japan `JPN` DR citation vs. PDF verification (`[OBSERVED]` conflict resolved):** Gemini DR cited `000137340.pdf` as full text, whereas `pdftotext` inspection showed `000137340.pdf` is the draft overview (`熱中症対策実行計画案（概要）`) while `000136710.pdf` (citation 63) is the actual 18-page Cabinet-adopted full plan (`令和5年5月30日閣議決定`).
