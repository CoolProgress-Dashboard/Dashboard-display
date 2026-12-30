import { redirect } from '@sveltejs/kit';
import { designOf } from '$lib/data/design-path';

export const load = ({ url }: { url: URL }) => {
  throw redirect(302, designOf(url.pathname) ? '/new/progress' : '/dashboard/progress');
};
