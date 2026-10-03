"use client";

import { deleteRecipe, listRecipes, type LibraryRecipe } from "@/app/recipes/actions";
import { matchesRecipeQuery } from "@/lib/recipe-search";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<LibraryRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const visibleRecipes = useMemo(
    () => recipes.filter((recipe) => matchesRecipeQuery(recipe, query)),
    [query, recipes],
  );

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

  async function handleDelete(recipeId: string) {
    setDeletingId(recipeId);
    setError(null);

    const result = await deleteRecipe(recipeId);
    if (result.error) {
      setError(result.error);
      setDeletingId(null);
      return;
    }

    setRecipes((current) => current.filter((recipe) => recipe.id !== recipeId));
    setDeletingId(null);
  }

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

      <main className="relative z-10 mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/add-recipe"
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
            >
              <span aria-hidden="true">←</span> Back to add recipe
            </Link>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Recipe library
            </h1>
            <p className="mt-2 text-sm text-slate-body">
              Everything you&apos;ve saved to the vault.
            </p>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles or ingredients, like eggplant…"
              className="mt-4 w-full rounded-xl border border-white/70 bg-white/60 px-4 py-2.5 text-sm outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80"
            />
          </div>
          <Link
            href="/add-recipe"
            className="rounded-full px-4 py-2.5 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
            style={{
              background: "linear-gradient(135deg, var(--brand), var(--brand-deep))",
            }}
          >
            Add a recipe
          </Link>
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
            <p className="font-display text-lg font-semibold">
              {recipes.length === 0 ? "No saved recipes yet" : "No recipes match"}
            </p>
            <p className="mt-1 text-sm text-slate-body">
              {recipes.length === 0
                ? "Import one and it will show up here."
                : "Try a different title or ingredient."}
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRecipes.map((recipe) => (
              <article key={recipe.id} className="prism flex flex-col overflow-hidden rounded-2xl">
                {recipe.imageUrl && (
                  <img src={recipe.imageUrl} alt="" className="h-44 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-bold tracking-tight">
                    {recipe.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleDelete(recipe.id)}
                    disabled={deletingId === recipe.id}
                    aria-label={`Delete ${recipe.title}`}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                    Prep · {recipe.prepTime}
                  </span>
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                    Cook · {recipe.cookTime}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 text-sm text-slate-body">
                  {recipe.preview || "No ingredients or steps yet."}
                </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
