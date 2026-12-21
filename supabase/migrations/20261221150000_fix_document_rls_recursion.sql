-- Break the circular anonymous-read RLS dependency between documents and product_model_documents.
-- The helper runs as its owner and checks the public product/document relationship without
-- recursively invoking the policies on the two tables.

create or replace function public.is_public_product_document(p_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.product_model_documents pmd
    join public.product_models pm on pm.id = pmd.product_model_id
    where pmd.document_id = p_document_id
      and pm.source_status in ('verified', 'approved')
  );
$$;

revoke all on function public.is_public_product_document(uuid) from public;
grant execute on function public.is_public_product_document(uuid) to anon, authenticated;

drop policy if exists anon_read_current_documents on public.documents;
create policy anon_read_current_documents
on public.documents
for select
to anon
using (
  document_status = 'current'
  and source_url is not null
  and public.is_public_product_document(id)
);
