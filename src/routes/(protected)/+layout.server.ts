import { redirect } from '@sveltejs/kit';
import { designOf, RETURN_COOKIE } from '$lib/data/design-path';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url, cookies, untrack }) => {
  // Validate the token with Supabase before granting access. A cookie-only
  // session (locals.getSession) can be stale or forged.
  const user = await locals.getUser();
  if (!user) {
    // untrack: this check must not run again on every page change
    const path = untrack(() => url.pathname);
    if (designOf(path)) cookies.set(RETURN_COOKIE, path, { path: '/', maxAge: 1800, httpOnly: true, sameSite: 'lax' });
    else cookies.delete(RETURN_COOKIE, { path: '/' });
    throw redirect(303, '/login');
  }

  const session = await locals.getSession();
  return { session };
};
