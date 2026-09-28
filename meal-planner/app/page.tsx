"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Recipe = {
  id: string;
  title: string;
  blurb: string;
  image: string;
  rating: 1 | 2 | 3 | 4 | 5;
  prepMinutes: number;
  members: string[];
};

const FAMILY_MEMBERS = ["Maya", "Leo", "Grandma Rosa", "Theo"] as const;

const RECIPES: Recipe[] = [
  {
    id: "salmon",
    title: "Lemony Herb Salmon",
    blurb: "Crisp skin, charred lemon, thyme butter.",
    image: "/assets/recipe-salmon.jpg",
    rating: 4,
    prepMinutes: 25,
    members: ["Maya", "Leo"],
  },
  {
    id: "caprese",
    title: "Heirloom Tomato Caprese",
    blurb: "Creamy burrata, basil, cold-pressed olive oil.",
    image: "/assets/recipe-caprese.jpg",
    rating: 5,
    prepMinutes: 10,
    members: ["Maya"],
  },
  {
    id: "lentil",
    title: "Slow-Simmered Lentil Stew",
    blurb: "Smoked paprika, root veg, a swirl of cream.",
    image: "/assets/recipe-lentil.jpg",
    rating: 3,
    prepMinutes: 40,
    members: ["Leo", "Grandma Rosa"],
  },
  {
    id: "pancakes",
    title: "Weekend Buttermilk Pancakes",
    blurb: "Cloud-soft, wild berry compote, real maple.",
    image: "/assets/recipe-pancakes.jpg",
    rating: 4,
    prepMinutes: 15,
    members: ["Maya", "Theo"],
  },
  {
    id: "chicken",
    title: "Charred Pepper Chicken",
    blurb: "Lime-garlic glaze, blistered peppers, cilantro.",
    image: "/assets/recipe-chicken.jpg",
    rating: 5,
    prepMinutes: 30,
    members: ["Leo"],
  },
  {
    id: "focaccia",
    title: "Rosemary Sea-Salt Focaccia",
    blurb: "Olive-oil dimples, flaky salt, crisp crust.",
    image: "/assets/recipe-focaccia.jpg",
    rating: 4,
    prepMinutes: 55,
    members: ["Grandma Rosa", "Theo"],
  },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <span
      className="flex items-center gap-0.5 text-sm"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={i < rating ? "text-star" : "text-star-empty"}
        >
          ★
        </span>
      ))}
    </span>
  );
}

export default function RecipeVault() {
  const [query, setQuery] = useState("");
  const [membersOpen, setMembersOpen] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(
    new Set(["Maya", "Leo"]),
  );

  const visibleRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECIPES.filter((r) => {
      const matchesQuery =
        q === "" ||
        r.title.toLowerCase().includes(q) ||
        r.blurb.toLowerCase().includes(q);
      const matchesMembers =
        selectedMembers.size === 0 ||
        r.members.some((m) => selectedMembers.has(m));
      return matchesQuery && matchesMembers;
    });
  }, [query, selectedMembers]);

  function toggleMember(name: string) {
    setSelectedMembers((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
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
                {RECIPES.length} plates curated
              </p>
            </div>
          </div>

          <div className="relative order-3 min-w-0 flex-1 sm:order-2 sm:mx-4">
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
              placeholder="Search recipes, ingredients or tags…"
              className="w-full rounded-xl border border-white/70 bg-white/60 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80"
            />
          </div>

          <div className="relative order-2 shrink-0 sm:order-3">
            <button
              type="button"
              onClick={() => setMembersOpen((v) => !v)}
              aria-expanded={membersOpen}
              aria-haspopup="true"
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/60 px-3.5 py-2.5 text-sm font-medium text-brand hover:bg-white/80"
            >
              <span className="flex items-center gap-2">
                <span aria-hidden="true">🍽</span> Who is eating?
              </span>
              <span className="text-xs text-slate-body/60" aria-hidden="true">
                ▾
              </span>
            </button>
            {membersOpen && (
              <div className="prism absolute right-0 top-[calc(100%+10px)] z-30 w-56 rounded-2xl p-3">
                <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-body/70">
                  Family members
                </p>
                <div className="space-y-1">
                  {FAMILY_MEMBERS.map((name) => (
                    <label
                      key={name}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/70"
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-brand"
                        checked={selectedMembers.has(name)}
                        onChange={() => toggleMember(name)}
                      />
                      <span className="text-sm">{name}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-2 border-t border-white/70 pt-2">
                  <button
                    type="button"
                    onClick={() => setMembersOpen(false)}
                    className="w-full rounded-lg bg-brand py-2 text-sm font-semibold text-primary-foreground hover:bg-brand/90"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Tonight&apos;s picks
            </h1>
            <p className="mt-1 text-sm text-slate-body">
              {visibleRecipes.length} of {RECIPES.length} recipes ·{" "}
              {selectedMembers.size === 0
                ? "everyone"
                : `${selectedMembers.size} eating`}
            </p>
          </div>
          <span className="hidden rounded-full bg-white/60 px-3 py-1 text-xs font-medium text-slate-body sm:inline">
            Updated today
          </span>
        </div>

        {visibleRecipes.length === 0 ? (
          <div className="prism rounded-2xl px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              No recipes match
            </p>
            <p className="mt-1 text-sm text-slate-body">
              Try a different search or widen who&apos;s eating.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {visibleRecipes.map((r) => (
              <article
                key={r.id}
                className="prism group overflow-hidden rounded-2xl"
              >
                <img
                  src={r.image}
                  alt={r.title}
                  width={1024}
                  height={768}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                      Prep {r.prepMinutes} min
                    </span>
                    <StarRating rating={r.rating} />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold tracking-tight">
                    {r.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-body">{r.blurb}</p>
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

      <Link
        href="/add-recipe"
        className="prism fixed bottom-6 right-6 z-20 flex items-center gap-2 rounded-full px-5 py-3.5 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
        style={{
          background:
            "linear-gradient(135deg, var(--brand), var(--brand-deep))",
        }}
      >
        <span className="text-base leading-none" aria-hidden="true">
          +
        </span>{" "}
        Add Recipe
      </Link>
    </div>
  );
}
