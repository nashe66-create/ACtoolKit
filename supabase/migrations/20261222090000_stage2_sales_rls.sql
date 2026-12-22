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

-- The single-split RPC is SECURITY DEFINER, so it must enforce publication
-- status itself rather than relying on underlying table RLS.
create or replace function public.get_release1_single_split_options(
  p_range text,
  p_capacity_kw numeric default null
)
returns table (
  range_name text,
  cooling_capacity_kw numeric,
  indoor_model_code text,
  outdoor_model_code text,
  indoor_category text,
  outdoor_category text,
  nominal_heating_capacity_kw numeric,
  eer numeric,
  cop numeric,
  indoor_selector_code text,
  outdoor_selector_code text,
  compatibility_status text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select pf.name, cool.value_number, indoor.model_code, outdoor.model_code,
         indoor_cat.name, outdoor_cat.name,
         heat.value_number, eer.value_number, cop.value_number,
         ia.identifier_value, oa.identifier_value, rel.compatibility_status
  from public.product_families pf
  join public.product_models indoor
    on indoor.family_id = pf.id
   and indoor.product_type = 'indoor_unit'
   and indoor.source_status in ('verified','approved')
  join public.product_models outdoor
    on outdoor.family_id = pf.id
   and outdoor.product_type = 'outdoor_unit'
   and outdoor.source_status in ('verified','approved')
  join public.product_relationships rel
    on rel.source_product_id = indoor.id
   and rel.target_product_id = outdoor.id
   and rel.relationship_type = 'compatible_outdoor_unit'
   and rel.compatibility_status = 'confirmed'
   and rel.source_status in ('verified','approved')
  join public.product_categories indoor_cat
    on indoor_cat.id = indoor.category_id and indoor_cat.name = 'Wall Mounted'
  join public.product_categories outdoor_cat
    on outdoor_cat.id = outdoor.category_id and outdoor_cat.name = 'Outdoor Units'
  cross join lateral (
    select pav.value_number
    from public.product_attribute_values pav
    join public.attribute_definitions ad on ad.id = pav.attribute_definition_id
    where pav.product_model_id = indoor.id
      and ad.attribute_key = 'nominal_cooling_capacity_kw'
      and pav.source_status in ('verified','approved')
    limit 1
  ) cool
  left join lateral (
    select pav.value_number
    from public.product_attribute_values pav
    join public.attribute_definitions ad on ad.id = pav.attribute_definition_id
    where pav.product_model_id = indoor.id
      and ad.attribute_key = 'nominal_heating_capacity_kw'
      and pav.source_status in ('verified','approved')
    limit 1
  ) heat on true
  left join lateral (
    select pav.value_number
    from public.product_attribute_values pav
    join public.attribute_definitions ad on ad.id = pav.attribute_definition_id
    where pav.product_model_id = indoor.id
      and ad.attribute_key = 'eer'
      and pav.source_status in ('verified','approved')
    limit 1
  ) eer on true
  left join lateral (
    select pav.value_number
    from public.product_attribute_values pav
    join public.attribute_definitions ad on ad.id = pav.attribute_definition_id
    where pav.product_model_id = indoor.id
      and ad.attribute_key = 'cop'
      and pav.source_status in ('verified','approved')
    limit 1
  ) cop on true
  left join lateral (
    select pi.identifier_value
    from public.product_identifiers pi
    where pi.product_model_id = indoor.id
      and pi.identifier_type = 'selector_code_alias'
      and pi.source_status in ('verified','approved')
    limit 1
  ) ia on true
  left join lateral (
    select pi.identifier_value
    from public.product_identifiers pi
    where pi.product_model_id = outdoor.id
      and pi.identifier_type = 'selector_code_alias'
      and pi.source_status in ('verified','approved')
    limit 1
  ) oa on true
  where pf.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'
    and (lower(p_range) = 'all' or lower(pf.name) = lower(p_range))
    and pf.name in ('Sensira','Comfora')
    and (p_capacity_kw is null or cool.value_number >= p_capacity_kw)
  order by cool.value_number, indoor.model_code;
$function$;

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
  revoke execute on functions from public, anon, authenticated;

commit;
