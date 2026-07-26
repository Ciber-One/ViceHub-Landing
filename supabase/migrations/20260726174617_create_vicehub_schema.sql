create extension if not exists pgcrypto;

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now(),
  status text not null default 'subscribed',
  confirmation_sent boolean not null default false,
  source text default 'landing',
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_path text,
  tags text[] not null default '{}',
  meta_title text,
  meta_description text,
  author text not null default 'ViceHub Team',
  category text not null default 'News',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_published_created_at_idx
  on public.blog_posts (published, created_at desc);

create index if not exists blog_posts_updated_at_idx
  on public.blog_posts (updated_at desc);

alter table public.waitlist enable row level security;
alter table public.admin_users enable row level security;
alter table public.blog_posts enable row level security;

revoke all on table public.waitlist from anon, authenticated;
revoke all on table public.admin_users from anon, authenticated;
revoke all on table public.blog_posts from anon, authenticated;

grant all on table public.waitlist to service_role;
grant all on table public.admin_users to service_role;
grant all on table public.blog_posts to service_role;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'blog-images',
  'blog-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
