import { supabase } from "./supabaseClient";

export const ORDERS_LIMIT = 500;

// Newest first. Empty for employees: RLS shows orders to owner and admins only.
export async function listOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select("id, reference, name, contact, service, budget, deadline, brief, status, assignee_id, note, created_at")
    .order("created_at", { ascending: false })
    .limit(ORDERS_LIMIT);
  if (error) throw error;
  return data;
}

// `changes` holds only what was edited, so two people working on the same order
// don't overwrite each other's fields.
export async function updateOrder(id, changes) {
  const { data, error } = await supabase.from("orders").update(changes).eq("id", id).select("id");
  if (error) throw error;
  // RLS hides rows instead of raising, so "nothing updated" is not an error.
  if (data.length === 0) throw new Error("Buyurtma topilmadi, u o'chirilgan bo'lishi mumkin");
}

export async function deleteOrder(id) {
  const { data, error } = await supabase.from("orders").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Buyurtma o'chirilmadi");
}
