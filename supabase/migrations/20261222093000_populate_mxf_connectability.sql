-- Populate MXF individual connectability from the reconciled workbook candidate rows.
-- This does not assert that any complete multi-indoor combination is manufacturer-approved.
insert into public.multi_split_indoor_outdoor_compatibility
(route_code,outdoor_model_id,indoor_model_family,indoor_capacity_class,compatibility_status,source_status,source_region,evidence_url,evidence_title,source_reference,conditions,indoor_compatibility_group_id)
select 'MXF',o.id,'FTXF-F',x.capacity_class,'connectable','verified','United Kingdom',
'https://www.daikin.co.uk/en_gb/products/product.table.html/FTXF-F---2MXF-B.html',
'Daikin FTXF / MXF range and reconciled Multi-Split workbook',
'Daikin_Multi_Split_Selector_Comparison_v2.xlsx; FTXF candidate combination rows',
jsonb_build_object('connectability_only',true,'complete_system_approval',false,'note','Individual FTXF-to-MXF outdoor connectability evidenced by candidate configurations; complete combination approval and capacity ratio remain separate checks.'),
g.id
from (values
 ('2MXF40B2V1B',25),('2MXF40B2V1B',35),
 ('2MXF50B2V1B',25),('2MXF50B2V1B',35),
 ('3MXF52B2V1B',20),('3MXF52B2V1B',25),('3MXF52B2V1B',35),('3MXF52B2V1B',42),
 ('3MXF68B2V1B',20),('3MXF68B2V1B',25),('3MXF68B2V1B',35),('3MXF68B2V1B',42)
) as x(outdoor_code,capacity_class)
join public.product_models opm on upper(opm.model_code)=x.outdoor_code
join public.multi_split_outdoor_models o on o.product_model_id=opm.id and o.route_code='MXF'
join public.product_compatibility_groups g on g.manufacturer_id=opm.manufacturer_id and g.group_code='SENSIRA-FTXF-'||x.capacity_class::text
where not exists (
 select 1 from public.multi_split_indoor_outdoor_compatibility c
 where c.route_code='MXF' and c.outdoor_model_id=o.id and c.indoor_model_family='FTXF-F' and c.indoor_capacity_class=x.capacity_class
);

-- Add full catalogue model codes to the selector route; short family aliases remain for traceability.
insert into public.multi_split_indoor_sku_routes
(route_code,model_code,indoor_model_family,indoor_capacity_class,nominal_cooling_capacity_kw,source_status,source_reference,compatibility_group_id,conditions)
select 'MXF',pm.model_code,'FTXF-F',x.capacity_class,x.capacity_kw,'verified',
'Daikin reconciled FTXF/MXF workbook and user-confirmed 2.0–4.2 kW MXF connectability; full combination approval remains separate.',
g.id,jsonb_build_object('identity_group',g.group_code,'connectability_only',true,'complete_system_approval',false)
from (values ('FTXF20F5V1B',20,2.00),('FTXF25F5V1B',25,2.50),('FTXF35F5V1B',35,3.50),('FTXF42F5V1B',42,4.20)) x(model_code,capacity_class,capacity_kw)
join public.product_models pm on upper(pm.model_code)=x.model_code
join public.product_compatibility_groups g on g.group_code='SENSIRA-FTXF-'||x.capacity_class::text
where not exists(select 1 from public.multi_split_indoor_sku_routes s where s.route_code='MXF' and upper(s.model_code)=x.model_code);

update public.product_models set source_status='verified'
where upper(model_code)='FTXF20J' and product_type='indoor_unit'
and source_status in ('under_review','unverified');

update public.multi_split_indoor_sku_routes
set source_status='verified',updated_at=now()
where route_code='MXF' and upper(model_code)='FTXF20J';

update public.multi_split_indoor_outdoor_compatibility c
set indoor_compatibility_group_id=g.id,updated_at=now()
from public.product_compatibility_groups g
where c.route_code='MXF' and c.indoor_model_family='FTXF-F'
and g.group_code='SENSIRA-FTXF-'||c.indoor_capacity_class::text;

