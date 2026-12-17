<!--
  AnimatedCounter.svelte
  Reusable animated number counter with suffix parsing.
  Uses requestAnimationFrame for smooth 60fps animation with easeOutExpo easing.

  Props:
    value    - Display string like "7%", "1.2B", "3x", "66+"
    label    - Short description below the number
    context  - Longer explanatory text shown on hover or keyboard focus
    duration - Animation duration in ms (default 2000)

  The component parses the numeric part and suffix from `value`,
  animates from 0 to the number, then snaps to the exact original value.
  Decimals follow the input precision. Respects prefers-reduced-motion.

  Usage:
    <AnimatedCounter value="7%" label="of global GHG emissions" context="Cooling accounts for..." />
-->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  export let value: string | number;
  export let unit: string = '';
  export let label: string = '';
  export let context: string = '';
  export let description: string = '';
  export let source: string = '';
  export let sourceUrl: string = '';
  export let duration: number = 2000;

  // Use description as tooltip if context not provided
  $: tooltipText = context || description;

  type Parsed = { num: number; suffix: string; prefix: string; decimals: number; valid: boolean };

  // Parse prefix, numeric part and suffix from value string
  // e.g. "7%" -> { num: 7, suffix: "%" }, "2.83B" -> { num: 2.83, suffix: "B", decimals: 2 }
  // "66+" -> { num: 66, suffix: "+" }, "$1,200M" -> { prefix: "$", num: 1200, suffix: "M" }
  function parseValue(raw: string): Parsed {
    const trimmed = raw.trim();
    const match = trimmed.match(/^([^0-9-]*?)(-?[0-9][0-9,]*(?:\.[0-9]+)?|-?\.[0-9]+)(.*)$/s);
    if (match) {
      const numStr = match[2].replace(/,/g, '');
      const dot = numStr.indexOf('.');
      return {
        prefix: match[1],
        num: parseFloat(numStr),
        suffix: match[3],
        decimals: dot >= 0 ? numStr.length - dot - 1 : 0,
        valid: true
      };
    }
    return { num: 0, suffix: '', prefix: '', decimals: 0, valid: false };
  }

  // Reactive: re-parse whenever value or unit changes
  $: rawStr = typeof value === 'number' ? `${value}${unit}` : String(value ?? '');
  $: parsed = parseValue(rawStr);

  let displayValue = '';
  let visible = false;
  let mounted = false;
  let containerEl: HTMLElement;
  let rafId: number | null = null;
  let observer: IntersectionObserver | null = null;

  function easeOutExpo(t: number): number {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function formatNumber(n: number, decimals: number): string {
    return n.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: Math.abs(n) >= 1000
    });
  }

  // Exact final string: the original value text, never a rounded or partial frame
  function finalString(p: Parsed): string {
    return p.valid ? `${p.prefix}${formatNumber(p.num, p.decimals)}${p.suffix}` : rawStr;
  }

  function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && !!window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function cancel() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function animate(p: Parsed) {
    cancel();
    const end = finalString(p);
    if (!p.valid || prefersReducedMotion() || duration <= 0) {
      displayValue = end;
      return;
    }
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      if (progress >= 1) {
        displayValue = end; // snap exactly to the final value
        rafId = null;
        return;
      }
      const current = easeOutExpo(progress) * p.num;
      displayValue = `${p.prefix}${formatNumber(current, p.decimals)}${p.suffix}`;
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    // Safety net: if frames are throttled (background tab), still land on the final value
    setTimeout(() => {
      if (displayValue !== end && rafId !== null) {
        cancel();
        displayValue = end;
      }
    }, duration + 100);
  }

  // Before it is visible, show the start state; once visible, any value change re-animates
  $: if (!visible) displayValue = parsed.valid ? `${parsed.prefix}${formatNumber(0, parsed.decimals)}${parsed.suffix}` : rawStr;
  $: if (mounted && visible) animate(parsed);

  onMount(() => {
    mounted = true;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      visible = true;
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !visible) {
            visible = true;
            observer?.disconnect();
          }
        }
      },
      { threshold: 0.3 }
    );
    if (containerEl) observer.observe(containerEl);
  });

  onDestroy(() => {
    cancel();
    observer?.disconnect();
  });

  let showTooltip = false;
  let tooltipBelow = false;
  const tooltipId = `counter-tip-${Math.random().toString(36).slice(2, 9)}`;

  function handleEnter() {
    if (containerEl) {
      const rect = containerEl.getBoundingClientRect();
      tooltipBelow = rect.top < 320;
    }
    showTooltip = true;
  }

  function handleLeave() {
    showTooltip = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') showTooltip = false;
  }
