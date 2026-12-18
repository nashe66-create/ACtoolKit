create table if not exists public.candidate_review_evidence (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.product_model_candidates(id) on delete cascade,
  evidence_type text not null default 'manufacturer_document',
  title text not null,
  source_url text,
  document_reference text,
  excerpt text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint candidate_review_evidence_type_check check (evidence_type in ('manufacturer_document','manufacturer_webpage','internal_workbook','technical_bulletin','other'))
);

create table if not exists public.candidate_review_events (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.product_model_candidates(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  decision text not null,
  previous_status text not null,
  new_status text not null,
  decision_notes text,
  evidence_id uuid references public.candidate_review_evidence(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint candidate_review_events_decision_check check (decision in ('verified','rejected','needs_mapping','conflict'))
);

create index if not exists candidate_review_evidence_candidate_idx on public.candidate_review_evidence(candidate_id, created_at desc);
create index if not exists candidate_review_events_candidate_idx on public.candidate_review_events(candidate_id, created_at desc);

alter table public.candidate_review_evidence enable row level security;
alter table public.candidate_review_events enable row level security;

drop policy if exists candidate_review_evidence_admin_read on public.candidate_review_evidence;
create policy candidate_review_evidence_admin_read on public.candidate_review_evidence
for select to authenticated using (
  exists (select 1 from public.user_profiles up where up.user_id = (select auth.uid()) and up.active = true and up.role in ('product_admin','system_admin'))
);

drop policy if exists candidate_review_events_admin_read on public.candidate_review_events;
create policy candidate_review_events_admin_read on public.candidate_review_events
for select to authenticated using (
  exists (select 1 from public.user_profiles up where up.user_id = (select auth.uid()) and up.active = true and up.role in ('product_admin','system_admin'))
);

revoke all on public.candidate_review_evidence from anon, authenticated;
revoke all on public.candidate_review_events from anon, authenticated;
grant select on public.candidate_review_evidence to authenticated;
grant select on public.candidate_review_events to authenticated;
