import type { Reroute } from '@sveltejs/kit';
import { toCurrent } from '$lib/data/design-path';

// Every page of the dashboard has a second address for the new design: /new/... uses the page files of /dashboard/...
export const reroute: Reroute = ({ url }) => toCurrent(url.pathname);
