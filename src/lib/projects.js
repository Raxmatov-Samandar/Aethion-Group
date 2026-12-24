import { supabase } from "./supabaseClient";

export async function listProjects() {
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, description, status, progress, deadline, repo, members:project_members(profile:profiles(id, full_name, avatar_url))")
    .order("status", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return data.map((p) => ({ ...p, members: p.members.map((m) => m.profile) }));
}

// Creates the project when `id` is null, otherwise updates it. The project and
// its team are saved in one transaction by save_project() (0003_projects.sql).
export async function saveProject({ id, name, description, status, progress, deadline, repo, memberIds }) {
  const { error } = await supabase.rpc("save_project", {
    p_id: id,
    p_name: name,
    p_description: description,
    p_status: status,
    p_progress: progress,
    p_deadline: deadline,
    p_repo: repo,
    p_member_ids: memberIds,
  });
  if (error?.code === "23505") throw new Error("Bu nomli loyiha allaqachon bor");
  if (error) throw error;
}

export async function deleteProject(id) {
  const { data, error } = await supabase.from("projects").delete().eq("id", id).select("id");
  if (error) throw error;
  // RLS hides rows instead of raising, so "nothing deleted" is not an error.
  if (data.length === 0) throw new Error("Loyiha o'chirilmadi");
}

// { "owner/name": { pushedAt, language, url } | { error } } for every project repo.
export async function loadGithubInfo() {
  const { data, error } = await supabase.functions.invoke("github-projects", { method: "GET" });
  if (error) throw error;
  if (!data?.repos) throw new Error("github-projects kutilmagan javob qaytardi");
  return data.repos;
}

// Accepts "owner/name" or a pasted GitHub link. Returns "" for blank input and
// null when it isn't a repo.
export function parseRepo(input) {
  const text = input.trim();
  if (!text) return "";
  const path = text.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/[?#].*$/, "");
  const [owner, name] = path.split("/");
  const repo = `${owner}/${(name || "").replace(/\.git$/, "")}`;
  return /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repo) ? repo : null;
}
