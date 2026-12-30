// The new design has its own address for every page (30 Dec 2026): /new/emissions shows the same page as /dashboard/emissions.
/** true = new design, false = current design, null = a page that both share, such as the method pages and the login */
export const designOf = (path: string): boolean | null => /^\/new(\/|$)/.test(path) ? true : /^\/dashboard(\/|$)/.test(path) ? false : null;
/** The page file that belongs to an address */
export const toCurrent = (path: string) => path.replace(/^\/new(?=[/?#]|$)/, '/dashboard');
export const toNew = (path: string) => path.replace(/^\/dashboard(?=[/?#]|$)/, '/new');

/** Someone who opens a link to the new design without being signed in comes back to it after the login */
export const RETURN_COOKIE = 'after-login';
export const returnPath = (value: string | undefined) => value && /^\/new(\/[a-z-]+)*$/.test(value) ? value : '/dashboard';
