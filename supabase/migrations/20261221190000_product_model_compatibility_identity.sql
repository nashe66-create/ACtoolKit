create table if not exists public.product_compatibility_evidence (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('manufacturer_document','manufacturer_tool','workbook','user_confirmation','internal_review','other')),
  source_title text not null,
  source_url text,
  source_reference text,
  source_location text,
  confirmation_notes text,
  verification_status text not null default 'under_review' check (verification_status in ('unverified','under_review','verified','approved','rejected')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_compatibility_groups (
  id uuid primary key default gen_random_uuid(),
  manufacturer_id uuid not null references public.manufacturers(id) on delete restrict,
  group_code text not null,
  group_name text not null,
  equipment_role text not null check (equipment_role in ('indoor','outdoor')),
  platform_code text,
  indoor_style text,
  nominal_cooling_capacity_kw numeric(8,3),
  identity_notes text,
  source_status text not null default 'under_review' check (source_status in ('unverified','under_review','verified','approved','rejected','superseded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (manufacturer_id, group_code)
);

create table if not exists public.product_model_compatibility_members (
  id uuid primary key default gen_random_uuid(),
  product_model_id uuid not null references public.product_models(id) on delete cascade,
  compatibility_group_id uuid not null references public.product_compatibility_groups(id) on delete cascade,
  relationship_type text not null default 'same_compatibility_identity'
    check (relationship_type in ('same_compatibility_identity','platform_variant','approved_equivalent')),
  evidence_id uuid references public.product_compatibility_evidence(id) on delete restrict,
  source_status text not null default 'under_review'
    check (source_status in ('unverified','under_review','verified','approved','rejected','superseded')),
  valid_from date,
  valid_to date,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (product_model_id, compatibility_group_id),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);

create table if not exists public.product_model_replacements (
  id uuid primary key default gen_random_uuid(),
  old_product_model_id uuid not null references public.product_models(id) on delete restrict,
  new_product_model_id uuid not null references public.product_models(id) on delete restrict,
  relationship_type text not null check (relationship_type in ('replaced_by','superseded_by','code_revision','commercial_successor')),
  evidence_id uuid references public.product_compatibility_evidence(id) on delete restrict,
  source_status text not null default 'under_review'
    check (source_status in ('unverified','under_review','verified','approved','rejected')),
  effective_from date,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (old_product_model_id, new_product_model_id, relationship_type),
  check (old_product_model_id <> new_product_model_id)
);

create index if not exists idx_product_compat_members_group on public.product_model_compatibility_members(compatibility_group_id, source_status);
create index if not exists idx_product_compat_members_model on public.product_model_compatibility_members(product_model_id, source_status);
create index if not exists idx_product_model_replacements_old on public.product_model_replacements(old_product_model_id);
create index if not exists idx_product_model_replacements_new on public.product_model_replacements(new_product_model_id);

alter table public.product_compatibility_evidence enable row level security;
alter table public.product_compatibility_groups enable row level security;
alter table public.product_model_compatibility_members enable row level security;
alter table public.product_model_replacements enable row level security;

create policy "Public can read verified compatibility evidence" on public.product_compatibility_evidence
for select to anon, authenticated using (verification_status in ('verified','approved'));
create policy "Product admins manage compatibility evidence" on public.product_compatibility_evidence
for all to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));

create policy "Public can read verified compatibility groups" on public.product_compatibility_groups
for select to anon, authenticated using (source_status in ('verified','approved'));
create policy "Product admins manage compatibility groups" on public.product_compatibility_groups
for all to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));

create policy "Public can read verified model compatibility memberships" on public.product_model_compatibility_members
for select to anon, authenticated using (source_status in ('verified','approved'));
create policy "Product admins manage model compatibility memberships" on public.product_model_compatibility_members
for all to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));

create policy "Public can read verified model replacements" on public.product_model_replacements
for select to anon, authenticated using (source_status in ('verified','approved'));
create policy "Product admins manage model replacements" on public.product_model_replacements
for all to authenticated
using (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')))
with check (exists (select 1 from public.user_profiles up where up.user_id=(select auth.uid()) and up.active=true and up.role in ('product_admin','system_admin')));
