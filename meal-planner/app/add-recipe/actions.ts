"use server";

import { createClient } from "@/lib/supabase/server";

export type SaveRecipeInput = {
  title: string;
  ingredients: string[];
  instructions: string[];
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
  const { error } = await supabase.from("recipes").insert({
    title,
    ingredients: input.ingredients,
    instructions: input.instructions,
    source_url: input.sourceUrl.trim() || null,
    description: description || null,
  });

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
