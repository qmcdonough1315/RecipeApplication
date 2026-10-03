"use server";

import { createClient } from "@/lib/supabase/server";

export type LibraryRecipe = {
  id: string;
  title: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  ingredients: string[];
  preview: string;
  source: string | null;
  sourceUrl: string | null;
  imageUrl: string | null;
};

export type RecipeRecord = {
  id: string;
  title: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  ingredients: string[];
  instructions: string[];
  source: string | null;
  sourceUrl: string | null;
  imageUrl: string | null;
};

export async function listRecipes(): Promise<{ recipes: LibraryRecipe[]; error?: string }> {
  try {
    const supabase = createClient();
    const listed = await selectWithFallback<RecipeRow[]>(async (columns) => {
      const result = await supabase
        .from("recipes")
        .select(columns)
        .order("created_at", { ascending: false });
      return result as unknown as { data: RecipeRow[] | null; error: { message: string } | null };
    });

    if (listed.error) {
      return { recipes: [], error: listed.error.message };
    }

    const data = listed.data;

    return {
      recipes: (data ?? []).map((row) => ({
        id: String(row.id),
        title: row.title?.trim() || "Untitled recipe",
        prepTime: prepTimeFrom(row.description),
        cookTime: cookTimeFrom(row),
        servings: servingsFrom(row.description),
        ingredients: linesOf(row.ingredients),
        preview: previewFrom(row.ingredients, row.instructions),
        source: textOrNull("source_name" in row ? row.source_name : null),
        sourceUrl: textOrNull(row.source_url),
        imageUrl: textOrNull("image_url" in row ? row.image_url : null),
      })),
    };
  } catch (error) {
    return {
      recipes: [],
      error: error instanceof Error ? error.message : "Could not load recipes.",
    };
  }
}

export async function getRecipe(
  id: string,
): Promise<{ recipe: RecipeRecord | null; error?: string }> {
  if (!id) {
    return { recipe: null, error: "A recipe id is required." };
  }

  try {
    const supabase = createClient();
    const loaded = await selectWithFallback<RecipeRow | null>(async (columns) => {
      const result = await supabase.from("recipes").select(columns).eq("id", id).maybeSingle();
      return result as unknown as { data: RecipeRow | null; error: { message: string } | null };
    });

    if (loaded.error) {
      return { recipe: null, error: loaded.error.message };
    }

    const data = loaded.data;

    if (!data) {
      return { recipe: null };
    }

    return {
      recipe: {
        id: String(data.id),
        title: data.title?.trim() || "Untitled recipe",
        prepTime: prepTimeFrom(data.description),
        cookTime: cookTimeFrom(data),
        servings: servingsFrom(data.description),
        ingredients: linesOf(data.ingredients),
        instructions: linesOf(data.instructions),
        source: textOrNull("source_name" in data ? data.source_name : null),
        sourceUrl: textOrNull(data.source_url),
        imageUrl: textOrNull("image_url" in data ? data.image_url : null),
      },
    };
  } catch (error) {
    return {
      recipe: null,
      error: error instanceof Error ? error.message : "Could not load that recipe.",
    };
  }
}

export async function deleteRecipe(recipeId: string) {
  if (!recipeId) {
    return { error: "A recipe id is required." };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.from("recipes").delete().eq("id", recipeId);

    if (error) {
      return { error: error.message };
    }

    return {};
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not delete the recipe.",
    };
  }
}

type RecipeRow = {
  id: string;
  title: string | null;
  ingredients: unknown;
  instructions: unknown;
  description: string | null;
  source_name?: string | null;
  source_url: string | null;
  cook_time?: string | null;
  image_url?: string | null;
};

const RECIPE_COLUMNS = [
  "id",
  "title",
  "ingredients",
  "instructions",
  "description",
  "source_name",
  "source_url",
  "cook_time",
  "image_url",
];

async function selectWithFallback<T>(
  run: (columns: string) => PromiseLike<{ data: T | null; error: { message: string } | null }>,
) {
  const columns = [...RECIPE_COLUMNS];
  let lastError: { message: string } | null = null;

  for (let attempt = 0; attempt < RECIPE_COLUMNS.length; attempt += 1) {
    const result = await run(columns.join(", "));
    if (!result.error) return result;
    lastError = result.error;
    const missing = missingColumnName(result.error.message);
    const index = missing ? columns.indexOf(missing) : -1;
    if (index === -1) break;
    columns.splice(index, 1);
  }

  return { data: null as T | null, error: lastError };
}

function missingColumnName(message: string) {
  const quoted = message.match(/'([a-z_]+)' column/i);
  if (quoted?.[1]) return quoted[1];
  const dotted = message.match(/column\s+[a-z0-9_".]+\.([a-z_]+)/i);
  if (dotted?.[1] && /does not exist|schema cache/i.test(message)) return dotted[1];
  return null;
}

const PHOTO_BUCKET = "recipe-photos";
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const PHOTO_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["image/heic", ".heic"],
  ["image/heif", ".heif"],
]);

export async function setRecipePhoto(formData: FormData) {
  const recipeId = String(formData.get("recipeId") ?? "").trim();
  const file = formData.get("photo");
  if (!recipeId) return { error: "A recipe id is required." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "Photo must be 8MB or smaller." };

  const mimeType = file.type.toLowerCase() === "image/jpg" ? "image/jpeg" : file.type.toLowerCase();
  const extension = PHOTO_TYPES.get(mimeType);
  if (!extension) return { error: "Upload a JPEG, PNG, WebP, GIF, or HEIC photo." };

  try {
    const supabase = createClient();
    const path = `${recipeId}/${crypto.randomUUID()}${extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes, {
      contentType: mimeType,
      upsert: false,
    });

    if (uploadError) {
      const message = /bucket not found|does not exist/i.test(uploadError.message)
        ? "Create the recipe-photos storage bucket, then try the photo again."
        : uploadError.message;
      return { error: message };
    }

    const { data: publicUrl } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
    const imageUrl = publicUrl.publicUrl;
    const { error } = await supabase.from("recipes").update({ image_url: imageUrl }).eq("id", recipeId);
    if (error) {
      const message = /image_url/i.test(error.message)
        ? "Add the image_url column on recipes, then try the photo again."
        : error.message;
      return { error: message };
    }

    return { imageUrl };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not save that photo.",
    };
  }
}

function textOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function prepTimeFrom(description: string | null) {
  const match = description?.match(/^Prep time:\s*(.+)$/m);
  return match?.[1]?.trim() || "Not set";
}

function cookTimeFrom(row: { description?: string | null; cook_time?: unknown }) {
  const stored = textOrNull("cook_time" in row ? row.cook_time : null);
  if (stored) return stored;
  const match = row.description?.match(/^Cook time:\s*(.+)$/m);
  return match?.[1]?.trim() || "Not set";
}

function servingsFrom(description: string | null) {
  const match = description?.match(/^Servings:\s*(.+)$/m);
  return match?.[1]?.trim() || "Not set";
}

function previewFrom(ingredients: unknown, instructions: unknown) {
  const ingredientLines = linesOf(ingredients);
  const lines = ingredientLines.length > 0 ? ingredientLines : linesOf(instructions);
  return lines.join(" · ");
}

function linesOf(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Plain text stored with one item per line.
    }
    return trimmed
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }

  return [];
}
