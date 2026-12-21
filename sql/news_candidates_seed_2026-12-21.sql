-- First queue entries, researched 21 Dec 2026. All start as 'pending':
-- nothing shows in Cool News until a reviewer approves it.
-- Run after sql/create_news_candidates.sql.
insert into public.news_candidates (dedupe_key, category, headline, summary, source_label, source_url, event_date, score, score_reason) values
  ('kigali:ISR', 'kigali', 'Israel completes ratification of the Kigali Amendment',
   'Israel deposited its instrument of ratification with the United Nations on 5 October 2026.',
   'Government of Israel', 'https://www.gov.il/en/pages/kigali-amendment', '2026-10-05', 9,
   'New Kigali party: changes the ratification count on the Refrigerant Transition page.'),
  ('pledge:GMB', 'pledge', 'The Gambia joins the Global Cooling Pledge, bringing signatories to 76',
   'The Antalya Communiqué of the Third Annual Cooling Ministerial welcomed The Gambia as a new signatory.',
   'Cool Coalition', 'https://coolcoalition.org/download/file/dc75c35f-f200-4e12-8f07-a83200cc7b7f?filename=0.%20%5BCommunique%20%2B%20Annex%5D%203rd%20Cooling%20Ministerial%20on%20Heat%20Resilience%20and%20Cooling_0.pdf', '2026-11-17', 9,
   'New pledge signatory: changes the count on the National Plans and Commitments page.'),
  ('ncap:TUR', 'ncap', 'Türkiye publishes its National Cooling Action Plan 2026 to 2040',
   'The plan was prepared under the lead of the Directorate of Climate Change.',
   'Directorate of Climate Change, Türkiye', 'https://iklim.gov.tr/db/turkce/icerikler/files/NCAP_EN%20(1).pdf', null, 9,
   'New NCAP: check the NCAP map entry and link for Türkiye.'),
  ('https://www.unep.org/en/news-and-stories/press-release/cop31-governments-back-action-extreme-heat-and-sustainable-cooling', 'news',
   'At COP31, governments back action on extreme heat and sustainable cooling',
   'Countries welcomed the Antalya Communiqué and the Global Heat Resilience and Sustainable Cooling Roadmap.',
   'UNEP', 'https://www.unep.org/en/news-and-stories/press-release/cop31-governments-back-action-extreme-heat-and-sustainable-cooling', '2026-11-17', 8,
   'Main cooling outcome of COP31.'),
  ('https://www.ccacoalition.org/news/ten-years-after-kigali-deal-ministers-and-philanthropies-launch-new-push-cooling-and-climate', 'news',
   'Ten years after the Kigali deal, ministers and philanthropies launch a new push on cooling and climate',
   'The Climate and Clean Air Coalition reports 174 of 198 Montreal Protocol parties had ratified by August 2026.',
   'Climate and Clean Air Coalition', 'https://www.ccacoalition.org/news/ten-years-after-kigali-deal-ministers-and-philanthropies-launch-new-push-cooling-and-climate', null, 7,
   'Kigali anniversary and funding context.')
on conflict (dedupe_key) do nothing;
