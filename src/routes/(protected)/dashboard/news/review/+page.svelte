<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { supabaseBrowser } from '$lib/supabase/client';

  // news_candidates and news_reviewers are not in the generated Supabase types yet
  const db = supabaseBrowser as any;

  type Candidate = {
    id: string; category: string; headline: string; summary: string | null;
    source_label: string; source_url: string; event_date: string | null;
    score: number | null; score_reason: string | null; confidence: number | null;
    site_update: string | null; site_update_done: boolean;
    status: 'pending' | 'approved' | 'rejected'; reviewed_by: string | null;
  };
  const CATEGORY_LABELS: Record<string, string> = {
    kigali: 'Kigali Amendment', pledge: 'Global Cooling Pledge', ncap: 'National Cooling Action Plan', news: 'News'
  };

  let items: Candidate[] = [];
  let canReview = false;
  let loading = true;
  let errorMsg = '';

  $: email = (($page.data as any)?.session?.user?.email as string | undefined) ?? '';
  $: pending = items.filter((i) => i.status === 'pending');
  $: decided = items.filter((i) => i.status !== 'pending');
  // Approved items that also need a change on the website itself
  $: siteTodo = items.filter((i) => i.status === 'approved' && i.site_update && !i.site_update_done);

  onMount(async () => {
    const [cand, rev] = await Promise.all([
      db.from('news_candidates').select('*').order('score', { ascending: false }).order('created_at', { ascending: false }),
      db.from('news_reviewers').select('email').limit(1)
    ]);
    if (cand.error) errorMsg = cand.error.message;
    items = cand.data ?? [];
    canReview = (rev.data ?? []).length > 0;
    loading = false;
  });

  // Approve saves the reviewer's edits to headline and summary together with the decision
  async function decide(item: Candidate, status: 'approved' | 'rejected' | 'pending') {
    errorMsg = '';
    const headline = item.headline.trim();
    if (status === 'approved' && !headline) { errorMsg = 'The headline is empty.'; return; }
    const change = { status, headline, summary: item.summary, reviewed_by: email, reviewed_at: new Date().toISOString() };
    const { error } = await db.from('news_candidates').update(change).eq('id', item.id);
    if (error) { errorMsg = error.message; return; }
    items = items.map((i) => (i.id === item.id ? { ...i, ...change } : i));
  }

  async function siteDone(item: Candidate) {
    const { error } = await db.from('news_candidates').update({ site_update_done: true }).eq('id', item.id);
    if (error) { errorMsg = error.message; return; }
    items = items.map((i) => (i.id === item.id ? { ...i, site_update_done: true } : i));
  }

  const formatDate = (iso: string | null) => {
    const d = iso ? new Date(iso + 'T00:00:00') : null;
    return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  };
</script>

