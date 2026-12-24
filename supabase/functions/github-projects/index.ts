// Returns the last push date, language and link of every GitHub repo set in
// `projects.repo`, for the panel's Loyihalar page.
//
// Runs server-side because GITHUB_TOKEN can read private repos and must never
// reach the browser. The repo list comes from the database, not from this
// file: this repository is public, and private repo names must not be in it.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const GITHUB_TOKEN = Deno.env.get("GITHUB_TOKEN")!;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type RepoInfo =
  | { pushedAt: string | null; language: string | null; url: string }
  | { error: "token" | "not_found" | "unavailable" };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

async function loadRepo(repo: string): Promise<RepoInfo> {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        "User-Agent": "aethion-group-dashboard",
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 401) return { error: "token" };
    // GitHub also answers 404 when the token has no access to a private repo.
    if (res.status === 404) return { error: "not_found" };
    if (!res.ok) return { error: "unavailable" };

    const info = await res.json();
    return { pushedAt: info.pushed_at ?? null, language: info.language ?? null, url: info.html_url };
  } catch (err) {
    console.error(`GitHub request failed for ${repo}:`, err);
    return { error: "unavailable" };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }
  if (req.method !== "GET") {
    return json({ error: "Faqat GET so'rovlar qabul qilinadi" }, 405);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) {
    return json({ error: "Avtorizatsiya talab qilinadi" }, 401);
  }

  // Runs as the caller, so RLS on `projects` decides what they may see: a
  // suspended employee gets no rows, and a signed-out caller an error.
  const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data, error } = await callerClient.from("projects").select("repo").not("repo", "is", null);
  if (error) {
    return json({ error: "Loyihalarni o'qishga ruxsat yo'q" }, 403);
  }

  const repos = [...new Set((data as { repo: string }[]).map((p) => p.repo))];
  const infos = await Promise.all(repos.map(loadRepo));

  return json({ repos: Object.fromEntries(repos.map((repo, i) => [repo, infos[i]])) });
});
