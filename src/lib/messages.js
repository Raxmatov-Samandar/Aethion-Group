import { supabase } from "./supabaseClient";

export const THREAD_PAGE = 50;

// One row per person: { peer_id, last_body, last_at, last_from_me, unread }.
export async function listConversations() {
  const { data, error } = await supabase.rpc("list_conversations");
  if (error) throw error;
  return data;
}

// Newest THREAD_PAGE messages between two people, oldest first. `before` is
// the created_at of the oldest message already shown.
export async function loadThread(userId, peerId, before) {
  let query = supabase
    .from("messages")
    .select("id, sender_id, body, created_at, read_at")
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${userId})`)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(THREAD_PAGE);
  if (before) query = query.lt("created_at", before);
  const { data, error } = await query;
  if (error) throw error;
  return data.reverse();
}

export async function sendMessage({ id, recipientId, body }) {
  const { data, error } = await supabase
    .from("messages")
    .insert({ id, recipient_id: recipientId, body })
    .select("id, sender_id, body, created_at, read_at")
    .single();
  if (error) throw error;
  return data;
}

export async function markMessagesRead(peerId) {
  const { error } = await supabase.rpc("mark_messages_read", { p_from: peerId });
  if (error) throw error;
}

// Calls onChange for every new or newly read message of the signed-in user, and
// each time the connection comes (back) up, since events may have been missed.
// Returns an unsubscribe function.
export function subscribeToMessages(onChange, onLive) {
  let channel;
  let cancelled = false;
  // Without the user's token the channel joins as anon and RLS sends it nothing.
  supabase.realtime.setAuth().catch(() => {}).then(() => {
    if (cancelled) return;
    channel = supabase
      .channel("messages")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, onChange)
      .subscribe((status) => {
        if (cancelled) return;
        onLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") onChange();
      });
  });
  return () => {
    cancelled = true;
    if (channel) supabase.removeChannel(channel);
  };
}
