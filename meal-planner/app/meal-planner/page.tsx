"use client";

import Link from "next/link";
import { useState } from "react";

type Recipe = { id: string; title: string; image: string };

const RECIPES: Recipe[] = [
  { id: "salmon", title: "Lemony Herb Salmon", image: "/assets/recipe-salmon.jpg" },
  {
    id: "caprese",
    title: "Heirloom Tomato Caprese",
    image: "/assets/recipe-caprese.jpg",
  },
  {
    id: "lentil",
    title: "Slow-Simmered Lentil Stew",
    image: "/assets/recipe-lentil.jpg",
  },
  {
    id: "pancakes",
    title: "Weekend Buttermilk Pancakes",
    image: "/assets/recipe-pancakes.jpg",
  },
  {
    id: "chicken",
    title: "Charred Pepper Chicken",
    image: "/assets/recipe-chicken.jpg",
  },
  {
    id: "focaccia",
    title: "Rosemary Sea-Salt Focaccia",
    image: "/assets/recipe-focaccia.jpg",
  },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const FULL_DAYS: Record<(typeof DAYS)[number], string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

export default function MealPlanner() {
  const [assignments, setAssignments] = useState<(string | null)[]>([
    "salmon",
    null,
    "chicken",
    null,
    "lentil",
    "pancakes",
    null,
  ]);
  const [openPicker, setOpenPicker] = useState<number | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  function assign(dayIdx: number, recipeId: string) {
    setAssignments((prev) => prev.map((v, i) => (i === dayIdx ? recipeId : v)));
    setOpenPicker(null);
  }

  function clear(dayIdx: number) {
    setAssignments((prev) => prev.map((v, i) => (i === dayIdx ? null : v)));
  }

  function generateReport() {
    setReportLoading(true);
    setTimeout(() => setReportLoading(false), 3200);
  }

  const plannedCount = assignments.filter(Boolean).length;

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

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
        >
          <span aria-hidden="true">←</span> Back to vault
        </Link>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Weekly meal planner
            </h1>
            <p className="mt-2 text-sm text-slate-body">
              {plannedCount} of 7 days planned · assign a meal to each day.
            </p>
          </div>
          <button
            type="button"
            onClick={generateReport}
            disabled={reportLoading}
            className="flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background:
                "linear-gradient(135deg, var(--brand), var(--brand-deep))",
            }}
          >
            <span aria-hidden="true">{reportLoading ? "⏳" : "✨"}</span>
            {reportLoading ? "Generating…" : "Generate Nutrition Report"}
          </button>
        </div>

        {reportLoading && (
          <div className="prism mb-6 flex items-center gap-3 rounded-2xl px-4 py-4">
            <span
              className="size-5 shrink-0 rounded-full border-2 border-brand/30 border-t-brand animate-spin"
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-ink">
              Compiling your weekly nutrition report…
            </span>
          </div>
        )}

        <div className="space-y-4">
          {DAYS.map((day, i) => {
            const recipeId = assignments[i];
            const recipe = recipeId
              ? RECIPES.find((r) => r.id === recipeId)
              : null;
            return (
              <section key={day} className="prism rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl bg-brand/10 font-display text-xs font-bold text-brand">
                      {day}
                    </span>
                    <h2 className="font-display text-base font-bold tracking-tight">
                      {FULL_DAYS[day]}
                    </h2>
                  </div>
                  {recipe && (
                    <button
                      type="button"
                      onClick={() => clear(i)}
                      className="text-xs font-medium text-slate-body/70 transition-colors hover:text-brand"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="mt-4">
                  {recipe ? (
                    <div className="flex items-center gap-4 rounded-xl bg-white/50 p-3">
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        width={120}
                        height={90}
                        className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base font-semibold tracking-tight">
                          {recipe.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-body">
                          Planned for {FULL_DAYS[day].toLowerCase()}
                        </p>
                        <button
                          type="button"
                          onClick={() => setOpenPicker(i)}
                          className="mt-2 text-xs font-semibold text-brand hover:underline"
                        >
                          Swap meal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpenPicker(i === openPicker ? null : i)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand/30 bg-white/30 px-4 py-6 text-center transition-colors hover:border-brand/60 hover:bg-white/50"
                    >
                      <span
                        className="grid size-7 place-items-center rounded-full bg-brand/10 text-sm font-bold text-brand"
                        aria-hidden="true"
                      >
                        +
                      </span>
                      <span className="text-sm font-semibold text-slate-body">
                        Assign Meal
                      </span>
                    </button>
                  )}

                  {openPicker === i && (
                    <div className="prism mt-3 rounded-2xl p-3">
                      <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-body/70">
                        Choose a recipe
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {RECIPES.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => assign(i, r.id)}
                            className="flex items-center gap-2 rounded-lg border border-white/70 bg-white/60 p-2 text-left transition-colors hover:bg-white/80"
                          >
                            <img
                              src={r.image}
                              alt={r.title}
                              width={40}
                              height={40}
                              className="size-10 shrink-0 rounded-md object-cover"
                            />
                            <span className="line-clamp-2 text-xs font-medium">
                              {r.title}
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenPicker(null)}
                        className="mt-2 w-full rounded-lg py-2 text-xs font-medium text-slate-body hover:text-brand"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
