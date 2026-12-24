// Saves an order sent from the landing page's form.
//
// The landing's own server function (api/orders.mjs there) is the only allowed
// caller: it passes on the signed identity token Vercel gives each deployment,
// so there is no shared secret to store or leak. That is also why the client IP
// it reports can be trusted for the rate limit.
//
// Deployed without Supabase's own JWT check (see supabase/config.toml), since
// the token is Vercel's. Replies follow the contract the form expects: 201 with
// {"id": "AG-..."} on success, anything else is a failure.

import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const VERCEL_TEAM = "raxmatov-samandars-projects";
const LANDING_PROJECT_ID = "prj_ttw9CfuLXZSdUgDi8rVZNol4d7Bj";
const ISSUER = `https://oidc.vercel.com/${VERCEL_TEAM}`;
const vercelKeys = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`));

const MAX_BODY_BYTES = 16384;
// The service is only checked for length: rejecting a value the landing has
// added since would lose the order.
const MAX_LENGTH = { name: 100, contact: 160, service: 60, budget: 50, deadline: 100, brief: 3000 };
const REQUIRED = ["name", "contact", "service", "brief"] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d ()-]+$/;
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Order = Record<keyof typeof MAX_LENGTH, string>;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

function reply(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function isFromLanding(req: Request): Promise<boolean> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, vercelKeys, {
      issuer: ISSUER,
      audience: `https://vercel.com/${VERCEL_TEAM}`,
      algorithms: ["RS256"],
    });
    // Preview deployments must not write into the real list.
    return payload.project_id === LANDING_PROJECT_ID && payload.environment === "production";
  } catch (err) {
    console.error("Landing token rejected:", err instanceof Error ? err.message : err);
    return false;
  }
}

function isContact(value: string) {
  if (EMAIL_RE.test(value)) return true;
  const digits = value.replace(/\D/g, "").length;
  return PHONE_RE.test(value) && digits >= 7 && digits <= 15;
}

// Returns null when anything is missing, too long or not text.
function parseOrder(data: Record<string, unknown>): Order | null {
  const order = {} as Order;
  for (const [key, max] of Object.entries(MAX_LENGTH)) {
    const value = data[key] ?? "";
    if (typeof value !== "string" || value.length > max) return null;
    order[key as keyof Order] = value.trim();
  }
  if (REQUIRED.some((key) => !order[key]) || !isContact(order.contact)) return null;
  return order;
}

// Keyed with a server-only secret: a plain hash of an IP can be reversed by
// trying every address.
async function hashSender(ip: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(SERVICE_ROLE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405);
  if (!(await isFromLanding(req))) return reply(403);

  const body = await req.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) return reply(413);

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return reply(400);
  }
  if (typeof data !== "object" || data === null) return reply(400);
  // Hidden field that only bots fill in.
  if (data.website) return reply(400);
  if (typeof data.requestId !== "string" || !UUID_RE.test(data.requestId)) return reply(400);

  const order = parseOrder(data);
  if (!order) return reply(400);

  const { data: reference, error } = await admin.rpc("submit_order", {
    p_request_id: data.requestId,
    p_sender_hash: await hashSender(req.headers.get("x-client-ip") || "unknown"),
    p_name: order.name,
    p_contact: order.contact,
    p_service: order.service,
    p_budget: order.budget,
    p_deadline: order.deadline,
    p_brief: order.brief,
  });
  if (error) {
    // Not error.details: Postgres puts the whole row there, contact included.
    console.error("Order not saved:", error.code, error.message);
    return reply(503);
  }
  if (!reference) return reply(429);
  return reply(201, { id: reference });
});
