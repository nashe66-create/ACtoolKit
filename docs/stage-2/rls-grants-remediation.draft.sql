-- DRAFT ONLY — do not apply to production.
-- Intended to be tested on a disposable Supabase branch/local database first.
-- Stage 2 security remediation, based on live read-only inventory 2026-12-22.

begin;

-- Admin predicate is deliberately tied to the protected user_profiles row and auth.uid().
-- It does not trust user_metadata or client-provided role values.

-- 1) Product identity and relationship visibility.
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

drop policy if exists authenticated_read_product_relationships on public.product_relationships;
create policy authenticated_read_product_relationships
on public.product_relationships for select to authenticated
using (
  (
    source_status in ('verified','approved')
    and compatibility_status in ('confirmed','conditional')
    and exists (
      select 1 from public.product_models src
      where src.id = source_product_id and src.source_status in ('verified','approved')
    )
    and exists (
      select 1 from public.product_models dst
      where dst.id = target_product_id and dst.source_status in ('verified','approved')
    )
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

drop policy if exists authenticated_read_product_attribute_values on public.product_attribute_values;
create policy authenticated_read_product_attribute_values
on public.product_attribute_values for select to authenticated
using (
  (
    source_status in ('verified','approved')
    and exists (
      select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved')
    )
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid())
      and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

-- 2) Related product data. Admins retain review visibility.
drop policy if exists authenticated_read_product_identifiers on public.product_identifiers;
create policy authenticated_read_product_identifiers
on public.product_identifiers for select to authenticated
using (
  exists (
    select 1 from public.product_models pm
    where pm.id = product_model_id and pm.source_status in ('verified','approved')
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

drop policy if exists authenticated_read_product_media on public.product_media;
create policy authenticated_read_product_media
on public.product_media for select to authenticated
using (
  (
    verification_status = 'accepted'
    and exists (
      select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved')
    )
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

drop policy if exists authenticated_read_documents on public.documents;
create policy authenticated_read_documents
on public.documents for select to authenticated
using (
  (
    document_status = 'current'
    and source_url is not null
    and public.is_public_product_document(id)
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

drop policy if exists authenticated_read_model_documents on public.product_model_documents;
create policy authenticated_read_model_documents
on public.product_model_documents for select to authenticated
using (
  (
    exists (
      select 1 from public.documents d
      where d.id = document_id and d.document_status = 'current'
    )
    and exists (
      select 1 from public.product_models pm
      where pm.id = product_model_id and pm.source_status in ('verified','approved')
    )
  )
  or exists (
    select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin')
  )
);

-- 3) Admin-only review/import tables currently readable by every authenticated user.
-- Existing table names/policies are confirmed in the Stage 2 baseline.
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

-- 4) Grants: remove anonymous writes and authenticated write privileges by default.
-- Public SELECT grants are left intact and still constrained by RLS.
revoke insert, update, delete, truncate, references, trigger
on all tables in schema public from anon;

revoke insert, update, delete, truncate, references, trigger
on all tables in schema public from authenticated;

-- Re-grant only the direct client writes used by existing administrator UI flows.
-- RLS admin policies on each table remain mandatory.
grant insert, update, delete
on public.product_attribute_evidence,
   public.product_compatibility_evidence,
   public.product_compatibility_groups,
   public.product_model_compatibility_members,
   public.product_model_replacements
to authenticated;

commit;

-- Follow-up required before migration acceptance:
-- * Check default privileges (ALTER DEFAULT PRIVILEGES) for anon/authenticated.
-- * Verify column-level grants and sequence grants.
-- * Review is_public_product_document(uuid) body before applying document policies.
-- * Verify no other direct browser writes exist beyond the five tables above.
-- * Run role matrix and UI caller tests on a disposable Supabase branch.


-- 5) Admin-only data currently exposed to every authenticated account.
drop policy if exists authenticated_read_sbs_items on public.sbs_items;
create policy sbs_items_admin_read on public.sbs_items
for select to authenticated using (
  exists (select 1 from public.user_profiles up
    where up.user_id = (select auth.uid()) and up.active = true
      and up.role in ('product_admin','system_admin'))
);

-- Restrict compatibility identity membership and replacement rows to published products.
-- Existing admin ALL policies remain in force.
drop policy if exists "Public can read verified model compatibility memberships"
on public.product_model_compatibility_members;
create policy "Public can read verified model compatibility memberships"
on public.product_model_compatibility_members for select to anon, authenticated
using (
  source_status in ('verified','approved')
  and exists (
    select 1 from public.product_models pm
    where pm.id = product_model_id and pm.source_status in ('verified','approved')
  )
);

drop policy if exists "Public can read verified model replacements"
on public.product_model_replacements;
create policy "Public can read verified model replacements"
on public.product_model_replacements for select to anon, authenticated
using (
  source_status in ('verified','approved')
  and exists (
    select 1 from public.product_models old_pm
    where old_pm.id = old_product_model_id and old_pm.source_status in ('verified','approved')
  )
  and exists (
    select 1 from public.product_models new_pm
    where new_pm.id = new_product_model_id and new_pm.source_status in ('verified','approved')
  )
);

-- 6) Stop the same broad privileges being reintroduced by future objects.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
