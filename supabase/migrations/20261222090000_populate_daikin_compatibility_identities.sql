-- Central compatibility identities and selector route links.
-- This migration is intentionally idempotent and does not promote complete system combinations.

alter table public.multi_split_indoor_sku_routes
  add column if not exists compatibility_group_id uuid references public.product_compatibility_groups(id);
alter table public.multi_split_outdoor_models
  add column if not exists compatibility_group_id uuid references public.product_compatibility_groups(id);
alter table public.multi_split_indoor_outdoor_compatibility
  add column if not exists indoor_compatibility_group_id uuid references public.product_compatibility_groups(id);

insert into public.product_compatibility_evidence
  (source_type, source_title, source_reference, source_location, confirmation_notes, verification_status)
select 'workbook', 'Daikin Multi-Split Selector reconciliation workbook',
  'Daikin_Multi_Split_Selector_Comparison_v2.xlsx; Multi-Split Back Door and FTXF candidate rows',
  'FTXF model and MXF route reconciliation',
  'Workbook records FTXF20F/25F/35F/42F candidate compatibility with MXF B-generation outdoor models. Connectability evidence only; not complete system approval.',
  'verified'
where not exists (
  select 1 from public.product_compatibility_evidence
  where source_title = 'Daikin Multi-Split Selector reconciliation workbook'
);

insert into public.product_compatibility_evidence
  (source_type, source_title, source_reference, source_location, confirmation_notes, verification_status)
select 'user_confirmation', 'User confirmation: FTXF indoor generation compatibility',
  'Conversation confirmation dated 21 December 2026',
  'FTXF20F / FTXF20J and corresponding 2.0–4.2 kW FTXF range',
  'User confirms FTXF 2.0–4.2 kW indoor models work with MXF and that FTXF20J shares the 2.0 kW compatibility identity with FTXF20F. Not complete combination approval.',
  'verified'
where not exists (
  select 1 from public.product_compatibility_evidence
  where source_title = 'User confirmation: FTXF indoor generation compatibility'
);

insert into public.product_compatibility_evidence
  (source_type, source_title, source_url, source_reference, source_location, confirmation_notes, verification_status)
select 'manufacturer_document', 'Daikin UK April 2026 Price Book',
  'https://www.daikin.co.uk/content/dam/Affiliates/DAUK/dauk/document-library/catalogues/split---sky-air/Daikin-UK-Price-Book-April-2026.pdf',
  'Multi-Split section, printed pp.34–35',
  'Outdoor model table and individual indoor-unit connectability matrix',
  'MXM matrix dots confirm individual connectability only, not complete combination approval.',
  'verified'
where not exists (
  select 1 from public.product_compatibility_evidence
  where source_title = 'Daikin UK April 2026 Price Book'
    and source_reference = 'Multi-Split section, printed pp.34–35'
);

insert into public.product_compatibility_groups
  (manufacturer_id, group_code, group_name, equipment_role, platform_code, indoor_style,
   nominal_cooling_capacity_kw, identity_notes, source_status)
select '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid,
  'SENSIRA-FTXF-' || x.capacity_class::text,
  'Sensira FTXF indoor compatibility identity ' || to_char(x.capacity_class / 10.0, 'FM0.0') || ' kW',
  'indoor', 'MXF', 'Wall mount', x.capacity_class / 10.0,
  'FTXF model-code generations share this identity only where recorded evidence confirms equivalent compatibility. MXF connectability only; not complete system approval.',
  'verified'
from (values (20), (25), (35), (42)) as x(capacity_class)
where not exists (
  select 1 from public.product_compatibility_groups g
  where g.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
    and g.group_code = 'SENSIRA-FTXF-' || x.capacity_class::text
);

insert into public.product_compatibility_groups
  (manufacturer_id, group_code, group_name, equipment_role, platform_code, indoor_style,
   nominal_cooling_capacity_kw, identity_notes, source_status)
select distinct '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid,
  'MXM-' || regexp_replace(s.indoor_model_family, '[^A-Za-z0-9]+', '-', 'g') || '-' || s.indoor_capacity_class::text,
  'MXM ' || s.indoor_model_family || ' ' || to_char(s.nominal_cooling_capacity_kw, 'FM0.00') || ' kW indoor identity',
  'indoor', 'MXM', s.indoor_model_family, s.nominal_cooling_capacity_kw,
  'Identity derived from Daikin UK April 2026 individual connectability matrix; exact model code remains separately recorded.',
  'verified'