</script>

<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
<div
  class="counter-card"
  class:visible
  bind:this={containerEl}
  on:mouseenter={handleEnter}
  on:mouseleave={handleLeave}
  on:focus={handleEnter}
  on:blur={handleLeave}
  on:keydown={handleKeydown}
  tabindex={tooltipText ? 0 : undefined}
  role="group"
  aria-label="{label}: {finalString(parsed)}"
  aria-describedby={tooltipText ? tooltipId : undefined}
>
  <div class="counter-display" aria-hidden="true">{displayValue}</div>
  <div class="counter-label" aria-hidden="true">{label}</div>

  {#if tooltipText}
    <div
      id={tooltipId}
      class="counter-tooltip"
      class:tooltip-below={tooltipBelow}
      class:tooltip-hidden={!showTooltip}
      role="tooltip"
    >
      <p>{tooltipText}</p>
      {#if source}
        <p class="tooltip-source">Source: {#if sourceUrl}<a href={sourceUrl} target="_blank" rel="noreferrer" tabindex={showTooltip ? 0 : -1}>{source}</a>{:else}{source}{/if}</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .counter-card {
    position: relative;
    text-align: center;
    padding: 1.25rem 1rem;
    min-height: 110px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 16px;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    cursor: default;
    transition:
      transform 0.3s ease,
      background 0.3s ease,
      opacity 0.6s ease,
      translate 0.6s ease;
    opacity: 0;
    translate: 0 20px;
  }

  .counter-card.visible {
    opacity: 1;
    translate: 0 0;
  }

  .counter-card:focus-visible {
    outline: 2px solid #8BC34A;
    outline-offset: 3px;
  }

  .counter-card:hover,
  .counter-card:focus-within {
    background: rgba(255, 255, 255, 0.15);
    transform: translateY(-2px);
    z-index: 100;
  }

  .counter-display {
    font-size: 2.2rem;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.03em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    margin-bottom: 0.35rem;
  }

  .counter-label {
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.7);
    line-height: 1.3;
    max-width: 180px;
    margin: 0 auto;
  }

  .counter-tooltip {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 50%;
    transform: translateX(-50%);
    background: #0f172a !important;
    color: #ffffff !important;
    border: 1px solid rgba(148, 163, 184, 0.4);
    border-radius: 10px;
    padding: 0.85rem 1.1rem;
    font-size: 0.85rem;
    font-weight: 500;
    line-height: 1.6;
    width: 280px;
    max-width: 90vw;
    z-index: 99999;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(0, 0, 0, 0.3);
    pointer-events: auto;
    animation: tooltip-fade-in 0.15s ease-out;
    isolation: isolate;
    opacity: 1 !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }

  /* kept in the DOM for aria-describedby, visually hidden until hover/focus */
  .counter-tooltip.tooltip-hidden {
    display: none;
  }

  .counter-tooltip::before {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-top-color: #0f172a;
  }

  /* flip to below when near top of viewport */
  .counter-tooltip.tooltip-below {
    bottom: auto;
    top: calc(100% + 10px);
  }
  .counter-tooltip.tooltip-below::before {
    top: auto;
    bottom: 100%;
    border-top-color: transparent;
    border-bottom-color: #0f172a;
  }

  @keyframes tooltip-fade-in {
    from { opacity: 0; transform: translateX(-50%) translateY(-4px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }

  .counter-tooltip p {
    margin: 0;
    color: #ffffff !important;
  }

  .tooltip-source {
    margin-top: 0.4rem !important;
    font-size: 0.7rem;
    color: rgba(255, 255, 255, 0.85) !important;
  }

  .tooltip-source a {
    color: #8BC34A;
    text-decoration: none;
    font-weight: 600;
  }

  @media (prefers-reduced-motion: reduce) {
    .counter-card {
      transition: none;
      opacity: 1;
      translate: 0 0;
    }
    .counter-tooltip {
      animation: none;
    }
  }

  @media (max-width: 768px) {
    .counter-display {
      font-size: 1.6rem;
    }

    .counter-label {
      font-size: 0.7rem;
    }

    .counter-tooltip {
      width: 220px;
      font-size: 0.72rem;
    }
  }
</style>
