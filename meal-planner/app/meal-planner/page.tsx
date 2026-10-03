"use client";

import { listRecipes, type LibraryRecipe } from "@/app/recipes/actions";
import {
  clearMealPlan,
  listMealPlans,
  saveMealPlan,
  type MealPlanSlot,
} from "@/app/meal-planner/actions";
import Link from "next/link";
import { useEffect, useState } from "react";

const DAYS = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" },
] as const;

const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "dessert", label: "Dessert" },
] as const;

function slotKey(day: string, meal: string) {
  return `${day}:${meal}`;
}

export default function MealPlanner() {
  const [recipes, setRecipes] = useState<LibraryRecipe[]>([]);
  const [plans, setPlans] = useState<MealPlanSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([listRecipes(), listMealPlans()]).then(([recipeResult, planResult]) => {
      if (!active) return;
      setRecipes(recipeResult.recipes);
      setPlans(planResult.plans);
      setError(recipeResult.error ?? planResult.error ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  function planFor(day: string, meal: string) {
    return plans.find((plan) => plan.dayOfWeek === day && plan.mealType === meal) ?? null;
  }

  async function assign(day: string, meal: string, recipeId: string) {
    const key = slotKey(day, meal);
    if (!recipeId) {
      await clear(day, meal);
      return;
    }

    const recipe = recipes.find((item) => item.id === recipeId);
    if (!recipe) return;

    setBusySlot(key);
    setError(null);
    const result = await saveMealPlan({ dayOfWeek: day, mealType: meal, recipeId });
    if (result.error || !result.id) {
      setError(result.error ?? "Could not save that meal.");
      setBusySlot(null);
      return;
    }

    setPlans((current) => {
      const next = current.filter((plan) => !(plan.dayOfWeek === day && plan.mealType === meal));
      next.push({
        id: result.id!,
        dayOfWeek: day as MealPlanSlot["dayOfWeek"],
        mealType: meal as MealPlanSlot["mealType"],
        recipeId,
        recipeTitle: recipe.title,
      });
      return next;
    });
    setBusySlot(null);
  }

  async function clear(day: string, meal: string) {
    const key = slotKey(day, meal);
    setBusySlot(key);
    setError(null);
    const result = await clearMealPlan({ dayOfWeek: day, mealType: meal });
    if (result.error) {
      setError(result.error);
      setBusySlot(null);
      return;
    }
    setPlans((current) =>
      current.filter((plan) => !(plan.dayOfWeek === day && plan.mealType === meal)),
    );
    setBusySlot(null);
  }

  const plannedCount = plans.length;

  return (
    <div className="min-h-screen w-full bg-ice text-ink antialiased">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-20 size-72 rounded-full bg-aurora-sky/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-40 -right-16 size-80 rounded-full bg-aurora-violet/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-10 left-1/3 size-72 rounded-full bg-aurora-rose/30 blur-3xl"
      />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
        >
          <span aria-hidden="true">←</span> Back to overview
        </Link>

        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Weekly meal planner
          </h1>
          <p className="mt-2 text-sm text-slate-body">
            {loading
              ? "Loading your week…"
              : `${plannedCount} of ${DAYS.length * MEALS.length} meals planned · Monday through Sunday.`}
          </p>
        </div>

        {error && (
          <p className="mb-4 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-slate-body" role="status">
            Loading the planner…
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {DAYS.map((day) => (
              <section key={day.key} className="prism flex flex-col rounded-2xl p-3">
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-brand/10 font-display text-[11px] font-bold text-brand">
                    {day.short}
                  </span>
                  <h2 className="font-display text-sm font-bold tracking-tight">{day.label}</h2>
                </div>
                <div className="flex flex-1 flex-col gap-3">
                  {MEALS.map((meal) => {
                    const plan = planFor(day.key, meal.key);
                    const key = slotKey(day.key, meal.key);
                    return (
                      <div key={meal.key} className="rounded-xl bg-white/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-body/70">
                          {meal.label}
                        </p>
                        <label className="mt-2 block text-xs font-medium text-slate-body" htmlFor={key}>
                          Assign a recipe
                        </label>
                        <select
                          id={key}
                          value={plan?.recipeId ?? ""}
                          disabled={busySlot === key || recipes.length === 0}
                          onChange={(event) => assign(day.key, meal.key, event.target.value)}
                          className="mt-1 w-full rounded-lg border border-white/70 bg-white/80 px-2 py-2 text-sm outline-none focus:border-brand/40 disabled:opacity-60"
                        >
                          <option value="">Choose a recipe</option>
                          {recipes.map((recipe) => (
                            <option key={recipe.id} value={recipe.id}>
                              {recipe.title}
                            </option>
                          ))}
                        </select>
                        {plan && (
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <Link
                              href={`/recipes/${plan.recipeId}`}
                              className="text-xs font-semibold text-brand hover:underline"
                            >
                              Open recipe
                            </Link>
                            <button
                              type="button"
                              onClick={() => clear(day.key, meal.key)}
                              disabled={busySlot === key}
                              className="text-xs font-medium text-slate-body hover:text-brand disabled:opacity-50"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {!loading && recipes.length === 0 && (
          <p className="mt-6 text-sm text-slate-body">
            Save a recipe first, then assign it to breakfast, lunch, dinner, or dessert.{" "}
            <Link href="/add-recipe" className="font-semibold text-brand hover:underline">
              Add a recipe
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
