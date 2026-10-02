"use server";

import { createClient } from "@/lib/supabase/server";

export type LibraryRecipe = {
  id: string;
  title: string;
  prepTime: string;
  servings: string;
  ingredients: string[];
  preview: string;
  source: string | null;
  sourceUrl: string | null;
};

export type RecipeRecord = {
  id: string;
  title: string;
  prepTime: string;
  servings: string;
  ingredients: string[];
  instructions: string[];
  source: string | null;
  sourceUrl: string | null;
};

export async function listRecipes(): Promise<{ recipes: LibraryRecipe[]; error?: string }> {
  try {
    const supabase = createClient();
    const listed = await supabase
      .from("recipes")
      .select("id, title, ingredients, instructions, description, source_name, source_url, created_at")
      .order("created_at", { ascending: false });

    const fallback =
      listed.error && missingSourceColumn(listed.error.message)
        ? await supabase
            .from("recipes")
            .select("id, title, ingredients, instructions, description, source_url, created_at")
            .order("created_at", { ascending: false })
        : listed;

    if (fallback.error) {
      return { recipes: [], error: fallback.error.message };
    }

    const data = fallback.data;

    return {
      recipes: (data ?? []).map((row) => ({
        id: String(row.id),
        title: row.title?.trim() || "Untitled recipe",
        prepTime: prepTimeFrom(row.description),
        servings: servingsFrom(row.description),
        ingredients: linesOf(row.ingredients),
        preview: previewFrom(row.ingredients, row.instructions),
        source: textOrNull("source_name" in row ? row.source_name : null),
        sourceUrl: textOrNull(row.source_url),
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
    const loaded = await supabase
      .from("recipes")
      .select("id, title, ingredients, instructions, description, source_name, source_url")
      .eq("id", id)
      .maybeSingle();

    const fallback =
      loaded.error && missingSourceColumn(loaded.error.message)
        ? await supabase
            .from("recipes")
            .select("id, title, ingredients, instructions, description, source_url")
            .eq("id", id)
            .maybeSingle()
        : loaded;

    if (fallback.error) {
      return { recipe: null, error: fallback.error.message };
    }

    const data = fallback.data;

    if (!data) {
      return { recipe: null };
    }

    return {
      recipe: {
        id: String(data.id),
        title: data.title?.trim() || "Untitled recipe",
        prepTime: prepTimeFrom(data.description),
        servings: servingsFrom(data.description),
        ingredients: linesOf(data.ingredients),
        instructions: linesOf(data.instructions),
        source: textOrNull("source_name" in data ? data.source_name : null),
        sourceUrl: textOrNull(data.source_url),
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

function missingSourceColumn(message: string) {
  return /source_name/i.test(message) && /does not exist|schema cache/i.test(message);
}

function textOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function prepTimeFrom(description: string | null) {
  const match = description?.match(/^Prep time:\s*(.+)$/m);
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
