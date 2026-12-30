import { get, writable } from 'svelte/store';

/**
 * The new design is an alternative to the current one (30 Dec 2026). It is stored in the reader's browser only:
 * 'on' = new design, 'off' = current design, nothing = never opened, so the site looks as before and shows no switch.
 * /dashboard/progress-new switches it on.
 */
const KEY = 'coolprogress-new-design';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export const newDesign = writable(read() === 'on');
export const designKnown = read() !== null;

/** Loads the page again, because charts take their font when they are drawn */
export function chooseDesign(on: boolean, path = window.location.pathname + window.location.search) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: the design cannot be kept */ }
  if (path === window.location.pathname + window.location.search) window.location.reload();
  else window.location.replace(path);
}

/** In the new design the partners stand in front, and our own model is named in the method notes */
export const OWN_CALCULATION = get(newDesign) ? 'Model calculation' : 'HEAT calculation';
export const creditText = (s: string) => s.replace('HEAT calculation', OWN_CALCULATION);
