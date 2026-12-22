-- Stage 2 security contract checks.
-- Run after migrations in a disposable Supabase/Postgres database.
-- These assertions check effective grants and policy structure; row-level role
-- behaviour still needs fixture-backed anon/sales/admin integration tests.

do $$
declare
  t text;
  expected_admin_write text[] := array[
    'product_attribute_evidence',
    'product_compatibility_evidence',
    'product_compatibility_groups',
    'product_model_compatibility_members',
    'product_model_replacements',
    'multi_split_approved_combinations'
  ];
  restricted_read text[] := array[
    'product_models',
    'product_relationships',
    'product_attribute_values',
    'product_identifiers',
    'product_media',
    'documents',
    'product_model_documents',
    'compatibility_rules',
    'data_sources',
    'document_versions',
    'evidence_records',
    'import_batches',
    'import_rows',
    'verification_records',
    'sbs_items'
  ];
  fn text;
  fn_def text;
begin
  foreach t in array expected_admin_write loop
    if not has_table_privilege('authenticated', format('public.%I',t), 'INSERT')
       or not has_table_privilege('authenticated', format('public.%I',t), 'UPDATE')
       or not has_table_privilege('authenticated', format('public.%I',t), 'DELETE') then
      raise exception 'Missing authenticated admin-panel DML grant on %', t;
    end if;
    if has_table_privilege('anon', format('public.%I',t), 'INSERT')
       or has_table_privilege('anon', format('public.%I',t), 'UPDATE')
       or has_table_privilege('anon', format('public.%I',t), 'DELETE') then
      raise exception 'Anonymous DML unexpectedly granted on %', t;
    end if;
  end loop;

  foreach t in array restricted_read loop
    if not exists (
      select 1 from pg_class c
      join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=t and c.relrowsecurity
    ) then
      raise exception 'RLS is not enabled on public.%', t;
    end if;
  end loop;

  if has_table_privilege('authenticated','public.product_models','INSERT')
     or has_table_privilege('authenticated','public.product_models','UPDATE')
     or has_table_privilege('authenticated','public.product_models','DELETE') then
    raise exception 'Authenticated browser role retains direct product-model DML';
  end if;

  select pg_get_functiondef(p.oid) into fn_def
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='get_release1_single_split_options';
  if fn_def is null
     or position('pav.source_status in' in lower(fn_def))=0
     or position('pi.source_status in' in lower(fn_def))=0 then
    raise exception 'Single-split SECURITY DEFINER RPC does not enforce published attribute and identifier evidence';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='product_models'
      and policyname='authenticated_read_product_models'
      and qual ilike '%source_status%'
  ) then
    raise exception 'Role-aware product model SELECT policy missing';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='multi_split_approved_combinations'
      and cmd='ALL' and qual ilike '%user_profiles%'
  ) then
    raise exception 'Admin-only multi-split combination policy missing';
  end if;
end
$$;
