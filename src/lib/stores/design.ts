import { readable } from 'svelte/store';
import { designOf, toCurrent, toNew } from '$lib/data/design-path';

/**
 * The address decides the design (30 Dec 2026): /new/... shows the new one, /dashboard/... the current one.
 * Method pages belong to both, so the tab remembers which design the reader came from.
 * The switch appears on the current pages only in a browser that has opened the new design before.
 */
const KNOWN = 'coolprogress-new-design';
const TAB = 'coolprogress-tab-design';
const get = (store: 'localStorage' | 'sessionStorage', key: string) => { try { return window[store].getItem(key); } catch { return null; } };
const set = (store: 'localStorage' | 'sessionStorage', key: string, value: string) => { try { window[store].setItem(key, value); } catch { /* storage blocked */ } };

const inBrowser = typeof window !== 'undefined';
const fromPath = inBrowser ? designOf(window.location.pathname) : null;
export const isNew = fromPath ?? (inBrowser && get('sessionStorage', TAB) === 'new');
if (fromPath !== null) set('sessionStorage', TAB, isNew ? 'new' : 'current');
if (isNew) set('localStorage', KNOWN, 'on');

export const newDesign = readable(isNew);
export const designKnown = isNew || (inBrowser && get('localStorage', KNOWN) !== null);

/** Opens the same page in the other design. A full load, because charts take their font when they are drawn. */
export function chooseDesign(on: boolean) {
  const { pathname, search, hash } = window.location;
  if (on !== isNew) window.location.assign((on ? toNew : toCurrent)(pathname) + search + hash);
}

/** Links in the pages are written as /dashboard/... In the new design they lead to /new/..., also when a page adds them later. */
export function keepDesign(node: HTMLElement) {
  if (!isNew) return;
  const fix = () => node.querySelectorAll('a[href^="/dashboard"]').forEach(a => a.setAttribute('href', toNew(a.getAttribute('href')!)));
  fix();
  const observer = new MutationObserver(fix);
  observer.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
  return { destroy: () => observer.disconnect() };
}

/** In the new design the partners stand in front, and our own model is named in the method notes */
export const OWN_CALCULATION = isNew ? 'Model calculation' : 'HEAT calculation';
export const creditText = (s: string) => s.replace('HEAT calculation', OWN_CALCULATION);
