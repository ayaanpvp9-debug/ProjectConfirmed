/**
 * Notebook data access.
 *
 * Every query runs through the shared Supabase client, so Row Level Security
 * decides what the student can see — this module never "filters by user" as a
 * security measure, it only passes `user_id` on insert because the column is
 * required (and the policy checks it matches the caller).
 */
import { supabase, unwrap } from "../lib/supabase.js";

/** All notebooks with their page metadata (titles only — content is lazy). */
export async function listNotebooks() {
  return unwrap(
    await supabase
      .from("notebooks")
      .select(
        "id, title, subject, cover, icon, is_favourite, created_at, updated_at, notebook_pages(id, title, position, updated_at)",
      )
      .order("updated_at", { ascending: false })
      .order("position", { referencedTable: "notebook_pages", ascending: true }),
  );
}

export async function createNotebook(userId, { title, subject, cover, icon }) {
  return unwrap(
    await supabase
      .from("notebooks")
      .insert({ user_id: userId, title, subject, cover, icon })
      .select("id, title, subject, cover, icon, is_favourite, created_at, updated_at")
      .single(),
  );
}

export async function updateNotebook(id, patch) {
  return unwrap(
    await supabase.from("notebooks").update(patch).eq("id", id).select("id, updated_at").single(),
  );
}

export async function deleteNotebook(id) {
  const { error } = await supabase.from("notebooks").delete().eq("id", id);
  if (error) throw error;
}

/** Copy a notebook and all of its pages. */
export async function duplicateNotebook(userId, notebookId, title) {
  const source = unwrap(
    await supabase
      .from("notebook_pages")
      .select("title, content, position")
      .eq("notebook_id", notebookId)
      .order("position", { ascending: true }),
  );

  const original = unwrap(
    await supabase
      .from("notebooks")
      .select("subject, cover, icon")
      .eq("id", notebookId)
      .single(),
  );

  const copy = await createNotebook(userId, {
    title,
    subject: original.subject,
    cover: original.cover,
    icon: original.icon,
  });

  if (source?.length) {
    const rows = source.map((page, index) => ({
      notebook_id: copy.id,
      user_id: userId,
      title: page.title,
      content: page.content,
      position: index,
    }));
    const { error } = await supabase.from("notebook_pages").insert(rows);
    if (error) {
      // Do not leave a half-copied notebook behind.
      await supabase.from("notebooks").delete().eq("id", copy.id);
      throw error;
    }
  }

  return copy;
}

export async function listPages(notebookId) {
  return unwrap(
    await supabase
      .from("notebook_pages")
      .select("id, title, position, updated_at")
      .eq("notebook_id", notebookId)
      .order("position", { ascending: true }),
  );
}

export async function getPage(pageId) {
  return unwrap(
    await supabase
      .from("notebook_pages")
      .select("id, notebook_id, title, content, position, updated_at")
      .eq("id", pageId)
      .single(),
  );
}

export async function createPage(userId, notebookId, { title = "Untitled page", position = 0, content = "" } = {}) {
  return unwrap(
    await supabase
      .from("notebook_pages")
      .insert({ notebook_id: notebookId, user_id: userId, title, position, content })
      .select("id, title, position, updated_at")
      .single(),
  );
}

export async function updatePage(id, patch) {
  return unwrap(
    await supabase
      .from("notebook_pages")
      .update(patch)
      .eq("id", id)
      .select("id, title, position, updated_at")
      .single(),
  );
}

export async function deletePage(id) {
  const { error } = await supabase.from("notebook_pages").delete().eq("id", id);
  if (error) throw error;
}

/** Swap the position of two pages (reorder without renumbering everything). */
export async function swapPagePositions(a, b) {
  const { error } = await supabase
    .from("notebook_pages")
    .upsert(
      [
        { id: a.id, notebook_id: a.notebook_id, user_id: a.user_id, position: b.position },
        { id: b.id, notebook_id: b.notebook_id, user_id: b.user_id, position: a.position },
      ],
      { onConflict: "id" },
    );
  if (error) throw error;
}

/** Small helper used by the reader header. */
export async function renameNotebook(id, title) {
  return updateNotebook(id, { title });
}

/** Notebook ids whose page bodies contain the term (library search). */
export async function searchNotebookContents(term) {
  const clean = term.replace(/[%,]/g, "").trim();
  if (clean.length < 2) return [];
  const rows = unwrap(
    await supabase
      .from("notebook_pages")
      .select("notebook_id, title")
      .ilike("content", `%${clean}%`)
      .limit(60),
  );
  return rows ?? [];
}

/** A short plain-text preview of a page, derived from its HTML. */
export function previewOf(html = "") {
  const text = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  return text;
}