from public.multi_split_indoor_sku_routes s
where s.route_code = 'MXM' and s.source_status in ('verified', 'approved')
and not exists (
  select 1 from public.product_compatibility_groups g
  where g.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
    and g.group_code = 'MXM-' || regexp_replace(s.indoor_model_family, '[^A-Za-z0-9]+', '-', 'g') || '-' || s.indoor_capacity_class::text
);

insert into public.product_compatibility_groups
  (manufacturer_id, group_code, group_name, equipment_role, platform_code, identity_notes, source_status)
select pm.manufacturer_id,
  'OUTDOOR-' || o.route_code || '-' || regexp_replace(pm.model_code, '[^A-Za-z0-9]+', '-', 'g'),
  o.route_code || ' outdoor model ' || pm.model_code, 'outdoor', o.route_code,
  'Exact outdoor product model identity; port count and indoor limits remain in outdoor model record.',
  o.source_status
from public.multi_split_outdoor_models o
join public.product_models pm on pm.id = o.product_model_id
where o.route_code in ('MXF', 'MXM')
and not exists (
  select 1 from public.product_compatibility_groups g
  where g.manufacturer_id = pm.manufacturer_id
    and g.group_code = 'OUTDOOR-' || o.route_code || '-' || regexp_replace(pm.model_code, '[^A-Za-z0-9]+', '-', 'g')
);

insert into public.product_models
  (manufacturer_id, model_code, model_name, product_type, lifecycle_status, source_status)
select '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid,
  'FTXF20J', 'Sensira 2.0 kW indoor unit', 'indoor_unit', 'unknown', 'under_review'
where not exists (
  select 1 from public.product_models
  where manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
    and upper(model_code) = 'FTXF20J'
);

insert into public.product_model_compatibility_members
  (product_model_id, compatibility_group_id, relationship_type, evidence_id, source_status, notes)
select pm.id, g.id, 'same_compatibility_identity',
  (select id from public.product_compatibility_evidence
   where source_title = 'Daikin Multi-Split Selector reconciliation workbook'
   order by created_at desc limit 1),
  'verified', 'Workbook-reconciled FTXF indoor size identity; individual MXF connectability only.'
from public.product_models pm
join lateral (
  select (regexp_match(upper(pm.model_code), 'FTXF(20|25|35|42)'))[1] as capacity_class
) parsed on parsed.capacity_class is not null
join public.product_compatibility_groups g
  on g.manufacturer_id = pm.manufacturer_id
 and g.group_code = 'SENSIRA-FTXF-' || parsed.capacity_class
where pm.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
  and pm.product_type = 'indoor_unit'
  and upper(pm.model_code) ~ '^FTXF(20|25|35|42)'
  and not exists (
    select 1 from public.product_model_compatibility_members m
    where m.product_model_id = pm.id and m.compatibility_group_id = g.id
  );

insert into public.product_model_compatibility_members
  (product_model_id, compatibility_group_id, relationship_type, evidence_id, source_status, notes)
select pm.id, g.id, 'same_compatibility_identity',
  (select id from public.product_compatibility_evidence
   where source_title = 'User confirmation: FTXF indoor generation compatibility'
   order by created_at desc limit 1),
  'verified', 'User-confirmed FTXF20J compatibility identity with FTXF20F. Not complete combination approval.'
from public.product_models pm
join public.product_compatibility_groups g
  on g.manufacturer_id = pm.manufacturer_id and g.group_code = 'SENSIRA-FTXF-20'
where pm.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
  and upper(pm.model_code) = 'FTXF20J'
  and not exists (
    select 1 from public.product_model_compatibility_members m
    where m.product_model_id = pm.id and m.compatibility_group_id = g.id
  );

insert into public.multi_split_indoor_sku_routes
  (route_code, model_code, indoor_model_family, indoor_capacity_class, nominal_cooling_capacity_kw,
   source_status, source_reference, compatibility_group_id, conditions)
