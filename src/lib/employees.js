import { supabase } from "./supabaseClient";

export async function listEmployees() {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, position, phone, workload_percent, status, role, created_at, department:departments(id, name)")
    .order("full_name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function listDepartments() {
  const { data, error } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

// Calls the invite-employee Edge Function — never touches the service_role
// key directly, that stays server-side.
export async function inviteEmployee({ email, fullName, departmentId, position, role }) {
  const { data, error } = await supabase.functions.invoke("invite-employee", {
    body: {
      email,
      full_name: fullName,
      department_id: departmentId || null,
      position: position || null,
      role: role || "employee",
    },
  });
  if (error) {
    // supabase-js wraps non-2xx responses in a generic FunctionsHttpError;
    // the actual message from our function is in error.context.
    const message = error.context?.error || error.message || "Xodim qo'shilmadi";
    throw new Error(message);
  }
  return data;
}

export async function suspendEmployee(id) {
  const { error } = await supabase.from("profiles").update({ status: "suspended" }).eq("id", id);
  if (error) throw error;
}

export async function updateOwnProfile(id, { position, phone }) {
  const { error } = await supabase.from("profiles").update({ position, phone }).eq("id", id);
  if (error) throw error;
}
