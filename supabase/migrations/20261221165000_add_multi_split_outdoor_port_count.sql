alter table public.multi_split_outdoor_models
  add column if not exists port_count integer;

update public.multi_split_outdoor_models o
set port_count = substring(pm.model_code from '^([2-5])')::integer,
    updated_at = now()
from public.product_models pm
where pm.id = o.product_model_id
  and o.route_code in ('MXF','MXM')
  and o.port_count is null
  and pm.model_code ~ '^[2-5]';

alter table public.multi_split_outdoor_models
  add constraint multi_split_outdoor_models_port_count_check
  check (port_count is null or port_count between 2 and 5);

comment on column public.multi_split_outdoor_models.port_count is
  'Physical indoor connection port count for the outdoor unit. Kept separate from max_indoor_units; derived from the leading port digit in the exact outdoor model code and checked against manufacturer documentation. Daikin UK Commercial Price Book April 2026, printed pp.34 and 36.';
