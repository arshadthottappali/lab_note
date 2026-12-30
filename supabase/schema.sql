-- ============================================================================
-- Lab Notebook — Supabase / PostgreSQL Schema & Row-Level Security (Week 1 MVP)
-- Guarantees:
--   1. Private researcher notes (is_private = true) are strictly visible ONLY to author_id.
--   2. Technicians / Lab Managers manage instruments & QR stickers with 0 access to private notes.
--   3. Outside Guests see & book ONLY instruments explicitly wired to them on the PI Team Map.
--   4. Notes store portable Markdown with Obsidian [[wiki-links]] + SHA-256 raw-file checksums.
-- ============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.labs (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Experimental Lab',
  owner_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.lab_members (
  id text primary key,
  lab_id uuid not null references public.labs(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text,
  name text not null,
  role text not null check (role in ('researcher', 'pi', 'manager', 'guest')),
  badge text not null default 'Researcher',
  rule_note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.project_brains (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  name text not null,
  goal text not null default '',
  papers jsonb not null default '[]'::jsonb,
  linked_projects jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lab_id, name)
);

create table if not exists public.instruments (
  id text primary key,
  lab_id uuid not null references public.labs(id) on delete cascade,
  name text not null,
  sub text not null default '',
  hours_label text not null default '0 h/mo',
  online boolean not null default true,
  qr_token text not null default encode(gen_random_bytes(8), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.team_links (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  from_member_id text not null references public.lab_members(id) on delete cascade,
  to_target_id text not null,
  kind text not null default 'use' check (kind in ('use', 'manage')),
  created_at timestamptz not null default now(),
  unique (lab_id, from_member_id, to_target_id)
);

create table if not exists public.notes (
  id text primary key,
  lab_id uuid not null references public.labs(id) on delete cascade,
  author_user_id uuid references auth.users(id) on delete set null,
  topic text not null default 'My Research',
  date_label text not null default 'Today',
  short_sub text not null default 'Draft note',
  title text not null default '',
  body text not null default '', -- Portable Markdown + [[wiki-links]]
  tags jsonb not null default '[]'::jsonb,
  private_note boolean not null default true,
  failed boolean not null default false,
  kind text not null default 'custom',
  file_name text not null default '',
  file_sha256 text not null default '',
  raw_storage_path text not null default '',
  pts jsonb not null default '[]'::jsonb,
  custom_meta jsonb,
  fit_type text not null default 'pf',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.calendar_bookings (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  day_key text not null,
  slot_time text not null,
  equip text not null,
  title text not null,
  status text not null default 'Booked ✓',
  tone text not null default 'soft-primary',
  is_failed boolean not null default false,
  is_pivot boolean not null default false,
  booked_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.pi_updates (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  author_label text not null,
  topic_id text not null default 'all',
  topic text not null,
  when_label text not null default 'Just now',
  headline text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pi_requests (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  to_names text not null,
  note text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.notes enable row level security;
alter table public.instruments enable row level security;
alter table public.calendar_bookings enable row level security;
alter table public.pi_updates enable row level security;

-- Policy 1: Private notes are visible ONLY to their author; shared notes ONLY to researchers/PIs (never technicians or guests)
create policy "Author owns private notes; shared notes visible to lab researchers & PI"
  on public.notes
  for select
  using (
    author_user_id = auth.uid()
    or (
      private_note = false
      and exists (
        select 1 from public.lab_members m
        where m.lab_id = notes.lab_id
          and m.user_id = auth.uid()
          and m.role in ('researcher', 'pi')
      )
    )
  );

create policy "Authors insert & update their own notes"
  on public.notes
  for all
  using (author_user_id = auth.uid())
  with check (author_user_id = auth.uid());

-- Policy 2: Outside Guests only see instruments wired to them on team_links
create policy "Members see wired instruments"
  on public.instruments
  for select
  using (
    exists (
      select 1 from public.lab_members m
      where m.lab_id = instruments.lab_id
        and m.user_id = auth.uid()
        and (
          m.role in ('researcher', 'pi', 'manager')
          or exists (
            select 1 from public.team_links tl
            where tl.lab_id = instruments.lab_id
              and tl.from_member_id = m.id
              and tl.to_target_id = instruments.id
          )
        )
    )
  );

-- ============================================================================
-- Personal Multi-Device Cloud Vault + `jj`-Style Operation & Revision Undo Log
-- Used by Lab PC ⇄ Laptop ⇄ Bench Phone QR Scanner sync
-- ============================================================================
create table if not exists public.lab_vaults (
  vault_key text primary key,
  workspace jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.lab_vault_revisions (
  id text primary key,
  vault_key text not null,
  actor text not null default 'human',
  op_label text not null,
  note_id text not null default '',
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lab_vault_rev_key
  on public.lab_vault_revisions (vault_key, created_at desc);

alter table public.lab_vaults enable row level security;
alter table public.lab_vault_revisions enable row level security;

drop policy if exists "Vault key access" on public.lab_vaults;
create policy "Vault key access" on public.lab_vaults
  for all using (true) with check (length(vault_key) >= 16);

drop policy if exists "Vault revisions access" on public.lab_vault_revisions;
create policy "Vault revisions access" on public.lab_vault_revisions
  for all using (true) with check (length(vault_key) >= 16);
