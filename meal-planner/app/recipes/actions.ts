"use server";

import { createClient } from "@/lib/supabase/server";

export type LibraryRecipe = {
  id: string;
  title: string;
  prepTime: string;
  preview: string;
};

export async function listRecipes(): Promise<{ recipes: LibraryRecipe[]; error?: string }> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("recipes")
      .select("id, title, ingredients, instructions, description, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return { recipes: [], error: error.message };
    }

    return {
      recipes: (data ?? []).map((row) => ({
        id: String(row.id),
        title: row.title?.trim() || "Untitled recipe",
        prepTime: prepTimeFrom(row.description),
        preview: previewFrom(row.ingredients, row.instructions),
      })),
    };
  } catch (error) {
    return {
      recipes: [],
      error: error instanceof Error ? error.message : "Could not load recipes.",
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

function prepTimeFrom(description: string | null) {
  const match = description?.match(/^Prep time:\s*(.+)$/m);
  return match?.[1]?.trim() || "Prep time not set";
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
