<!-- RulesList.svelte: national rules with status, content and source, used on the map of national rules and in the Source Book -->
<script lang="ts">
  import { splitText, statusLine, type NationalRule } from '$lib/data/national-rules';
  import { plainDate } from '$lib/services/source-book';
  export let rules: NationalRule[] = [];
  /** also show when the rule is checked again */
  export let showNextCheck = false;
</script>

<ul>
  {#each rules as r}
    {@const [first, rest] = splitText([r.what, r.next].filter(Boolean).join(' '))}
    <li>
      <p class="status">{statusLine(r)}</p>
      <p class="sec-body"><strong>{r.product[0].toUpperCase() + r.product.slice(1)}.</strong> {first}</p>
      {#if rest}<details><summary>Details of this rule</summary><p class="sec-body">{rest}</p></details>{/if}
      <p class="source">Source: <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>{r.check === 'unchecked' ? '. A second reading could not confirm this entry.' : ''}</p>
      {#if showNextCheck}<p class="source">Next check: {plainDate(r.due)}</p>{/if}
    </li>
  {/each}
</ul>

<style>
  ul { list-style: none; margin: 1rem 0; padding: 0; }
  li { padding: 0.9rem 0; border-top: 1px solid #e2e8f0; overflow-wrap: anywhere; }
  .status { font-size: 0.85rem; font-weight: 700; color: #475569; margin: 0 0 0.25rem; }
  summary { cursor: pointer; font-size: 0.85rem; font-weight: 700; color: #0369a1; padding: 0.35rem 0; }
  .source { font-size: 0.78rem; color: #64748b; margin: 0.25rem 0 0; }
  .source a { color: #0369a1; }
</style>
