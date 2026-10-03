"use client";

import { listRecipes, type LibraryRecipe } from "@/app/recipes/actions";
import { RecipeSource } from "@/components/recipe-source";
import { matchesRecipeQuery } from "@/lib/recipe-search";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export default function RecipeVault() {
  const [recipes, setRecipes] = useState<LibraryRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;

    listRecipes().then((result) => {
      if (!active) return;
      setRecipes(result.recipes);
      setError(result.error ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const visibleRecipes = useMemo(
    () => recipes.filter((recipe) => matchesRecipeQuery(recipe, query)),
    [query, recipes],
  );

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

      <header className="relative z-10 sticky top-0 px-4 pt-4 sm:px-6">
        <div className="prism flex flex-col gap-4 rounded-2xl px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-brand/10 font-display text-lg font-bold text-brand">
              R
            </div>
            <div className="leading-tight">
              <p className="font-display text-[15px] font-bold tracking-tight">
                Recipe Vault
              </p>
              <p className="text-[11px] text-slate-body/80">
                {loading ? "Loading…" : `${recipes.length} saved`}
              </p>
            </div>
          </div>

          <div className="relative min-w-0 flex-1 sm:mx-4">
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-body/50"
              aria-hidden="true"
            >
              ⌕
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles or ingredients, like eggplant…"
              className="w-full rounded-xl border border-white/70 bg-white/60 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80"
            />
          </div>

          <Link
            href="/add-recipe"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
            style={{
              background: "linear-gradient(135deg, var(--brand), var(--brand-deep))",
            }}
          >
            <span aria-hidden="true">+</span> Add Recipe
          </Link>
        </div>
      </header>

      <main className="relative z-10 px-4 py-8 sm:px-6">
        <div className="mb-5">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-body">
            {loading
              ? "Loading your saved recipes…"
              : `${visibleRecipes.length} of ${recipes.length} recipes`}
          </p>
        </div>

        {error && (
          <p className="mb-4 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-slate-body" role="status">
            Loading recipes…
          </p>
        ) : visibleRecipes.length === 0 ? (
          <div className="prism rounded-2xl px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              {recipes.length === 0 ? "No saved recipes yet" : "No recipes match"}
            </p>
            <p className="mt-1 text-sm text-slate-body">
              {recipes.length === 0
                ? "Import a recipe and it will show up here."
                : "Try a different search."}
            </p>
            {recipes.length === 0 && (
              <Link
                href="/add-recipe"
                className="mt-4 inline-flex text-sm font-semibold text-brand hover:underline"
              >
                Add a recipe
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className="prism flex flex-col overflow-hidden rounded-2xl transition hover:brightness-105"
              >
                {recipe.imageUrl && (
                  <Link href={`/recipes/${recipe.id}`}>
                    <img
                      src={recipe.imageUrl}
                      alt=""
                      className="h-44 w-full object-cover"
                    />
                  </Link>
                )}
                <div className="flex flex-1 flex-col p-5">
                <Link href={`/recipes/${recipe.id}`}>
                  <h2 className="font-display text-lg font-bold tracking-tight hover:text-brand">
                    {recipe.title}
                  </h2>
                </Link>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                    Prep · {recipe.prepTime}
                  </span>
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                    Cook · {recipe.cookTime}
                  </span>
                  <span className="rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-slate-body">
                    Servings · {recipe.servings}
                  </span>
                  <RecipeSource source={recipe.source} sourceUrl={recipe.sourceUrl} />
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-slate-body">
                  {recipe.preview || "Open for ingredients and steps."}
                </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <div className="fixed bottom-6 left-6 z-20 flex flex-col items-start gap-2">
        <Link
          href="/meal-planner"
          className="prism flex items-center gap-2 rounded-full px-4 py-3 font-display text-xs font-semibold text-brand shadow-lg transition hover:brightness-105"
        >
          <span aria-hidden="true">🗓</span> Planner
        </Link>
        <Link
          href="/family-profiles"
          className="prism flex items-center gap-2 rounded-full px-4 py-3 font-display text-xs font-semibold text-brand shadow-lg transition hover:brightness-105"
        >
          <span aria-hidden="true">👨‍👩‍👧</span> Family
        </Link>
      </div>
    </div>
  );
}
