-- Fix profile privileges
--
-- 1. handle_new_user() took the role from raw_user_meta_data. The client sets
--    that in auth.signUp(), so anyone with the public anon key could sign up
--    as owner/admin.
-- 2. prevent_privilege_escalation() only let is_admin() through. is_admin()
--    relies on auth.uid(), which is null for the service_role key, for
--    triggers on auth.users and for the SQL Editor, so it also blocked:
--      - invite-employee saving department/position
--      - handle_user_confirmed() flipping invited -> active
--      - appointing an owner by hand
-- 3. An admin could make themselves owner, and demote or suspend the owner.
-- 4. is_admin() ignored status, so a suspended admin kept every admin right
--    and could reactivate themselves.
--
-- (0003 is reserved for 0003_projects.sql; the two don't depend on each other.)

-- ---------- New profiles always start as employee ----------
-- An elevated role is only ever set afterwards, by an owner/admin or by a trusted server context:
-- the invite-employee function (service_role) or the SQL Editor (postgres).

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
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), new.email, 'Nomsiz foydalanuvchi'),
    coalesce(new.email, ''),
    'employee',
    case when new.email_confirmed_at is not null then 'active'::employee_status else 'invited'::employee_status end
  )
  on conflict (id) do nothing;

  return new;
exception when others then
  -- Profile provisioning must never be able to block auth user creation —
  -- log it instead of raising, so signup/invite always succeeds.
  raise warning 'handle_new_user failed for %: %', new.id, sqlerrm;
  return new;
end;
$$;

-- ---------- Role helpers: a suspended account has no elevated rights ----------
-- is_admin() is used by every admin-only policy, so this covers them all.

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('owner', 'admin') and status <> 'suspended'
  );
$$;

create or replace function is_owner()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'owner' and status <> 'suspended'
  );
$$;

-- ---------- Who may change role, status, department and workload ----------
-- Trusted server contexts: anything. Owner: anything. Admin: anything except
-- granting or removing ownership and changing an owner's status. Employee: none.
--
-- SECURITY INVOKER is essential here: under SECURITY DEFINER current_user is
-- always the function owner, so the check below would let everyone through.
-- As invoker it is the role actually running the UPDATE: 'authenticated' or
-- 'anon' for API requests, 'service_role' for the service key, 'postgres' for
-- the SQL Editor and for our SECURITY DEFINER functions.
-- It is an allowlist, so any role not named here is treated as untrusted.

create or replace function prevent_privilege_escalation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  -- Moving a profile to another auth user would hand over its role.
  if new.id is distinct from old.id then
    raise exception 'Profilni boshqa foydalanuvchiga o''tkazib bo''lmaydi';
  end if;

  if not is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.department_id is distinct from old.department_id
       or new.workload_percent is distinct from old.workload_percent then
      raise exception 'Faqat admin xodim rolini, holatini, bo''limini yoki ish yukini o''zgartira oladi';
    end if;
  elsif not is_owner() and 'owner' in (old.role, new.role) then
    if new.role is distinct from old.role
       or new.status is distinct from old.status then
      raise exception 'Asoschi rolini yoki holatini faqat asoschi o''zgartira oladi';
    end if;
  end if;

  return new;
end;
$$;

-- The trigger only covers updates; inserts need the same owner rule.
drop policy profiles_insert on profiles;
create policy profiles_insert on profiles
  for insert with check (is_owner() or (is_admin() and role <> 'owner'));

-- ---------- Repair employees stuck on "invited" ----------
-- They already confirmed their email, but the old trigger rejected the status
-- change. Suspended employees are left alone.

update profiles p
set status = 'active'
from auth.users u
where u.id = p.id
  and u.email_confirmed_at is not null
  and p.status = 'invited';
