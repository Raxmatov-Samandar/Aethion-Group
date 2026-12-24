-- Projects (Loyihalar)
--
-- Progress, deadline and team are entered in the panel. When `repo` is set,
-- the github-projects Edge Function adds the last push date and language.
--
-- Works both before and after 0004: it only relies on is_admin() and
-- set_updated_at() from 0001.

-- Declared in the order the panel lists them.
create type project_status as enum ('in_progress', 'review', 'planned', 'done');

create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 300),
  status project_status not null default 'planned',
  progress smallint check (progress between 0 and 100),  -- null = not entered yet
  deadline date,
  repo text check (repo ~ '^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$'),  -- GitHub "owner/name"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index projects_name_idx on projects (lower(btrim(name)));

create trigger projects_set_updated_at
before update on projects
for each row execute function set_updated_at();

create table project_members (
  project_id uuid not null references projects(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  primary key (project_id, profile_id)
);

create index project_members_profile_idx on project_members(profile_id);

-- ---------- RLS: staff read, owner/admin write ----------

-- SECURITY DEFINER for the same reason as is_admin() in 0001.
create or replace function is_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and status <> 'suspended'
  );
$$;

alter table projects enable row level security;
alter table project_members enable row level security;

create policy projects_select on projects
  for select using (is_staff());

create policy projects_write on projects
  for all using (is_admin()) with check (is_admin());

create policy project_members_select on project_members
  for select using (is_staff());

create policy project_members_write on project_members
  for all using (is_admin()) with check (is_admin());

revoke all on projects, project_members from anon;
grant select, insert, update, delete on projects, project_members to authenticated, service_role;

-- ---------- Save a project and its team in one transaction ----------
-- p_id null creates a project, otherwise updates it. SECURITY INVOKER, so the
-- policies above still apply; the is_admin() check only gives a clear message.

create or replace function save_project(
  p_id uuid,
  p_name text,
  p_description text,
  p_status project_status,
  p_progress smallint,
  p_deadline date,
  p_repo text,
  p_member_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  saved_id uuid;
begin
  if not is_admin() then
    raise exception 'Loyihani faqat admin o''zgartira oladi';
  end if;

  if p_id is null then
    insert into projects (name, description, status, progress, deadline, repo)
    values (btrim(p_name), nullif(btrim(p_description), ''), p_status, p_progress, p_deadline, nullif(btrim(p_repo), ''))
    returning id into saved_id;
  else
    update projects
    set name = btrim(p_name),
        description = nullif(btrim(p_description), ''),
        status = p_status,
        progress = p_progress,
        deadline = p_deadline,
        repo = nullif(btrim(p_repo), '')
    where id = p_id
    returning id into saved_id;

    if saved_id is null then
      raise exception 'Loyiha topilmadi, u o''chirilgan bo''lishi mumkin';
    end if;
  end if;

  delete from project_members
  where project_id = saved_id and profile_id <> all (coalesce(p_member_ids, '{}'));

  insert into project_members (project_id, profile_id)
  select saved_id, unnest(coalesce(p_member_ids, '{}'))
  on conflict do nothing;

  return saved_id;
end;
$$;

revoke all on function save_project(uuid, text, text, project_status, smallint, date, text, uuid[]) from public, anon;
grant execute on function save_project(uuid, text, text, project_status, smallint, date, text, uuid[]) to authenticated;