<section class="rv">
  <a class="rv-back" href="/dashboard/news"><i class="fa-solid fa-arrow-left"></i> Back to Cool News</a>
  <h1>Cool News review</h1>
  <ol class="rv-how">
    <li><span>1</span><strong>Found</strong> A weekly scan checks official lists and sources for changes.</li>
    <li><span>2</span><strong>Suggested</strong> Each find is shown as it would appear in Cool News. Edit the text if you like.</li>
    <li><span>3</span><strong>Approved</strong> One click and it is in Cool News.</li>
  </ol>

  {#if loading}
    <p>Loading the queue…</p>
  {:else}
    {#if errorMsg}<p class="rv-error" role="alert">{errorMsg}</p>{/if}
    {#if !canReview}<p class="rv-note">You can see the queue. Editing and approving are limited to the named reviewers.</p>{/if}

    {#if siteTodo.length}
      <div class="rv-alert" role="status">
        <h2><i class="fa-solid fa-triangle-exclamation"></i> Website updates to do ({siteTodo.length})</h2>
        <p>These approved items also change a figure, map or table on the dashboard. For the HEAT team (Manuel Prieto Garcia, Dietram Oppelt).</p>
        {#each siteTodo as item (item.id)}
          <div class="rv-alert-row">
            <span><strong>{item.headline}</strong><br />{item.site_update}</span>
            {#if canReview}<button on:click={() => siteDone(item)}>Mark as done</button>{/if}
          </div>
        {/each}
      </div>
    {/if}

    <h2>Waiting for a decision ({pending.length})</h2>
    {#if pending.length === 0}<p>Nothing is waiting.</p>{/if}
    {#each pending as item (item.id)}
      <article class="rv-item">
        <div class="rv-rating">
          <span class="rv-score" title={item.score_reason ?? ''}>{item.score ?? '?'}<small>/10</small></span>
          <span class="rv-rating-label">Relevance</span>
          {#if item.confidence != null}
            <span class="rv-conf" title="How sure we are that the find is correct"><span style="width: {item.confidence}%"></span></span>
            <span class="rv-rating-label">Confidence {item.confidence}%</span>
          {/if}
        </div>
        <div class="rv-body">
          <span class="rv-cat">{CATEGORY_LABELS[item.category] ?? item.category}{item.event_date ? ` · ${formatDate(item.event_date)}` : ''}</span>
          <div class="rv-preview">
            <span class="rv-preview-tag">As it will appear in Cool News</span>
            {#if canReview}
              <input class="rv-edit-h" aria-label="Headline" bind:value={item.headline} />
              <textarea class="rv-edit-p" aria-label="Summary" rows="3" bind:value={item.summary}></textarea>
            {:else}
              <h3>{item.headline}</h3>
              {#if item.summary}<p>{item.summary}</p>{/if}
            {/if}
            <a href={item.source_url} target="_blank" rel="noopener noreferrer">{item.source_label} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
          {#if item.score_reason}<p class="rv-reason"><strong>Why it matters:</strong> {item.score_reason}</p>{/if}
          {#if item.site_update}<p class="rv-site"><i class="fa-solid fa-triangle-exclamation"></i> <strong>Also needs a website update:</strong> {item.site_update} The HEAT team is alerted when you approve.</p>{/if}
        </div>
        {#if canReview}
          <div class="rv-actions">
            <button class="rv-approve" on:click={() => decide(item, 'approved')}><i class="fa-solid fa-check"></i> Approve</button>
            <button on:click={() => decide(item, 'rejected')}>Reject</button>
          </div>
        {/if}
      </article>
    {/each}

    <h2>Decided ({decided.length})</h2>
    {#each decided as item (item.id)}
      <article class="rv-item rv-done">
        <span class="rv-status" class:ok={item.status === 'approved'}>{item.status === 'approved' ? 'In Cool News' : 'Rejected'}</span>
        <div class="rv-body">
          <h3>{item.headline}</h3>
          <span class="rv-cat">{item.reviewed_by ? `Decided by ${item.reviewed_by}` : ''}</span>
        </div>
        {#if canReview}
          <div class="rv-actions"><button on:click={() => decide(item, 'pending')}>Undo</button></div>
        {/if}
      </article>
    {/each}
  {/if}
</section>

<style>
  .rv { padding: 2rem clamp(1.5rem, 4vw, 4rem) 4rem; max-width: 1040px; margin: 0 auto; }
  .rv-back { color: #0369a1; text-decoration: none; font-weight: 600; }
  h1 { font-size: 1.8rem; margin: 1rem 0; color: #0f172a; }
  h2 { font-size: 1.1rem; margin: 2rem 0 0.75rem; color: #334155; }
  .rv-how { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; }
  .rv-how li { background: #f1f5f9; border-radius: 10px; padding: 0.9rem 1rem; font-size: 0.88rem; color: #475569; line-height: 1.45; }
  .rv-how li span { display: inline-grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: #0f766e; color: #fff; font-weight: 800; font-size: 0.8rem; margin-right: 0.5rem; }
  .rv-how li strong { display: inline-block; color: #0f172a; margin-right: 0.35rem; }
  .rv-item { display: flex; gap: 1.1rem; align-items: flex-start; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.1rem; margin-bottom: 0.9rem; }
  .rv-done { opacity: 0.8; align-items: center; }
  .rv-rating { flex: none; width: 6.2rem; display: flex; flex-direction: column; align-items: center; gap: 0.2rem; }
  .rv-score { font-size: 1.9rem; font-weight: 900; color: #15803d; line-height: 1; }
  .rv-score small { font-size: 0.75rem; color: #64748b; font-weight: 600; }
  .rv-rating-label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; text-align: center; }
  .rv-conf { display: block; width: 100%; height: 6px; border-radius: 999px; background: #e2e8f0; margin-top: 0.6rem; overflow: hidden; }
  .rv-conf span { display: block; height: 100%; background: #0f766e; border-radius: 999px; }
  .rv-body { flex: 1; min-width: 0; }
  .rv-body h3 { margin: 0.15rem 0 0.3rem; font-size: 1rem; color: #0f172a; }
  .rv-body p { margin: 0.45rem 0 0; font-size: 0.88rem; color: #475569; line-height: 1.45; }
  .rv-body a { font-size: 0.85rem; color: #0369a1; }
  .rv-cat { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
  .rv-preview { margin-top: 0.4rem; padding: 0.8rem 0.9rem; border: 1px solid #ccfbf1; border-left: 4px solid #0f766e; border-radius: 8px; background: #f0fdfa; display: flex; flex-direction: column; gap: 0.35rem; }
  .rv-preview-tag { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #0f766e; }
  .rv-edit-h, .rv-edit-p { font: inherit; width: 100%; border: 1px dashed transparent; border-radius: 6px; background: transparent; padding: 0.2rem 0.35rem; margin-left: -0.35rem; color: #0f172a; resize: vertical; }
  .rv-edit-h { font-size: 1.02rem; font-weight: 800; }
  .rv-edit-p { font-size: 0.9rem; color: #334155; line-height: 1.5; }
  .rv-edit-h:hover, .rv-edit-p:hover { border-color: #94a3b8; }
  .rv-edit-h:focus, .rv-edit-p:focus { border: 1px solid #0f766e; background: #fff; outline: none; }
  .rv-site { background: #fff7ed; border-radius: 8px; padding: 0.5rem 0.7rem; color: #9a3412 !important; }
  .rv-actions { display: flex; flex-direction: column; gap: 0.4rem; }
  .rv-actions button, .rv-alert button { padding: 0.5rem 1rem; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .rv-actions .rv-approve { background: #15803d; border-color: #15803d; color: #fff; }
  .rv-status { flex: none; font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.6rem; border-radius: 999px; background: #e2e8f0; color: #475569; }
  .rv-status.ok { background: #dcfce7; color: #15803d; }
  .rv-alert { margin-top: 1.5rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 1rem 1.1rem; }
  .rv-alert h2 { margin: 0 0 0.3rem; color: #9a3412; }
  .rv-alert p { margin: 0 0 0.6rem; font-size: 0.88rem; color: #7c2d12; }
  .rv-alert-row { display: flex; gap: 1rem; align-items: center; justify-content: space-between; padding: 0.6rem 0; border-top: 1px solid #fed7aa; font-size: 0.9rem; color: #431407; }
  .rv-error { color: #dc2626; font-weight: 600; }
  .rv-note { color: #64748b; font-size: 0.9rem; }
  @media (max-width: 700px) { .rv-item { flex-direction: column; } .rv-actions { flex-direction: row; } }
</style>
