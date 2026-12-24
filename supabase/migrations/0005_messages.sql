-- Messages (Xabarlar): one-to-one chat between staff
--
-- Only the two people in a conversation can read it. That includes admins and
-- the owner: no policy here looks at the role. Needs is_staff() from 0003.

create table messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  recipient_id uuid not null references profiles(id) on delete cascade,
  body text not null check (body ~ '\S' and char_length(body) <= 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);

create index messages_sent_idx on messages (sender_id, recipient_id, created_at desc);
create index messages_received_idx on messages (recipient_id, sender_id, created_at desc);

alter table messages enable row level security;

create policy messages_select on messages
  for select using (is_staff() and auth.uid() in (sender_id, recipient_id));

create policy messages_insert on messages
  for insert with check (
    is_staff() and sender_id = auth.uid()
    and exists (select 1 from profiles p where p.id = recipient_id and p.status <> 'suspended')
  );

-- Column grants, not just RLS: a client can set only these three columns, so it
-- can't forge the sender, the time or the read mark. Messages can't be edited
-- or deleted. `id` is allowed so the panel can recognise its own message when
-- it comes back over Realtime.
revoke all on messages from anon, authenticated;
grant select on messages to authenticated;
grant insert (id, recipient_id, body) on messages to authenticated;

-- ---------- Conversation list ----------
-- SECURITY INVOKER: messages_select limits it to the caller's own messages.

create or replace function list_conversations()
returns table (peer_id uuid, last_body text, last_at timestamptz, last_from_me boolean, unread integer)
language sql
security invoker
set search_path = public
stable
as $$
  with mine as (
    select m.*, case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end as peer
    from messages m
    where auth.uid() in (m.sender_id, m.recipient_id)
  )
  select distinct on (peer)
    peer, body, created_at, sender_id = auth.uid(),
    (count(*) filter (where recipient_id = auth.uid() and read_at is null) over (partition by peer))::integer
  from mine
  order by peer, created_at desc, id desc;
$$;

-- ---------- Read marks ----------
-- SECURITY DEFINER because clients have no update right on messages at all. It
-- only ever touches messages sent to the caller.

create or replace function mark_messages_read(p_from uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update messages
  set read_at = now()
  where recipient_id = auth.uid() and sender_id = p_from and read_at is null and is_staff();
$$;

revoke all on function list_conversations() from public, anon;
revoke all on function mark_messages_read(uuid) from public, anon;
grant execute on function list_conversations() to authenticated;
grant execute on function mark_messages_read(uuid) to authenticated;

-- ---------- Live delivery ----------
-- Realtime checks messages_select for every subscriber before sending a row.

alter publication supabase_realtime add table messages;
