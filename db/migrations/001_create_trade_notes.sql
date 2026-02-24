create extension if not exists pgcrypto;

create table if not exists public.trade_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  market_url text not null,
  market_title text null,
  platform text not null default 'polymarket',
  side text not null check (side in ('YES', 'NO')),
  position_usd numeric not null default 0,
  confidence int not null default 50,
  thesis text not null,
  invalidated_if text null,
  "references" jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}'::text[],
  status text not null default 'open',
  resolved_at timestamptz null,
  outcome text null,
  pnl_usd numeric null,
  after_notes text null,
  pre_trade_summary text null,
  ai_summary text null,
  ai_lessons jsonb null,
  constraint trade_notes_status_check check (status in ('open', 'closed', 'resolved')),
  constraint trade_notes_outcome_check check (outcome is null or outcome in ('win', 'loss', 'void')),
  constraint trade_notes_confidence_check check (confidence >= 0 and confidence <= 100)
);

alter table public.trade_notes enable row level security;

drop policy if exists "authenticated can read notes" on public.trade_notes;
create policy "authenticated can read notes"
on public.trade_notes
for select
to authenticated
using (true);

drop policy if exists "authenticated can insert notes" on public.trade_notes;
create policy "authenticated can insert notes"
on public.trade_notes
for insert
to authenticated
with check (true);

drop policy if exists "authenticated can update notes" on public.trade_notes;
create policy "authenticated can update notes"
on public.trade_notes
for update
to authenticated
using (true)
with check (true);
