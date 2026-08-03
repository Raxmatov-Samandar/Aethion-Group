import { supabase } from "./supabaseClient";

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function getCurrentProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, position, phone, avatar_url, status, created_at, department:departments(id, name)")
    .eq("id", user.id)
    .single();
  if (error) throw error;
  return data;
}

// Fires `callback(session)` immediately with the current session, then again
// on every sign-in/sign-out/token refresh. Returns an unsubscribe function.
export function onAuthChange(callback) {
  supabase.auth.getSession().then(({ data: { session } }) => callback(session));
  const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => listener.subscription.unsubscribe();
}
