-- Stage 2: sales-facing RLS and least-privilege defaults.
-- This migration is intentionally committed for review, not applied to production.
-- Apply only after it has passed on a disposable database and the role/caller test matrix.

begin;

-- Product models: sales users must not see draft/review records.
drop policy if exists authenticated_read_product_models on public.product_models;
create policy authenticated_read_product_models
on public.product_models for select to authenticated
using (
  source_status in ('verified','approved')
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

-- Relationships: both endpoints and the relationship itself must be published.
drop policy if exists authenticated_read_product_relationships on public.product_relationships;
create policy authenticated_read_product_relationships
on public.product_relationships for select to authenticated
using (
  (
    source_status in ('verified','approved')
    and compatibility_status in ('confirmed','conditional')
    and exists (select 1 from public.product_models pm
      where pm.id = source_product_id and pm.source_status in ('verified','approved'))
    and exists (select 1 from public.product_models pm
      where pm.id = target_product_id and pm.source_status in ('verified','approved'))
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin')
  )
);

-- Attribute values: no unverified values on published product detail pages.
drop policy if exists authenticated_read_product_attribute_values on public.product_attribute_values;
create policy authenticated_read_product_attribute_values
on public.product_attribute_values for select to authenticated
using (
  (
    source_status in ('verified','approved')
    and exists (select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved'))
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin')
  )
);

-- Identifiers and media are scoped to published parent models.
drop policy if exists authenticated_read_product_identifiers on public.product_identifiers;
create policy authenticated_read_product_identifiers
on public.product_identifiers for select to authenticated
using (
  exists (select 1 from public.product_models pm
    where pm.id = product_model_id and pm.source_status in ('verified','approved'))
  or exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_product_media on public.product_media;
create policy authenticated_read_product_media
on public.product_media for select to authenticated
using (
  (
    verification_status = 'accepted'
    and exists (select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved'))
  )
  or exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin'))
);

-- Current public documents remain visible; administrators retain review visibility.
drop policy if exists authenticated_read_documents on public.documents;
create policy authenticated_read_documents
on public.documents for select to authenticated
using (
  (
    document_status = 'current'
    and source_url is not null
    and public.is_public_product_document(id)
  )
  or exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_model_documents on public.product_model_documents;
create policy authenticated_read_model_documents
on public.product_model_documents for select to authenticated
using (
  (
    exists (select 1 from public.documents d
      where d.id = document_id and d.document_status = 'current')
    and exists (select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved'))
  )
  or exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true and up.role in ('product_admin','system_admin'))
);

-- Internal source, evidence, import and verification tables are admin-only.
drop policy if exists authenticated_read_compatibility_rules on public.compatibility_rules;
create policy compatibility_rules_admin_read on public.compatibility_rules
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_data_sources on public.data_sources;
create policy data_sources_admin_read on public.data_sources
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_document_versions on public.document_versions;
create policy document_versions_admin_read on public.document_versions
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_evidence_records on public.evidence_records;
create policy evidence_records_admin_read on public.evidence_records
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_import_batches on public.import_batches;
create policy import_batches_admin_read on public.import_batches
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_import_rows on public.import_rows;
create policy import_rows_admin_read on public.import_rows
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_verification_records on public.verification_records;
create policy verification_records_admin_read on public.verification_records
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

drop policy if exists authenticated_read_sbs_items on public.sbs_items;
create policy sbs_items_admin_read on public.sbs_items
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

-- Public compatibility memberships/replacements must point to published products.
drop policy if exists "Public can read verified model compatibility memberships"
on public.product_model_compatibility_members;
create policy "Public can read verified model compatibility memberships"
on public.product_model_compatibility_members for select to anon, authenticated
using (
  source_status in ('verified','approved')
  and exists (select 1 from public.product_models pm
    where pm.id = product_model_id and pm.source_status in ('verified','approved'))
);

drop policy if exists "Public can read verified model replacements"
on public.product_model_replacements;
create policy "Public can read verified model replacements"
on public.product_model_replacements for select to anon, authenticated
using (
  source_status in ('verified','approved')
  and exists (select 1 from public.product_models pm
    where pm.id = old_product_model_id and pm.source_status in ('verified','approved'))
  and exists (select 1 from public.product_models pm
    where pm.id = new_product_model_id and pm.source_status in ('verified','approved'))
);

-- Remove broad browser write grants. Existing admin writes are explicitly restored
-- only for the five tables used by the current administrator panels.
revoke insert, update, delete, truncate, references, trigger
on all tables in schema public from anon;

revoke insert, update, delete, truncate, references, trigger
on all tables in schema public from authenticated;

grant insert, update, delete on
  public.product_attribute_evidence,
  public.product_compatibility_evidence,
  public.product_compatibility_groups,
  public.product_model_compatibility_members,
  public.product_model_replacements,
  public.multi_split_approved_combinations
to authenticated;

-- Prevent future tables, sequences and functions from inheriting broad browser grants.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role supabase_admin in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role supabase_admin in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
alter default privileges for role supabase_admin in schema public
  revoke execute on functions from anon, authenticated;

commit;
