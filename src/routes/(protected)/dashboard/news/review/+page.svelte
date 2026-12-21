<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { supabaseBrowser } from '$lib/supabase/client';

  // news_candidates and news_reviewers are not in the generated Supabase types yet
  const db = supabaseBrowser as any;

  type Candidate = {
    id: string; category: string; headline: string; summary: string | null;
    source_label: string; source_url: string; event_date: string | null;
    score: number | null; score_reason: string | null;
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

  async function decide(item: Candidate, status: 'approved' | 'rejected' | 'pending') {
    errorMsg = '';
    const { error } = await db
      .from('news_candidates')
      .update({ status, reviewed_by: email, reviewed_at: new Date().toISOString() })
      .eq('id', item.id);
    if (error) { errorMsg = error.message; return; }
    items = items.map((i) => (i.id === item.id ? { ...i, status, reviewed_by: email } : i));
  }
</script>

<section class="rv">
  <a class="rv-back" href="/dashboard/news"><i class="fa-solid fa-arrow-left"></i> Back to Cool News</a>
  <h1>Cool News review</h1>
  <ol class="rv-how">
    <li><strong>1. Found.</strong> A weekly scan checks the official Kigali and Global Cooling Pledge lists and other sources for changes.</li>
    <li><strong>2. Queued.</strong> Each find waits here with its source and a relevance score from 1 to 10.</li>
    <li><strong>3. Approved.</strong> One click on Approve and it shows in Cool News right away.</li>
  </ol>

  {#if loading}
    <p>Loading the queue…</p>
  {:else}
    {#if errorMsg}<p class="rv-error" role="alert">{errorMsg}</p>{/if}
    {#if !canReview}<p class="rv-note">You can see the queue. Approving is limited to the named reviewers.</p>{/if}

    <h2>Waiting for a decision ({pending.length})</h2>
    {#if pending.length === 0}<p>Nothing is waiting.</p>{/if}
    {#each pending as item (item.id)}
      <article class="rv-item">
        <span class="rv-score" title={item.score_reason ?? ''}>{item.score ?? '?'}<small>/10</small></span>
        <div class="rv-body">
          <span class="rv-cat">{CATEGORY_LABELS[item.category] ?? item.category}{item.event_date ? ` · ${item.event_date}` : ''}</span>
          <h3>{item.headline}</h3>
          {#if item.summary}<p>{item.summary}</p>{/if}
          {#if item.score_reason}<p class="rv-reason">Why it matters: {item.score_reason}</p>{/if}
          <a href={item.source_url} target="_blank" rel="noopener noreferrer">Source: {item.source_label}</a>
        </div>
        {#if canReview}
          <div class="rv-actions">
            <button class="rv-approve" on:click={() => decide(item, 'approved')}>Approve</button>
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
  .rv { padding: 2rem clamp(1.5rem, 4vw, 4rem) 4rem; max-width: 1000px; margin: 0 auto; }
  .rv-back { color: #0369a1; text-decoration: none; font-weight: 600; }
  h1 { font-size: 1.8rem; margin: 1rem 0; color: #0f172a; }
  h2 { font-size: 1.1rem; margin: 2rem 0 0.75rem; color: #334155; }
  .rv-how { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; }
  .rv-how li { background: #f1f5f9; border-radius: 10px; padding: 0.9rem 1rem; font-size: 0.9rem; color: #334155; }
  .rv-item { display: flex; gap: 1rem; align-items: flex-start; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; margin-bottom: 0.75rem; }
  .rv-done { opacity: 0.8; align-items: center; }
  .rv-score { flex: none; width: 3.2rem; text-align: center; font-size: 1.5rem; font-weight: 800; color: #15803d; }
  .rv-score small { font-size: 0.7rem; color: #64748b; }
  .rv-body { flex: 1; min-width: 0; }
  .rv-body h3 { margin: 0.15rem 0 0.3rem; font-size: 1rem; color: #0f172a; }
  .rv-body p { margin: 0 0 0.3rem; font-size: 0.9rem; color: #475569; }
  .rv-body a { font-size: 0.85rem; color: #0369a1; }
  .rv-cat { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
  .rv-reason { font-style: italic; }
  .rv-actions { display: flex; flex-direction: column; gap: 0.4rem; }
  .rv-actions button { padding: 0.45rem 0.9rem; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
  .rv-actions .rv-approve { background: #15803d; border-color: #15803d; color: #fff; }
  .rv-status { flex: none; font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.6rem; border-radius: 999px; background: #e2e8f0; color: #475569; }
  .rv-status.ok { background: #dcfce7; color: #15803d; }
  .rv-error { color: #dc2626; font-weight: 600; }
  .rv-note { color: #64748b; font-size: 0.9rem; }
</style>
