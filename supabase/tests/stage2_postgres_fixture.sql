-- Minimal Supabase-compatible PostgreSQL fixture for migration execution tests.
-- This is disposable CI data only; it does not connect to a Supabase project.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create role supabase_admin nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.user_profiles (
  user_id uuid primary key, active boolean not null default true, role text not null
);
create table public.product_families (
  id uuid primary key, name text, manufacturer_id uuid
);
create table public.product_categories (id uuid primary key, name text);
create table public.product_models (
  id uuid primary key, family_id uuid, product_type text, category_id uuid,
  model_code text, source_status text
);
create table public.product_relationships (
  id uuid primary key, source_product_id uuid, target_product_id uuid,
  relationship_type text, compatibility_status text, source_status text
);
create table public.attribute_definitions (id uuid primary key, attribute_key text);
create table public.product_attribute_values (
  id uuid primary key, product_model_id uuid, attribute_definition_id uuid,
  value_number numeric, source_status text
);
create table public.product_identifiers (
  id uuid primary key, product_model_id uuid, identifier_type text,
  identifier_value text, source_status text
);
create table public.product_media (
  id uuid primary key, product_model_id uuid, verification_status text
);
create table public.documents (
  id uuid primary key, document_status text, source_url text
);
create table public.product_model_documents (
  id uuid primary key, product_model_id uuid, document_id uuid
);
create table public.compatibility_rules (id uuid primary key);
create table public.data_sources (id uuid primary key);
create table public.document_versions (id uuid primary key);
create table public.evidence_records (id uuid primary key);
create table public.import_batches (id uuid primary key);
create table public.import_rows (id uuid primary key);
create table public.verification_records (id uuid primary key);
create table public.sbs_items (id uuid primary key);
create table public.product_attribute_evidence (id uuid primary key);
create table public.product_compatibility_evidence (id uuid primary key);
create table public.product_compatibility_groups (id uuid primary key);
create table public.product_model_compatibility_members (
  id uuid primary key, product_model_id uuid, source_status text
);
create table public.product_model_replacements (
  id uuid primary key, old_product_model_id uuid, new_product_model_id uuid,
  source_status text
);
create table public.multi_split_approved_combinations (id uuid primary key);
create table public.multi_split_combination_rules (id uuid primary key, approval_status text);
create table public.multi_split_indoor_outdoor_compatibility (id uuid primary key, source_status text);
create table public.multi_split_indoor_sku_routes (id uuid primary key, source_status text);
create table public.multi_split_outdoor_models (id uuid primary key, source_status text);
create table public.multi_split_platform_routes (id uuid primary key, source_status text);

-- Public document helper referenced by the document RLS predicate.
create function public.is_public_product_document(uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$ select false $$;

-- Stub with the exact return signature so CREATE OR REPLACE can be exercised.
create function public.get_release1_single_split_options(text, numeric)
returns table (
  range_name text, cooling_capacity_kw numeric, indoor_model_code text,
  outdoor_model_code text, indoor_category text, outdoor_category text,
  nominal_heating_capacity_kw numeric, eer numeric, cop numeric,
  indoor_selector_code text, outdoor_selector_code text, compatibility_status text
)
language sql stable security definer set search_path = public, pg_temp
as $$ select null::text, null::numeric, null::text, null::text, null::text,
 null::text, null::numeric, null::numeric, null::numeric, null::text, null::text, null::text
 where false $$;

-- Match the live schema's RLS-enabled baseline.
alter table public.product_models enable row level security;
alter table public.product_relationships enable row level security;
alter table public.product_attribute_values enable row level security;
alter table public.product_identifiers enable row level security;
alter table public.product_media enable row level security;
alter table public.documents enable row level security;
alter table public.product_model_documents enable row level security;
alter table public.compatibility_rules enable row level security;
alter table public.data_sources enable row level security;
alter table public.document_versions enable row level security;
alter table public.evidence_records enable row level security;
alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.verification_records enable row level security;
alter table public.sbs_items enable row level security;
alter table public.product_model_compatibility_members enable row level security;
alter table public.product_model_replacements enable row level security;
alter table public.multi_split_approved_combinations enable row level security;

-- Existing permissive policies that the migration is expected to replace.
create policy authenticated_read_product_models on public.product_models for select to authenticated using (true);
create policy authenticated_read_product_relationships on public.product_relationships for select to authenticated using (true);
create policy authenticated_read_product_attribute_values on public.product_attribute_values for select to authenticated using (true);
create policy authenticated_read_product_identifiers on public.product_identifiers for select to authenticated using (true);
create policy authenticated_read_product_media on public.product_media for select to authenticated using (true);
create policy authenticated_read_documents on public.documents for select to authenticated using (true);
create policy authenticated_read_model_documents on public.product_model_documents for select to authenticated using (true);
create policy authenticated_read_compatibility_rules on public.compatibility_rules for select to authenticated using (true);
create policy authenticated_read_data_sources on public.data_sources for select to authenticated using (true);
create policy authenticated_read_document_versions on public.document_versions for select to authenticated using (true);
create policy authenticated_read_evidence_records on public.evidence_records for select to authenticated using (true);
create policy authenticated_read_import_batches on public.import_batches for select to authenticated using (true);
create policy authenticated_read_import_rows on public.import_rows for select to authenticated using (true);
create policy authenticated_read_verification_records on public.verification_records for select to authenticated using (true);
create policy authenticated_read_sbs_items on public.sbs_items for select to authenticated using (true);

create policy "Public can read verified model compatibility memberships"
on public.product_model_compatibility_members for select to anon, authenticated using (true);
create policy "Public can read verified model replacements"
on public.product_model_replacements for select to anon, authenticated using (true);
create policy "Admin manages approved combinations"
on public.multi_split_approved_combinations for all to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id = auth.uid() and up.active = true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id = auth.uid() and up.active = true and up.role in ('product_admin','system_admin')));

-- Existing table grants mimic the broad browser grants being removed.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant execute on all functions in schema public to public, anon, authenticated;
