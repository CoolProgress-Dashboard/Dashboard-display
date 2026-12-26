import { redirect } from '@sveltejs/kit';

// The chart and the map now share one method page
export const load = () => redirect(308, '/methodology/emissions-map');