select 'MXF', 'FTXF20J', 'FTXF-J', 20, 2.00, 'verified',
  'User confirmation: FTXF20J shares FTXF20F 2.0 kW compatibility identity; workbook MXF route evidence for FTXF 2.0–4.2 kW. Complete combination approval remains separate.',
  g.id,
  '{"identity_group":"SENSIRA-FTXF-20","connectability_only":true,"complete_system_approval":false}'::jsonb
from public.product_compatibility_groups g
where g.group_code = 'SENSIRA-FTXF-20'
and not exists (
  select 1 from public.multi_split_indoor_sku_routes s
  where s.route_code = 'MXF' and s.model_code = 'FTXF20J'
);

insert into public.multi_split_indoor_sku_routes
  (route_code, model_code, indoor_model_family, indoor_capacity_class, nominal_cooling_capacity_kw,
   source_status, source_reference, compatibility_group_id, conditions)
select 'MXF', pm.model_code, 'FTXF-F', x.capacity_class, x.capacity_kw, 'verified',
  'Daikin Multi-Split Selector reconciliation workbook and user-confirmed FTXF 2.0–4.2 kW MXF connectability; complete combination approval remains separate.',
  g.id,
  jsonb_build_object('identity_group', g.group_code, 'connectability_only', true, 'complete_system_approval', false)
from (values ('FTXF20F',20,2.00),('FTXF25F',25,2.50),('FTXF35F',35,3.50),('FTXF42F',42,4.20)) as x(model_code,capacity_class,capacity_kw)
join public.product_models pm on upper(pm.model_code) = x.model_code
join public.product_compatibility_groups g on g.group_code = 'SENSIRA-FTXF-' || x.capacity_class::text
where not exists (
  select 1 from public.multi_split_indoor_sku_routes s
  where s.route_code = 'MXF' and s.model_code = x.model_code
);

update public.multi_split_indoor_sku_routes s
set compatibility_group_id = g.id,
    source_status = case when s.route_code = 'MXF' and s.indoor_capacity_class in (20,25,35,42) then 'verified' else s.source_status end,
    source_reference = case when s.route_code = 'MXF' and s.indoor_capacity_class in (20,25,35,42)
      then 'Daikin Multi-Split Selector reconciliation workbook; user-confirmed FTXF indoor connectability; full combination approval remains separate.'
      else s.source_reference end,
    updated_at = now()
from public.product_compatibility_groups g
where g.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
and (
  (s.route_code = 'MXF' and g.group_code = 'SENSIRA-FTXF-' || s.indoor_capacity_class::text and s.indoor_model_family in ('FTXF-F','FTXF-J'))
  or
  (s.route_code = 'MXM' and g.group_code = 'MXM-' || regexp_replace(s.indoor_model_family, '[^A-Za-z0-9]+', '-', 'g') || '-' || s.indoor_capacity_class::text)
);

update public.multi_split_outdoor_models o
set compatibility_group_id = g.id, updated_at = now()
from public.product_models pm, public.product_compatibility_groups g
where pm.id = o.product_model_id
  and g.manufacturer_id = pm.manufacturer_id
  and g.group_code = 'OUTDOOR-' || o.route_code || '-' || regexp_replace(pm.model_code, '[^A-Za-z0-9]+', '-', 'g')
  and o.route_code in ('MXF','MXM');

update public.multi_split_indoor_outdoor_compatibility c
set indoor_compatibility_group_id = g.id, updated_at = now()
from public.product_compatibility_groups g
where g.manufacturer_id = '1861a667-f8f1-453e-a07f-ab8fdc5a7951'::uuid
  and g.platform_code = c.route_code
  and g.indoor_style = c.indoor_model_family
  and round(g.nominal_cooling_capacity_kw * 10)::integer = c.indoor_capacity_class;

-- Sales users may read only verified selector SKU rows; maintenance remains administrator-only.
drop policy if exists "Authenticated users can read multi split indoor SKU routes" on public.multi_split_indoor_sku_routes;
drop policy if exists "Product admins manage multi split indoor SKU routes" on public.multi_split_indoor_sku_routes;
create policy "Public can read verified multi split indoor SKU routes"
  on public.multi_split_indoor_sku_routes for select to anon, authenticated
  using (source_status in ('verified','approved'));
create policy "Product admins manage multi split indoor SKU routes"
  on public.multi_split_indoor_sku_routes for all to authenticated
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
