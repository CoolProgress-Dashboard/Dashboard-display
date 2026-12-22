import { supabaseBrowser } from '$lib/supabase/client';

export type NewsRole = 'approver' | 'maintainer';
export type NewsTask = { label: string; open: number; title: string };
type Row = { status: string; site_update: string | null; site_update_done: boolean };

/** What the signed-in person has to do in the Cool News review; null for everyone who is not on the reviewer list. */
export function newsTask(role: string | undefined, rows: Row[]): NewsTask | null {
  const pending = rows.filter((r) => r.status === 'pending').length;
  if (role === 'approver') return { label: 'Approve news', open: pending, title: `${pending} waiting for approval` };
  if (role === 'maintainer') {
    const edits = rows.filter((r) => r.status === 'approved' && r.site_update && !r.site_update_done).length;
    return { label: 'Edit news', open: pending + edits, title: `${pending} waiting for approval, ${edits} approved with a website edit to do` };
  }
  return null;
}

/** The database shows each user only their own reviewer row, so the role follows from the login. */
export async function loadNewsTask(): Promise<NewsTask | null> {
  const db = supabaseBrowser as any; // news tables are not in the generated types yet
  const rev = await db.from('news_reviewers').select('role').limit(1);
  const role = rev.data?.[0]?.role;
  if (!role) return null;
  const { data } = await db.from('news_candidates').select('status, site_update, site_update_done').neq('status', 'rejected');
  return newsTask(role, data ?? []);
}
