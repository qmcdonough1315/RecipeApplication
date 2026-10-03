"use server";

import { createClient } from "@/lib/supabase/server";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
const MEALS = ["breakfast", "lunch", "dinner", "dessert"] as const;

export type MealPlanSlot = {
  id: string;
  dayOfWeek: (typeof DAYS)[number];
  mealType: (typeof MEALS)[number];
  recipeId: string;
  recipeTitle: string;
};

export async function listMealPlans(): Promise<{ plans: MealPlanSlot[]; error?: string }> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("meal_plans")
      .select("id, day_of_week, meal_type, recipe_id");

    if (error) {
      return { plans: [], error: mealPlanError(error.message) };
    }

    const recipeIds = [...new Set((data ?? []).map((row) => String(row.recipe_id)))];
    const titles = new Map<string, string>();

    if (recipeIds.length > 0) {
      const { data: recipes, error: recipeError } = await supabase
        .from("recipes")
        .select("id, title")
        .in("id", recipeIds);

      if (recipeError) {
        return { plans: [], error: mealPlanError(recipeError.message) };
      }

      for (const recipe of recipes ?? []) {
        titles.set(String(recipe.id), recipe.title?.trim() || "Untitled recipe");
      }
    }

    const plans = (data ?? []).flatMap((row) => {
      const dayOfWeek = row.day_of_week;
      const mealType = row.meal_type;
      if (!isDay(dayOfWeek) || !isMeal(mealType)) return [];
      const recipeId = String(row.recipe_id);
      return [
        {
          id: String(row.id),
          dayOfWeek,
          mealType,
          recipeId,
          recipeTitle: titles.get(recipeId) || "Saved recipe",
        },
      ];
    });

    return { plans };
  } catch (error) {
    return {
      plans: [],
      error: error instanceof Error ? error.message : "Could not load the meal plan.",
    };
  }
}

export async function saveMealPlan(input: {
  dayOfWeek: string;
  mealType: string;
  recipeId: string;
}) {
  if (!isDay(input.dayOfWeek) || !isMeal(input.mealType) || !input.recipeId) {
    return { error: "Choose a day, a meal, and a recipe." };
  }

  try {
    const supabase = createClient();
    const updatedAt = new Date().toISOString();
    const { data: existing, error: lookupError } = await supabase
      .from("meal_plans")
      .select("id")
      .eq("day_of_week", input.dayOfWeek)
      .eq("meal_type", input.mealType)
      .maybeSingle();

    if (lookupError) {
      return { error: mealPlanError(lookupError.message) };
    }

    if (existing) {
      const { error } = await supabase
        .from("meal_plans")
        .update({ recipe_id: input.recipeId, updated_at: updatedAt })
        .eq("id", existing.id);

      if (error) return { error: mealPlanError(error.message) };
      return { id: String(existing.id) };
    }

    const { data, error } = await supabase
      .from("meal_plans")
      .insert({
        day_of_week: input.dayOfWeek,
        meal_type: input.mealType,
        recipe_id: input.recipeId,
        updated_at: updatedAt,
      })
      .select("id")
      .single();

    if (error) return { error: mealPlanError(error.message) };
    return { id: String(data.id) };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not save that meal.",
    };
  }
}

export async function clearMealPlan(input: { dayOfWeek: string; mealType: string }) {
  if (!isDay(input.dayOfWeek) || !isMeal(input.mealType)) {
    return { error: "Choose a day and a meal." };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("meal_plans")
      .delete()
      .eq("day_of_week", input.dayOfWeek)
      .eq("meal_type", input.mealType);

    if (error) return { error: mealPlanError(error.message) };
    return {};
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not clear that meal.",
    };
  }
}

function mealPlanError(message: string) {
  if (/meal_plans_meal_check|check constraint/i.test(message)) {
    return "Breakfast and dessert need an updated meal type check on meal_plans. Run the meal type SQL, then try again.";
  }
  if (message.toLowerCase().includes("meal_plans")) {
    return "Create the meal_plans table in the Supabase SQL Editor, then reload this page.";
  }
  return message;
}

function isDay(value: string): value is (typeof DAYS)[number] {
  return (DAYS as readonly string[]).includes(value);
}

function isMeal(value: string): value is (typeof MEALS)[number] {
  return (MEALS as readonly string[]).includes(value);
}
