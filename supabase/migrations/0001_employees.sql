-- Aethion Group — employees (Jamoa) schema
-- Extensible baseline: projects/tasks/finance/messages get their own
-- migrations later, following the same id/created_at/updated_at + RLS pattern.

create extension if not exists "pgcrypto";

-- ---------- Enums ----------

create type app_role as enum ('owner', 'admin', 'employee');
create type employee_status as enum ('invited', 'active', 'suspended');

-- ---------- Tables ----------

create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- 1:1 with auth.users. Row is created automatically by the trigger below
-- when a new auth user is created (see handle_new_user).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role app_role not null default 'employee',
  department_id uuid references departments(id) on delete set null,
  position text,
  phone text,
  workload_percent smallint not null default 0 check (workload_percent between 0 and 100),
  status employee_status not null default 'invited',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_department_idx on profiles(department_id);
create index profiles_role_idx on profiles(role);
create index profiles_status_idx on profiles(status);

-- ---------- updated_at maintenance ----------

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on profiles
for each row execute function set_updated_at();

-- ---------- Role helper (SECURITY DEFINER to avoid RLS self-recursion) ----------
-- Policies on `profiles` must not query `profiles` directly through a normal
-- subquery — that re-triggers the same RLS policies per row. A SECURITY
-- DEFINER function runs as its owner (bypassing RLS on this one lookup),
-- which is the standard, safe way to do a role check inside a policy.

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('owner', 'admin')
  );
$$;

-- ---------- Auto-provision profile on signup / invite accept ----------

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::app_role, 'employee'),
    case when new.email_confirmed_at is not null then 'active' else 'invited' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- Flip invited -> active once the employee actually confirms (accepts the
-- invite email and sets a password). Without this, a freshly invited
-- employee would show as "active" before they've ever logged in, or stay
-- "invited" forever depending on how inviteUserByEmail timestamps things.
create or replace function handle_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles set status = 'active' where id = new.id and status = 'invited';
  end if;
  return new;
end;
$$;

create trigger on_auth_user_confirmed
after update on auth.users
for each row execute function handle_user_confirmed();

-- ---------- Prevent privilege escalation ----------
-- RLS's WITH CHECK controls *whether* a row can be written, not *which
-- columns* changed. A non-admin updating their own row (allowed, for phone/
-- position) could otherwise also smuggle in role='owner' in the same
-- UPDATE. Enforce column-level restriction with a trigger as a second,
-- independent layer — don't rely on RLS alone for this.

create or replace function prevent_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.department_id is distinct from old.department_id
       or new.workload_percent is distinct from old.workload_percent then
      raise exception 'Faqat admin xodim rolini, holatini, bo''limini yoki ish yukini o''zgartira oladi';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_privilege_escalation
before update on profiles
for each row execute function prevent_privilege_escalation();

-- ---------- RLS ----------

alter table departments enable row level security;
alter table profiles enable row level security;

-- Departments: readable by any signed-in employee, writable only by admins.
create policy departments_select on departments
  for select using (auth.uid() is not null);

create policy departments_write on departments
  for all using (is_admin()) with check (is_admin());

-- Profiles: readable by any signed-in employee (org directory — needed for
-- the Jamoa page, task assignees, project members, etc. later).
create policy profiles_select on profiles
  for select using (auth.uid() is not null);

-- Update: an employee may update their own row (trigger above still blocks
-- role/status/department/workload changes); admins may update any row.
create policy profiles_update on profiles
  for update using (auth.uid() = id or is_admin())
  with check (auth.uid() = id or is_admin());

-- Insert: normal path is the on_auth_user_created trigger (SECURITY
-- DEFINER, bypasses RLS). This policy only covers direct inserts from an
-- admin session (e.g. backfilling a row), not the client-side invite flow.
create policy profiles_insert on profiles
  for insert with check (is_admin());

-- No delete policy on purpose: off-boarding is a soft delete
-- (status = 'suspended'), not a hard DELETE — tasks/projects/transactions
-- that reference this employee later must not lose their history.

-- ---------- Seed departments matching the existing product lines ----------

insert into departments (name) values
  ('LingRow'), ('AliCargo'), ('AliBrand'), ('ZoomSelling')
on conflict (name) do nothing;
