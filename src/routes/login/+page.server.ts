import { fail, redirect } from '@sveltejs/kit';
import { RETURN_COOKIE, returnPath } from '$lib/data/design-path';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  // Surface any error passed back via the URL (e.g. a stale email link).
  return { error: url.searchParams.get('error') };
};

export const actions: Actions = {
  'sign-in': async ({ request, locals, cookies }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '');
    const password = String(form.get('password') ?? '');

    if (!email || !password) {
      return fail(400, { error: 'Email and password are required.' });
    }

    const { data, error } = await locals.supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return fail(400, { error: error.message });
    }

    if (!data.session) {
      return fail(400, { error: 'No session returned from Supabase.' });
    }

    // signInWithPassword already persists the session cookies through the
    // server client's cookie handlers; no second setSession call needed.
    const next = returnPath(cookies.get(RETURN_COOKIE));
    cookies.delete(RETURN_COOKIE, { path: '/' });
    throw redirect(303, next);
  },

  'sign-in-microsoft': async ({ locals, url }) => {
    const { data, error } = await locals.supabase.auth.signInWithOAuth({
      provider: 'azure',
      options: {
        scopes: 'email openid profile',
        redirectTo: `${url.origin}/auth/callback`
      }
    });

    if (error) {
      const friendly = /not enabled|unsupported provider/i.test(error.message)
        ? 'Microsoft 365 sign-in is not enabled yet in CoolProgress Supabase (hcpmdkkavtadgugrqohl). Enable the Azure provider in Supabase Auth, or use email and password below.'
        : error.message;
      return fail(400, { error: friendly });
    }

    if (!data?.url) {
      return fail(400, { error: 'Could not start Microsoft 365 sign-in.' });
    }

    throw redirect(303, data.url);
  }
};
