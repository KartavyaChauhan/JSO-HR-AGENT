create table if not exists public.consultation_analyses (
  id uuid primary key default gen_random_uuid(),
  tone text not null default 'neutral',
  professionalism_score smallint not null default 0 check (professionalism_score >= 0 and professionalism_score <= 10),
  engagement_score smallint not null default 0 check (engagement_score >= 0 and engagement_score <= 10),
  summary text,
  suggestions text[],
  red_flags text[],
  created_at timestamptz not null default now()
);

create index if not exists idx_consultation_analyses_created_at
  on public.consultation_analyses (created_at desc);

alter table public.consultation_analyses enable row level security;

create policy "Allow anon read"
  on public.consultation_analyses for select
  to anon
  using (true);

create policy "Allow anon insert"
  on public.consultation_analyses for insert
  to anon
  with check (true);
