"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Tab = "url" | "upload" | "manual";

const TABS: { id: Tab; label: string }[] = [
  { id: "url", label: "Paste URL" },
  { id: "upload", label: "Upload Image" },
  { id: "manual", label: "Manual Text" },
];

export default function AddRecipe() {
  const [tab, setTab] = useState<Tab>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 3200);
    return () => clearTimeout(t);
  }, [loading]);

  function startParsing() {
    setLoading(true);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) setFileName(f.name);
  }

  const canParse =
    (tab === "url" && url.trim().length > 0) ||
    (tab === "manual" && text.trim().length > 0) ||
    (tab === "upload" && fileName !== null);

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

      <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
        >
          <span aria-hidden="true">←</span> Back to vault
        </Link>

        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Add a recipe
          </h1>
          <p className="mt-2 text-sm text-slate-body">
            Paste a link, snap a cookbook page, or write it out — we&apos;ll do
            the rest.
          </p>
        </div>

        <div className="prism rounded-2xl p-2 sm:p-3">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/50 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-pressed={tab === t.id}
                className={
                  "rounded-lg px-3 py-2 text-sm font-semibold transition-colors " +
                  (tab === t.id
                    ? "bg-brand text-primary-foreground shadow-sm"
                    : "text-slate-body hover:bg-white/70")
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6">
            {tab === "url" && (
              <div className="space-y-4">
                <label
                  htmlFor="recipe-url"
                  className="block text-sm font-semibold text-ink"
                >
                  Recipe link
                </label>
                <input
                  id="recipe-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://cooking.nytimes.com/recipes/… or a TikTok link"
                  className="w-full rounded-xl border border-white/70 bg-white/60 px-4 py-3 text-base outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80"
                />
                <p className="text-xs text-slate-body">
                  Works with most recipe sites, TikTok, Instagram, and more.
                </p>
                <button
                  type="button"
                  onClick={startParsing}
                  disabled={!canParse || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--brand), var(--brand-deep))",
                  }}
                >
                  <span aria-hidden="true">✨</span> Parse Recipe with AI
                </button>
              </div>
            )}

            {tab === "upload" && (
              <div className="space-y-4">
                <label
                  htmlFor="recipe-file"
                  className="block text-sm font-semibold text-ink"
                >
                  Cookbook photo
                </label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={onDrop}
                  className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-brand/30 bg-white/40 px-6 py-12 text-center transition-colors hover:border-brand/60 hover:bg-white/60"
                >
                  <span
                    className="grid size-12 place-items-center rounded-full bg-brand/10 text-2xl text-brand"
                    aria-hidden="true"
                  >
                    📷
                  </span>
                  <span className="text-sm font-semibold text-ink">
                    {fileName ?? "Drag & drop cookbook photos"}
                  </span>
                  <span className="text-xs text-slate-body">
                    or click to browse · JPG, PNG, HEIC up to 10MB
                  </span>
                  <input
                    ref={fileInputRef}
                    id="recipe-file"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setFileName(f.name);
                    }}
                  />
                </button>
                <button
                  type="button"
                  onClick={startParsing}
                  disabled={!canParse || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--brand), var(--brand-deep))",
                  }}
                >
                  <span aria-hidden="true">✨</span> Parse Recipe with AI
                </button>
              </div>
            )}

            {tab === "manual" && (
              <div className="space-y-4">
                <label
                  htmlFor="recipe-text"
                  className="block text-sm font-semibold text-ink"
                >
                  Write or paste the recipe
                </label>
                <textarea
                  id="recipe-text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={8}
                  placeholder="Title, ingredients, steps — whatever you've got. We'll tidy it up."
                  className="w-full resize-y rounded-xl border border-white/70 bg-white/60 px-4 py-3 text-base outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80"
                />
                <button
                  type="button"
                  onClick={startParsing}
                  disabled={!canParse || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--brand), var(--brand-deep))",
                  }}
                >
                  <span aria-hidden="true">✨</span> Parse Recipe with AI
                </button>
              </div>
            )}

            <div className="mt-6 rounded-xl border border-white/60 bg-white/40 px-4 py-5">
              {loading ? (
                <div className="flex items-center gap-3" role="status">
                  <span
                    className="size-5 shrink-0 rounded-full border-2 border-brand/30 border-t-brand animate-spin"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-ink">
                    AI is extracting your recipe…
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-3 opacity-60">
                  <span
                    className="size-5 shrink-0 rounded-full border-2 border-slate-body/30 border-t-slate-body/60"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-slate-body">
                    AI is extracting your recipe…
                  </span>
                </div>
              )}
              <p className="mt-2 pl-8 text-xs text-slate-body">
                {loading
                  ? "Hang tight — pulling the title, ingredients, steps, and prep time."
                  : "Press Parse Recipe with AI to start extraction."}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-body">
          Recipes are saved to your family vault and can be filtered by who&apos;s
          eating.
        </p>
      </main>
    </div>
  );
}
