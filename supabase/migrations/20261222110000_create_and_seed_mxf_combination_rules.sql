-- Persist the operationally confirmed MXF combination rules used by the selector.
create table if not exists public.multi_split_combination_rules (
  id uuid primary key default gen_random_uuid(),
  route_code text not null references public.multi_split_platform_routes(route_code),
  outdoor_model_id uuid not null references public.multi_split_outdoor_models(id) on delete cascade,
  indoor_group_codes text[] not null,
  indoor_count integer not null check (indoor_count > 0),
  rule_status text not null check (rule_status in ('candidate','operational_confirmed','manufacturer_approved','rejected')),
  evidence_reference text,
  conditions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists multi_split_combination_rules_identity_idx
  on public.multi_split_combination_rules(route_code, outdoor_model_id, indoor_group_codes);

alter table public.multi_split_combination_rules enable row level security;

drop policy if exists "Public can read confirmed multi split combinations" on public.multi_split_combination_rules;
create policy "Public can read confirmed multi split combinations"
  on public.multi_split_combination_rules for select to anon, authenticated
  using (rule_status in ('operational_confirmed','manufacturer_approved'));

drop policy if exists "Product admins manage multi split combinations" on public.multi_split_combination_rules;
create policy "Product admins manage multi split combinations"
  on public.multi_split_combination_rules for all to authenticated
  using (exists (
    select 1 from public.user_profiles up
    where up.user_id = auth.uid() and up.active = true
      and up.role in ('product_admin','system_admin')
  ))
  with check (exists (
    select 1 from public.user_profiles up
    where up.user_id = auth.uid() and up.active = true
      and up.role in ('product_admin','system_admin')
  ));

grant select on public.multi_split_combination_rules to anon, authenticated;
grant insert, update, delete on public.multi_split_combination_rules to authenticated;

-- Operational confirmation supplied by the project owner: FTXF-F indoor units
-- are currently being used with MXF-B outdoor units in real installations.
-- This is operational evidence, not a manufacturer-published complete-system approval.
with rules(outdoor_code, indoor_codes) as (
  values
    ('2MXF40B2V1B', array['SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('2MXF50B2V1B', array['SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('3MXF52B2V1B', array['SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('3MXF68B2V1B', array['SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('3MXF52B2V1B', array['SENSIRA-FTXF-20','SENSIRA-FTXF-42']::text[]),
    ('3MXF68B2V1B', array['SENSIRA-FTXF-20','SENSIRA-FTXF-42']::text[]),
    ('3MXF52B2V1B', array['SENSIRA-FTXF-20','SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('3MXF68B2V1B', array['SENSIRA-FTXF-20','SENSIRA-FTXF-25','SENSIRA-FTXF-35']::text[]),
    ('3MXF68B2V1B', array['SENSIRA-FTXF-25','SENSIRA-FTXF-35','SENSIRA-FTXF-42']::text[])
)
insert into public.multi_split_combination_rules
  (route_code, outdoor_model_id, indoor_group_codes, indoor_count, rule_status, evidence_reference, conditions)
select 'MXF', o.id, r.indoor_codes, cardinality(r.indoor_codes),
  'operational_confirmed',
  'Daikin_Multi_Split_Selector_Comparison_v2.xlsx candidate combinations; project owner confirms FTXF-F indoor units are used with MXF-B outdoor units in real installations.',
  jsonb_build_object(
    'operational_pairing_confirmed', true,
    'source_candidate_rule', true,
    'manufacturer_complete_system_approval', false,
    'capacity_ratio_requires_technical_review', true,
    'installation_conditions_require_technical_review', true
  )
from rules r
join public.product_models pm on upper(pm.model_code) = r.outdoor_code
join public.multi_split_outdoor_models o on o.product_model_id = pm.id and o.route_code = 'MXF'
on conflict (route_code, outdoor_model_id, indoor_group_codes) do update
set rule_status = excluded.rule_status,
    evidence_reference = excluded.evidence_reference,
    conditions = excluded.conditions,
    updated_at = now();
