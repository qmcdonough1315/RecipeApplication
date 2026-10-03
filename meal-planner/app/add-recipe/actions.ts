"use server";

import { createClient } from "@/lib/supabase/server";

export type SaveRecipeInput = {
  title: string;
  ingredients: string[];
  instructions: string[];
  source: string;
  sourceUrl: string;
  prepTime: string;
  cookTime: string;
  servings: string;
};

export async function saveRecipe(input: SaveRecipeInput) {
  const title = input.title.trim();
  if (!title) {
    return { error: "A title is required." };
  }

  let supabase;
  try {
    supabase = createClient();
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Supabase is not configured.",
    };
  }

  const cookTime = input.cookTime.trim();
  const description = recipeDescription(input.prepTime, input.servings);
  const row: Record<string, unknown> = {
    title,
    ingredients: input.ingredients,
    instructions: input.instructions,
    source_name: input.source.trim() || null,
    source_url: input.sourceUrl.trim() || null,
    cook_time: cookTime || null,
    description: description || null,
  };

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const { data, error } = await supabase.from("recipes").insert(row).select("id").single();
    if (!error) {
      return { id: String(data.id) };
    }

    const missing = missingColumnName(error.message);
    if (!missing || !(missing in row)) {
      return { error: error.message };
    }

    delete row[missing];
    if (missing === "cook_time" && cookTime) {
      const lines = [row.description, `Cook time: ${cookTime}`].filter(Boolean);
      row.description = lines.join("\n");
    }
  }

  return { error: "Could not save the recipe." };
}

function missingColumnName(message: string) {
  const quoted = message.match(/'([a-z_]+)' column/i);
  if (quoted?.[1]) return quoted[1];
  const dotted = message.match(/column\s+[a-z0-9_".]+\.([a-z_]+)/i);
  if (dotted?.[1] && /does not exist|schema cache/i.test(message)) return dotted[1];
  return null;
}

function recipeDescription(prepTime: string, servings: string) {
  const lines = [];
  if (prepTime.trim()) lines.push(`Prep time: ${prepTime.trim()}`);
  if (servings.trim()) lines.push(`Servings: ${servings.trim()}`);
  return lines.join("\n");
}
