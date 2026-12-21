create table if not exists public.multi_split_approved_combinations (
 id uuid primary key default gen_random_uuid(),
 manufacturer_id uuid not null references public.manufacturers(id) on delete restrict,
 outdoor_product_model_id uuid not null references public.product_models(id) on delete restrict,
 indoor_product_model_ids uuid[] not null,
 compatibility_status text not null check (compatibility_status in ('confirmed','conditional','unsupported')),
 source_status text not null default 'unverified' check (source_status in ('unverified','under_review','verified','approved','rejected')),
 conditions jsonb not null default '{}'::jsonb,
 notes text,
 evidence_url text,
 evidence_title text,
 source_reference text,
 valid_from date,
 valid_to date,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint multi_split_indoor_units_nonempty check (cardinality(indoor_product_model_ids) > 0),
 constraint multi_split_no_duplicate_indoor_units check (cardinality(indoor_product_model_ids) = (select count(distinct x) from unnest(indoor_product_model_ids) x)),
 constraint multi_split_outdoor_not_indoor check (not (outdoor_product_model_id = any(indoor_product_model_ids)))
);
create index if not exists multi_split_combinations_outdoor_idx on public.multi_split_approved_combinations(outdoor_product_model_id);
create index if not exists multi_split_combinations_status_idx on public.multi_split_approved_combinations(source_status,compatibility_status);
alter table public.multi_split_approved_combinations enable row level security;
drop policy if exists "Public can read verified multi split combinations" on public.multi_split_approved_combinations;
create policy "Public can read verified multi split combinations" on public.multi_split_approved_combinations for select to anon, authenticated using (source_status in ('verified','approved') and compatibility_status in ('confirmed','conditional'));
revoke all on public.multi_split_approved_combinations from anon, authenticated;
grant select on public.multi_split_approved_combinations to anon, authenticated;
