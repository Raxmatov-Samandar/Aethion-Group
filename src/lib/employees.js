import { supabase } from "./supabaseClient";

export async function listEmployees() {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, position, phone, avatar_url, workload_percent, status, role, created_at, department:departments(id, name)")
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
    // supabase-js wraps non-2xx responses in a generic FunctionsHttpError; our
    // function's own message is in the body of error.context, a Response. On a
    // network failure there is no Response to read.
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error || "Xodim qo'shilmadi");
  }
  return data;
}

export async function suspendEmployee(id) {
  const { error } = await supabase.from("profiles").update({ status: "suspended" }).eq("id", id);
  if (error) throw error;
}

export async function updateOwnProfile(id, { fullName, position, phone }) {
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, position, phone })
    .eq("id", id);
  if (error) throw error;
}

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Path is {user_id}/avatar.<ext> — storage RLS only lets a user write inside
// their own folder (see 0002_avatars.sql), and upsert overwrites in place
// rather than accumulating old photos.
export async function uploadAvatar(userId, file) {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    throw new Error("Faqat JPG, PNG, WEBP yoki GIF rasm yuklash mumkin");
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error("Rasm hajmi 5 MB dan oshmasligi kerak");
  }

  const ext = file.name.split(".").pop().toLowerCase();
  const path = `${userId}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, cacheControl: "3600" });
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  // Cache-bust: upsert keeps the same URL, so append a version query param
  // or the browser (and other teammates) would keep showing the old photo.
  const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", userId);
  if (updateError) throw updateError;

  return avatarUrl;
}
