// Admin-only: invites a new employee by email.
//
// This lives server-side (not in the React app) because creating an auth
// user requires the service_role key, which must never reach the browser.
// The caller's own JWT is used first, with the *anon* privileges, purely to
// find out who they are and check their role — the service_role client is
// only used afterwards, once we know the caller is an admin.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return json({ error: "Faqat POST so'rovlar qabul qilinadi" }, 405);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) {
    return json({ error: "Avtorizatsiya talab qilinadi" }, 401);
  }

  // Client scoped to the caller's own JWT — reads run under their RLS,
  // so this can only ever tell us about the caller, nothing else.
  const callerClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });

  const { data: userData, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ error: "Avtorizatsiya yaroqsiz" }, 401);
  }

  const { data: callerProfile, error: profileErr } = await callerClient
    .from("profiles")
    .select("role, status")
    .eq("id", userData.user.id)
    .single();

  if (
    profileErr || !callerProfile ||
    !["owner", "admin"].includes(callerProfile.role) ||
    callerProfile.status === "suspended"
  ) {
    return json({ error: "Faqat admin xodim qo'sha oladi" }, 403);
  }

  let body: {
    email?: string;
    full_name?: string;
    department_id?: string | null;
    position?: string | null;
    role?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Noto'g'ri so'rov tanasi" }, 400);
  }

  const email = body.email?.trim().toLowerCase();
  const fullName = body.full_name?.trim();

  if (!email || !EMAIL_RE.test(email)) {
    return json({ error: "Email noto'g'ri" }, 400);
  }
  if (!fullName) {
    return json({ error: "To'liq ism kiritilishi shart" }, 400);
  }
  // Never trust a client-supplied "owner" role — cap at admin.
  const role = body.role === "admin" ? "admin" : "employee";

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // The role is not passed as user metadata: clients can set that themselves
  // on signup, so the database ignores it. It is written below instead.
  const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
  });

  if (inviteErr) {
    const alreadyExists = inviteErr.status === 422 || inviteErr.status === 400;
    return json(
      { error: alreadyExists ? "Bu email allaqachon ro'yxatdan o'tgan" : "Taklifnoma yuborilmadi" },
      alreadyExists ? 409 : 502,
    );
  }

  const { error: updateErr } = await admin
    .from("profiles")
    .update({
      role,
      ...(body.department_id ? { department_id: body.department_id } : {}),
      ...(body.position ? { position: body.position } : {}),
    })
    .eq("id", invited.user.id)
    // Inviting an unconfirmed address again returns the existing user; that
    // must not demote an owner who hasn't confirmed yet.
    .neq("role", "owner");

  if (updateErr) {
    // The account was created (as a plain employee); the rest just didn't get
    // set. Surface this instead of silently swallowing it.
    return json({ ok: true, id: invited.user.id, warning: "Xodim yaratildi, lekin rol/bo'lim/lavozim saqlanmadi" }, 201);
  }

  return json({ ok: true, id: invited.user.id }, 201);
});
