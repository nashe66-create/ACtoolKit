-- Product-level evidence records for individual technical specifications.
-- This migration is idempotent so it can reconcile environments where the table
-- was initially created during the Sprint 2 implementation.
create table if not exists public.product_attribute_evidence (
  id uuid primary key default gen_random_uuid(),
  product_attribute_value_id uuid not null references public.product_attribute_values(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  evidence_type text not null default 'manufacturer_document',
  source_url text,
  page_reference text,
  excerpt text,
  verification_status text not null default 'unverified',
  reviewer_notes text,
  created_by uuid not null default auth.uid() references auth.users(id),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_attribute_evidence_type_check check (evidence_type in ('manufacturer_document','manufacturer_webpage','technical_bulletin','internal_workbook','other')),
  constraint product_attribute_evidence_status_check check (verification_status in ('unverified','under_review','verified','approved','rejected')),
  constraint product_attribute_evidence_source_check check (document_id is not null or nullif(btrim(source_url),'') is not null),
  constraint product_attribute_evidence_verification_check check ((verification_status in ('verified','approved') and verified_by is not null and verified_at is not null) or verification_status not in ('verified','approved'))
);
create index if not exists product_attribute_evidence_value_idx on public.product_attribute_evidence(product_attribute_value_id,created_at desc);
create index if not exists product_attribute_evidence_document_idx on public.product_attribute_evidence(document_id) where document_id is not null;
alter table public.product_attribute_evidence enable row level security;
revoke all on public.product_attribute_evidence from anon,authenticated;
grant select on public.product_attribute_evidence to anon,authenticated;
grant insert,update,delete on public.product_attribute_evidence to authenticated;
drop policy if exists product_attribute_evidence_public_read on public.product_attribute_evidence;
create policy product_attribute_evidence_public_read on public.product_attribute_evidence for select to anon
using (verification_status in ('verified','approved') and exists (
 select 1 from public.product_attribute_values pav join public.product_models pm on pm.id=pav.product_model_id
 where pav.id=product_attribute_evidence.product_attribute_value_id and pav.source_status in ('verified','approved') and pm.source_status in ('verified','approved')
));
drop policy if exists product_attribute_evidence_admin_read on public.product_attribute_evidence;
create policy product_attribute_evidence_admin_read on public.product_attribute_evidence for select to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));
drop policy if exists product_attribute_evidence_admin_insert on public.product_attribute_evidence;
create policy product_attribute_evidence_admin_insert on public.product_attribute_evidence for insert to authenticated
with check (created_by=(select auth.uid()) and exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));
drop policy if exists product_attribute_evidence_admin_update on public.product_attribute_evidence;
create policy product_attribute_evidence_admin_update on public.product_attribute_evidence for update to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));
drop policy if exists product_attribute_evidence_admin_delete on public.product_attribute_evidence;
create policy product_attribute_evidence_admin_delete on public.product_attribute_evidence for delete to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));
