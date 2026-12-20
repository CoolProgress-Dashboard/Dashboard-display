# CoolProgress NCAP Multilingual Registry Reconciliation (11 Remaining Gaps · 2026-12-20)

- **Scope:** Spanish, French, Arabic, and English ministry / National Ozone Unit (NOU) portals + Cool Coalition Global Cooling Pledge (GCP) tracking for the 11 remaining countries lacking a full canonical NCAP PDF after SQL `v3`: `CRI`, `CUB`, `PAK`, `JAM`, `PHL`, `MAR`, `EGY`, `GMB`, `JOR`, `NGA`, `LBN`.
- **Engines:**
  - `util-research-nblm-dr` task `adf9658f-cddb-41eb-84b0-d0db81128d94` (55 web URLs verified via `curl`)
  - `util-research-dr` follow-up chained from `v3` (`deep-research-preview-04-2026`, `task-692`, 93/93 citations verified via `curl` + `pdftotext`)

## Top-Line Result (`[OBSERVED] 2026-12-20`)

None of the 11 countries currently hosts a full canonical NCAP PDF on a reachable public server; all 11 sit either in post-draft Cabinet review, technical drafting under GCP/UNEP/RCREEE/Cool Up, or behind dead/WAF-blocked ministry servers, confirming that **partner outreach via Cool Coalition / UNEP U4E and National Ozone Units** is required rather than further web scraping. Notably, Cool Coalition's public GCP Progress Dashboard (`coolcoalition.org/knowledge-hub/gcp-progress-dashboard`) publishes boolean compliance flags only (no PDF downloads), and verification caught an important acronym collision in Pakistan (`environment.gov.pk/.../PCAPFinal.pdf` is the *Pakistan Clean Air Plan*, not the *Pakistan Cooling Action Plan*).

---

## Country-by-Country Reconciliation Matrix

