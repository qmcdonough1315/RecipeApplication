"use server";

import { createClient } from "@/lib/supabase/server";

export type SaveRecipeInput = {
  title: string;
  ingredients: string[];
  instructions: string[];
  source: string;
  sourceUrl: string;
  prepTime: string;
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

  const description = recipeDescription(input.prepTime, input.servings);
  const row = {
    title,
    ingredients: input.ingredients,
    instructions: input.instructions,
    source_name: input.source.trim() || null,
    source_url: input.sourceUrl.trim() || null,
    description: description || null,
  };
  let { error } = await supabase.from("recipes").insert(row);

  if (error && /source_name/i.test(error.message) && /does not exist|schema cache/i.test(error.message)) {
    const { source_name: _sourceName, ...withoutSource } = row;
    const retry = await supabase.from("recipes").insert(withoutSource);
    error = retry.error;
  }

  if (error) {
    return { error: error.message };
  }

  return {};
}

function recipeDescription(prepTime: string, servings: string) {
  const lines = [];
  if (prepTime.trim()) lines.push(`Prep time: ${prepTime.trim()}`);
  if (servings.trim()) lines.push(`Servings: ${servings.trim()}`);
  return lines.join("\n");
}
