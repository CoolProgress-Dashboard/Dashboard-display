import { describe, expect, it, vi } from 'vitest';
vi.mock('$lib/supabase/client', () => ({ supabaseBrowser: {} }));
import { newsTask } from '$lib/services/news-role';

const rows = [
  { status: 'pending', site_update: 'x', site_update_done: false },
  { status: 'approved', site_update: 'x', site_update_done: false },
  { status: 'approved', site_update: 'x', site_update_done: true },
  { status: 'approved', site_update: null, site_update_done: false }
];

describe('news task by login', () => {
  it('approvers see only what waits for approval', () => {
    expect(newsTask('approver', rows)).toMatchObject({ label: 'Approve news', open: 1 });
  });
  it('maintainers also see open website edits', () => {
    expect(newsTask('maintainer', rows)).toMatchObject({ label: 'Edit news', open: 2 });
  });
  it('everyone else sees nothing', () => {
    expect(newsTask(undefined, rows)).toBeNull();
  });
});