| ISO3 | Country | Official / Working Title (2025-2026) | Hosting Status (`[OBSERVED] 2026-12-20`) | Best Live Verified Supporting URLs (`HTTP 200`) | Institutional Custodian (for Outreach) |
|---|---|---|---|---|---|
| `CRI` | Costa Rica | *Plan Nacional de Enfriamiento* (alongside *Estrategia Nacional de Distritos de Frío*) | `[OBSERVED]` Standalone PDF offline/unhosted on MINAE/DIGECA (`GCP signatory`). | DIGECA district cooling brochure (`1.96 MB` PDF, `digeca.go.cr`), HCFC HPMP (`2.61 MB` PDF, `digeca.go.cr`) | MINAE / DIGECA (NOU) |
| `CUB` | Cuba | *Plan Nacional de Enfriamiento* | `[OBSERVED]` 2022 UNDP/GEF formulation confirmed on `onure.cu`; full text offline (not on CITMA/CUBAENERGIA/ONURE). | `onure.cu` article on NCAP capacity formulation (`HTTP 200`) | CITMA / OTOZ (CUBAENERGIA) |
| `PAK` | Pakistan | *Pakistan Cooling Action Plan* (PCAP) | `[OBSERVED]` Drafted 2021-2025 with CLASP / HIMA^Verte; full text unhosted. **Warning:** `environment.gov.pk/.../PCAPFinal.pdf` is *Clean Air Plan*, not Cooling! | CLASP 2-pager (`222 KB` PDF), Oct 2022 WG1 Report (`776 KB` PDF), Dec 2021 Workshop (`427 KB` PDF) | MoCC National Ozone Unit (`nou.gov.pk` TLS timeout) |
| `JAM` | Jamaica | *Jamaica National Cooling Strategy* (JNCS, 2021) | `[OBSERVED]` Prepared for Cabinet submission (U4E / C-COOL); unhosted; `nepa.gov.jm` fails SSL verification (`CURL_ERR:60`). | U4E Cabinet submission notice (`united4efficiency.org`, `HTTP 200`), World Bank LTS PDF (`3.4 MB`) | NEPA National Ozone Unit |
| `PHL` | Philippines | *Philippines National Cooling Action Plan* (NCAP) | `[OBSERVED]` Developed with UNDP/DENR/DOE/GIZ; final PDF unhosted (`pod.emb.gov.ph` Azure WAF `403` holds 2016 flyers only). | ADB/UNDP June 2025 slides (`Aldrin-Calderon.pdf`, `3.4 MB` PDF) | DENR-EMB Philippine Ozone Desk (POD) |
| `MAR` | Morocco | *Plan National de Refroidissement* | `[OBSERVED]` Under development via RCREEE / UNEP MENA cNCAP & EPIC Deploy; final plan unhosted on MTEDD. | RCREEE Nov 2026 Final Workshop Report PDF, RCREEE Sep 2026 MENA Methodology PDF (`4.67 MB`), EPIC Deploy Jul 2026 Report PDF (`1.8 MB`) | MTEDD Bureau National Ozone / RCREEE |
| `EGY` | Egypt | *خطة العمل الوطنية للتبريد* (Egypt NCAP) | `[OBSERVED]` Developing under MENA cNCAP methodology; final text unhosted (`ozoneunit-eg.com` TLS error `CURL_ERR:35`). | RCREEE Sep 2026 MENA Methodology PDF (`4.67 MB`), Cool Up Issue 3 Report (EN/AR `HTTP 200` PDFs) | EEAA National Ozone Unit |
| `GMB` | Gambia | *National Cooling Action Plan (NCAP) 2025-2040* | `[OBSERVED]` Validated Nov 2024 with U4E; awaiting formal adoption/publication. | U4E Gambia NCAP presentation (`Mzwandile-Thwala.pdf`, `1.6 MB`), Oct 2023 U4E slides (`HTTP 200`) | NEA National Ozone Unit |
| `JOR` | Jordan | *خطة العمل الوطنية للتبريد* (Jordan NCAP) | `[OBSERVED]` Arabic press (`alghad.com`, `alsaa.net`, `HTTP 200`) confirms official launch (`30+` measures); `moenv.gov.jo` unreachable from this host. | IIR FRIDOC 2025 record (`HTTP 200`), Cool Up 2022 Jordan Regulatory Analysis (`1.87 MB` PDF), Cool Coalition slide deck (`1.84 MB` PDF) | MoENV / Cool Up / RSS |
| `NGA` | Nigeria | *Nigeria Cooling Action Plan (N-CAP) 2022* | `[OBSERVED]` Launched Sep 2022 with UNDP; FMENV/NOO (`noo.gov.ng` returns 496B stub) does not host the PDF (`ozone.unep.org` TLS error). | IIR FRIDOC 2022 record (`HTTP 200`), U4E 2024 Comms Strategy (`480 KB` PDF), U4E AC Market Assessment (`637 KB` PDF) | FMENV National Ozone Office |
| `LBN` | Lebanon | *خطة التبريد الوطنية* (National Cooling Plan) | `[OBSERVED]` 2021 guidance on FRIDOC (`undp.org/lebanon` returns `403`); 2024-2026 updates reported via Cool Up offline/unhosted on MoE. | IIR FRIDOC 2021 record, LCEC/Cool Up 2022 Status Report (`1.5 MB` PDF), MeetMED 2025 MEPS Study (`5.06 MB` PDF) | MoE / LCEC National Ozone Unit |

---

## Key Methodological Verification Catches
- **Cool Coalition GCP Progress Dashboard (`coolcoalition.org/knowledge-hub/gcp-progress-dashboard`):** Inspected embedded script JSON directly (`HTTP 200`); tracks 4 boolean indicators (`Kigali Ratification`, `National Building Energy Codes`, `MEPS established for space cooling appliances`, `MEPS established for equipment in the refrigeration sector`), with **no downloadable NCAP PDFs**.
- **Pakistan `PCAPFinal.pdf` False Positive Prevented:** `https://environment.gov.pk/SiteImage/Policy/PCAPFinal.pdf` (`HTTP 200`, `130 KB`) was returned by Gemini DR; `pdftotext` confirmed it is the **Pakistan Clean Air Plan**, not the Pakistan Cooling Action Plan, so it was rejected from `public.ncap`.
- **Contact Note (`[INFERRED / THIRD-PARTY CRAWL]`):** Ministry/NOU contact names and emails cited in raw deep-research output should be verified or routed via **Cool Coalition (Lily's team)** / **UNEP U4E** / **RCREEE** / **Cool Up** before sending external requests.
