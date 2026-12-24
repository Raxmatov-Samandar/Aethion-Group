import { supabase } from "./supabaseClient";

// Calls onChange for every change to `table` that RLS lets the signed-in user
// see, and each time the connection comes (back) up, since events may have been
// missed. onLive(boolean) reports the connection. Returns an unsubscribe function.
export function subscribeToTable(table, onChange, onLive) {
  let channel;
  let cancelled = false;
  // Without the user's token the channel joins as anon and RLS sends it nothing.
  supabase.realtime.setAuth().catch(() => {}).then(() => {
    if (cancelled) return;
    channel = supabase
      .channel(table)
      .on("postgres_changes", { event: "*", schema: "public", table }, onChange)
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
