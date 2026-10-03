"use client";

import { saveMealPlan } from "@/app/meal-planner/actions";
import { deleteRecipe, setRecipePhoto, type RecipeRecord } from "@/app/recipes/actions";
import { RecipeSource } from "@/components/recipe-source";
import { Toaster } from "@/components/ui/sonner";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const DAYS = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
] as const;

const MEALS = [
  ["breakfast", "Breakfast"],
  ["lunch", "Lunch"],
  ["dinner", "Dinner"],
  ["dessert", "Dessert"],
] as const;

export function RecipeDetail({ recipe }: { recipe: RecipeRecord }) {
  const router = useRouter();
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [day, setDay] = useState<(typeof DAYS)[number][0]>("monday");
  const [meal, setMeal] = useState<(typeof MEALS)[number][0]>("dinner");
  const [savingPlan, setSavingPlan] = useState(false);
  const [planNote, setPlanNote] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState(recipe.imageUrl);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  function toggleIngredient(index: number) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);

    const result = await deleteRecipe(recipe.id);
    if (result.error) {
      setError(result.error);
      setDeleting(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function addToPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPlan(true);
    setError(null);

    const result = await saveMealPlan({
      dayOfWeek: day,
      mealType: meal,
      recipeId: recipe.id,
    });

    if (result.error) {
      setError(result.error);
      toast.error(result.error);
      setSavingPlan(false);
      return;
    }

    const dayLabel = DAYS.find(([value]) => value === day)?.[1] ?? day;
    const mealLabel = MEALS.find(([value]) => value === meal)?.[1] ?? meal;
    const message = `Added to ${dayLabel} ${mealLabel}`;
    setPlanNote(message);
    toast.success(message);
    setPlanOpen(false);
    setSavingPlan(false);
  }

  async function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    setError(null);
    const form = new FormData();
    form.set("recipeId", recipe.id);
    form.set("photo", file);
    const result = await setRecipePhoto(form);
    if (result.error || !result.imageUrl) {
      const message = result.error ?? "Could not save that photo.";
      setError(message);
      toast.error(message);
      setUploadingPhoto(false);
      return;
    }

    setImageUrl(result.imageUrl);
    toast.success(imageUrl ? "Recipe photo updated." : "Finished dish photo added.");
    setUploadingPhoto(false);
  }

  return (
    <div className="min-h-screen w-full bg-ice text-ink antialiased">
      <Toaster />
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

      <main className="relative z-10 mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
        >
          <span aria-hidden="true">←</span> Back to Overview
        </Link>

        <header className="prism overflow-hidden rounded-2xl">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={recipe.title}
              className="aspect-[16/9] w-full object-cover"
            />
          )}
          <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {recipe.title}
              </h1>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  Prep · {recipe.prepTime}
                </span>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  Cook · {recipe.cookTime}
                </span>
                <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-body">
                  Servings · {recipe.servings}
                </span>
                <RecipeSource source={recipe.source} sourceUrl={recipe.sourceUrl} />
              </div>
              {planNote && (
                <p className="mt-3 text-sm font-medium text-brand" role="status">
                  {planNote}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-ink transition hover:bg-white">
                {uploadingPhoto ? "Uploading…" : imageUrl ? "Change photo" : "Add finished dish photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
                  className="sr-only"
                  disabled={uploadingPhoto}
                  onChange={onPhoto}
                />
              </label>
              <button
                type="button"
                onClick={() => setPlanOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-brand/90"
              >
                Add to Meal Plan
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {deleting ? "Deleting…" : "Delete Recipe"}
              </button>
            </div>
          </div>
          {planOpen && (
            <form onSubmit={addToPlan} className="mt-6 rounded-xl bg-white/50 p-4">
              <p className="font-display text-sm font-semibold">Add to the weekly plan</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <label className="text-xs font-medium text-slate-body">
                  Day
                  <select
                    value={day}
                    onChange={(event) => setDay(event.target.value as (typeof DAYS)[number][0])}
                    className="mt-1 w-full rounded-lg border border-white/70 bg-white/80 px-3 py-2 text-sm text-ink"
                  >
                    {DAYS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-slate-body">
                  Meal
                  <select
                    value={meal}
                    onChange={(event) => setMeal(event.target.value as (typeof MEALS)[number][0])}
                    className="mt-1 w-full rounded-lg border border-white/70 bg-white/80 px-3 py-2 text-sm text-ink"
                  >
                    {MEALS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    {savingPlan ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-body hover:text-brand"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}
          {error && (
            <p className="mt-4 text-sm font-medium text-red-700" role="alert">
              {error}
            </p>
          )}
          </div>
        </header>

        <section className="prism mt-6 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold tracking-tight">Ingredients</h2>
          {recipe.ingredients.length === 0 ? (
            <p className="mt-3 text-sm text-slate-body">No ingredients saved.</p>
          ) : (
            <ul className="mt-4 space-y-1">
              {recipe.ingredients.map((ingredient, index) => {
                const isChecked = checked.has(index);
                return (
                  <li key={`${ingredient}-${index}`}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 hover:bg-white/60">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleIngredient(index)}
                        className="mt-1 size-4 accent-brand"
                      />
                      <span
                        className={
                          isChecked ? "text-slate-body line-through" : "text-ink leading-relaxed"
                        }
                      >
                        {ingredient}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="prism mt-6 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold tracking-tight">Instructions</h2>
          {recipe.instructions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-body">No steps saved.</p>
          ) : (
            <ol className="mt-6 space-y-6">
              {recipe.instructions.map((step, index) => (
                <li key={`${index}-${step.slice(0, 24)}`} className="flex gap-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/10 font-display text-sm font-bold text-brand">
                    {index + 1}
                  </span>
                  <div className="pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                      Step {index + 1}
                    </p>
                    <p className="mt-1 text-base leading-relaxed text-ink">{step}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    </div>
  );
}
