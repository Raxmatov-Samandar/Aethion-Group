-- Orders (Buyurtmalar): requests sent from the landing page
--
-- Rows are only ever created by the submit-order Edge Function through
-- submit_order(). Owner and admins read and handle them; employees and
-- signed-out visitors see nothing, since a row holds a client's contact.

-- Declared in the order the panel lists them.
create type order_status as enum ('new', 'contacted', 'agreed', 'rejected');

create table orders (
  id uuid primary key default gen_random_uuid(),
  -- Shown to the client after sending, e.g. AG-1A2B3C4D.
  reference text not null unique default 'AG-' || upper(left(gen_random_uuid()::text, 8)),
  name text not null check (char_length(name) between 1 and 100),
  contact text not null check (char_length(contact) between 1 and 160),  -- email or phone
  service text not null check (char_length(service) between 1 and 60),
  budget text check (char_length(budget) <= 50),
  deadline text check (char_length(deadline) <= 100),  -- free text: "3 oy"
  brief text not null check (char_length(brief) between 1 and 3000),
  status order_status not null default 'new',
  assignee_id uuid references profiles(id) on delete set null,
  note text check (char_length(note) <= 2000),
  request_id uuid not null unique,  -- one per filled-in form, see submit_order()
  sender_hash text not null,        -- keyed hash of the IP, for the rate limit
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_created_idx on orders (created_at desc);
create index orders_sender_idx on orders (sender_hash, created_at);

create trigger orders_set_updated_at
before update on orders
for each row execute function set_updated_at();

-- ---------- RLS: owner/admin only ----------

alter table orders enable row level security;

create policy orders_select on orders
  for select using (is_admin());

create policy orders_update on orders
  for update using (is_admin()) with check (is_admin());

create policy orders_delete on orders
  for delete using (is_admin());

-- Column grants, not just RLS: what the client wrote can't be edited.
revoke all on orders from anon, authenticated;
grant select, delete on orders to authenticated;
grant update (status, assignee_id, note) on orders to authenticated;
grant select, insert on orders to service_role;

-- ---------- Accept an order ----------
-- Returns the reference, or null when this sender has sent too many. Sending
-- the same form again (the landing retries after a timeout) returns the
-- reference of the first one instead of creating a second order.
--
-- The limit is generous because mobile operators put many people on one IP.

create or replace function submit_order(
  p_request_id uuid,
  p_sender_hash text,
  p_name text,
  p_contact text,
  p_service text,
  p_budget text,
  p_deadline text,
  p_brief text
)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  ref text;
begin
  -- One at a time per sender, so parallel requests can't slip past the checks.
  perform pg_advisory_xact_lock(hashtext(p_sender_hash));

  select reference into ref from orders where request_id = p_request_id;
  if found then
    return ref;
  end if;

  if (select count(*) from orders
      where sender_hash = p_sender_hash and created_at > now() - interval '1 hour') >= 20 then
    return null;
  end if;

  insert into orders (request_id, sender_hash, name, contact, service, budget, deadline, brief)
  values (p_request_id, p_sender_hash, p_name, p_contact, p_service, nullif(p_budget, ''), nullif(p_deadline, ''), p_brief)
  returning reference into ref;

  return ref;
end;
$$;

revoke all on function submit_order(uuid, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function submit_order(uuid, text, text, text, text, text, text, text) to service_role;

-- ---------- Live arrival ----------
-- Realtime checks orders_select for every subscriber before sending a row.

alter publication supabase_realtime add table orders;
