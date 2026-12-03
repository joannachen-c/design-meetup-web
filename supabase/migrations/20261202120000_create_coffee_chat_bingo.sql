-- Coffee Chat Bingo (portal Bingo tab). Square ids and season config live in
-- src/lib/bingo.ts. Every table has RLS on with no policies, so only the app's
-- service role reads or writes them; the API routes check who is asking.

create extension if not exists "pgcrypto";

-- One row per square someone logs. "Add them to my card too" creates a second,
-- already-approved row on the approver's card that points back at the first.
create table if not exists public.coffee_chat_logs (
  id uuid primary key default gen_random_uuid(),
  season text not null,
  square_id text not null,
  logger_id uuid not null references public.profiles (id) on delete cascade,
  partner_id uuid not null references public.profiles (id) on delete cascade,
  chatted_on date not null,
  photo_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  decline_reason text,
  source_log_id uuid references public.coffee_chat_logs (id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (logger_id <> partner_id)
);

-- One live entry per square, and per person, on each card. Declined rows don't
-- count, so the square (or person) can be logged again.
create unique index if not exists coffee_chat_logs_square_live_idx
  on public.coffee_chat_logs (season, logger_id, square_id)
  where status <> 'declined';
create unique index if not exists coffee_chat_logs_partner_live_idx
  on public.coffee_chat_logs (season, logger_id, partner_id)
  where status <> 'declined';
create index if not exists coffee_chat_logs_partner_status_idx
  on public.coffee_chat_logs (partner_id, status);

alter table public.coffee_chat_logs enable row level security;

-- First bingo and full card per member per season. The primary key makes the
-- Slack announcement fire once even if two approvals land at the same time.
create table if not exists public.coffee_chat_bingo_wins (
  season text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('bingo', 'full_card')),
  achieved_at timestamptz not null default now(),
  celebrated_at timestamptz,
  slack_posted_at timestamptz,
  primary key (season, user_id, kind)
);

alter table public.coffee_chat_bingo_wins enable row level security;

-- The portal's notification bell.
create table if not exists public.portal_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('bingo_request', 'bingo_approved', 'bingo_declined')),
  actor_id uuid references public.profiles (id) on delete set null,
  log_id uuid references public.coffee_chat_logs (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists portal_notifications_user_idx
  on public.portal_notifications (user_id, created_at desc);

alter table public.portal_notifications enable row level security;

-- Bot posts that must go out once (season reminders), keyed like
-- "2027-winter:midseason".
create table if not exists public.slack_posts (
  key text primary key,
  posted_at timestamptz not null default now()
);

alter table public.slack_posts enable row level security;

-- Chat photos. Private: served through /api/portal/bingo/photos/[logId] to the
-- two people on the chat and organizers.
insert into storage.buckets (id, name, public)
values ('coffee-chat-photos', 'coffee-chat-photos', false)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Service role manage coffee chat photos" on storage.objects;
create policy "Service role manage coffee chat photos"
  on storage.objects
  for all
  to service_role
  using (bucket_id = 'coffee-chat-photos')
  with check (bucket_id = 'coffee-chat-photos');
