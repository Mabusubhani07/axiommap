-- AxiomMap — Optional Supabase PostgreSQL Schema with Row-Level Security (RLS)
-- Apply this schema if migrating from the built-in local SQLite backend to Supabase.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  bio text default '',
  organization text default '',
  theme_preference text default 'obsidian',
  created_at timestamptz default now()
);

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('files', 'notes')),
  created_at timestamptz default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  topic text default 'General Research',
  is_bookmarked boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  url text not null,
  source text default 'Web',
  notes text default '',
  is_bookmarked boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  original_name text not null,
  storage_path text not null,
  mime_type text not null,
  extension text not null,
  size_bytes bigint not null,
  is_bookmarked boolean default false,
  created_at timestamptz default now(),
  last_opened_at timestamptz
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  content_html text default '',
  content_text text default '',
  is_bookmarked boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row-Level Security so users can ONLY access their own private data
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.projects enable row level security;
alter table public.project_links enable row level security;
alter table public.files enable row level security;
alter table public.notes enable row level security;

create policy "Users own profiles" on public.profiles for all using (auth.uid() = id);
create policy "Users own folders" on public.folders for all using (auth.uid() = user_id);
create policy "Users own projects" on public.projects for all using (auth.uid() = user_id);
create policy "Users own project_links" on public.project_links for all using (auth.uid() = user_id);
create policy "Users own files" on public.files for all using (auth.uid() = user_id);
create policy "Users own notes" on public.notes for all using (auth.uid() = user_id);
