-- STEP 2 of 2, run AFTER the new dashboard version is live. DRAFT, not run yet.
-- Only signed-in users can read the JRAIA table. The previous dashboard version read it with the public key,
-- so running this too early would empty its charts. Service key access (data updates) is not affected.
begin;
alter table public.jraia_inverter_refrigerant_regional enable row level security;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'jraia_inverter_refrigerant_regional' loop
    execute format('drop policy %I on public.jraia_inverter_refrigerant_regional', p.policyname);
  end loop;
end $$;
revoke all on public.jraia_inverter_refrigerant_regional from anon, public;
revoke insert, update, delete, truncate on public.jraia_inverter_refrigerant_regional from authenticated;
grant select on public.jraia_inverter_refrigerant_regional to authenticated;
create policy "Signed-in users can read" on public.jraia_inverter_refrigerant_regional
  for select to authenticated using (true);
commit;

-- To undo: grant select on public.jraia_inverter_refrigerant_regional to anon;
--          create policy "Allow anon reads" on public.jraia_inverter_refrigerant_regional for select using (true);
