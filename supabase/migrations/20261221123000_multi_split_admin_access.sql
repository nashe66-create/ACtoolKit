grant insert, update, delete on public.multi_split_approved_combinations to authenticated;
drop policy if exists "Product admins manage multi split combinations" on public.multi_split_approved_combinations;
create policy "Product admins manage multi split combinations"
on public.multi_split_approved_combinations
for all to authenticated
using (exists (
 select 1 from public.user_profiles up
 where up.user_id = (select auth.uid())
 and up.active = true
 and up.role in ('product_admin','system_admin')
))
with check (exists (
 select 1 from public.user_profiles up
 where up.user_id = (select auth.uid())
 and up.active = true
 and up.role in ('product_admin','system_admin')
));
