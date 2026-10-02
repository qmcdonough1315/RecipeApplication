"use client";

import { saveRecipe as persistRecipe } from "@/app/add-recipe/actions";
import { Toaster } from "@/components/ui/sonner";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";

type Tab = "url" | "upload" | "manual";

type ParsedRecipe = {
  title: string;
  ingredients: string[];
  instructions: string[];
  prepTime: string | number;
  servings: string | number;
  source?: string;
  sourceUrl?: string;
};

const TABS: { id: Tab; label: string }[] = [
  { id: "url", label: "Paste URL" },
  { id: "upload", label: "Upload Photo" },
  { id: "manual", label: "Manual Text" },
];

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const fieldClass =
  "w-full rounded-xl border border-white/70 bg-white/60 px-4 py-3 text-base outline-none placeholder:text-slate-body/50 focus:border-brand/40 focus:bg-white/80";

export default function AddRecipe() {
  const [tab, setTab] = useState<Tab>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [title, setTitle] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [instructions, setInstructions] = useState("");
  const [prepTime, setPrepTime] = useState("");
  const [servings, setServings] = useState("");
  const [source, setSource] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canImportUrl = url.trim().length > 0;
  const canParseText = text.trim().length > 0;

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) choosePhoto(file);
  }

  function choosePhoto(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Choose a photo of a recipe card or cookbook page.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("Photo must be 8MB or smaller.");
      return;
    }
    setError(null);
    setPhoto(file);
  }

  async function importRecipe() {
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/parse-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data: ParsedRecipe | { error?: string } = await response.json();

      if (!response.ok || !("title" in data)) {
        const message =
          "error" in data && data.error
            ? data.error
            : "Could not import that recipe.";
        throw new Error(message);
      }

      fillReview(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not import that recipe.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function parsePhoto() {
    if (!photo) return;
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const form = new FormData();
      form.append("image", photo);
      const response = await fetch("/api/parse-recipe", {
        method: "POST",
        body: form,
      });
      const data: ParsedRecipe | { error?: string } = await response.json();

      if (!response.ok || !("title" in data)) {
        const message =
          "error" in data && data.error
            ? data.error
            : "Could not read that photo.";
        throw new Error(message);
      }

      fillReview(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not read that photo.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function parseManualText() {
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/parse-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data: ParsedRecipe | { error?: string } = await response.json();

      if (!response.ok || !("title" in data)) {
        const message =
          "error" in data && data.error
            ? data.error
            : "Could not parse that recipe.";
        throw new Error(message);
      }

      fillReview(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not parse that recipe.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  function fillReview(recipe: ParsedRecipe) {
    setTitle(recipe.title);
    setIngredients(recipe.ingredients.join("\n"));
    setInstructions(recipe.instructions.join("\n"));
    setPrepTime(recipe.prepTime == null ? "" : String(recipe.prepTime));
    setServings(recipe.servings == null ? "" : String(recipe.servings));
    setSource(recipe.source ?? "");
    if (recipe.sourceUrl) setUrl(recipe.sourceUrl);
    setReviewing(true);
  }

  async function onSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const result = await persistRecipe({
        title,
        ingredients: linesFrom(ingredients),
        instructions: linesFrom(instructions),
        source,
        sourceUrl: url,
        prepTime,
        servings,
      });

      if (result.error) {
        throw new Error(result.error);
      }

      setSaved(true);
      toast.success("Recipe saved to your vault.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save the recipe.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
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

      <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
          >
            <span aria-hidden="true">←</span> Back to vault
          </Link>
          <Link
            href="/recipes"
            className="text-sm font-semibold text-brand transition-colors hover:underline"
          >
            View recipes
          </Link>
        </div>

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
                  className={fieldClass}
                />
                <p className="text-xs text-slate-body">
                  Works with most recipe sites, TikTok, Instagram, and more.
                </p>
                <PrimaryButton
                  onClick={importRecipe}
                  disabled={!canImportUrl || loading || saving}
                >
                  {loading ? "Importing…" : "Import Recipe"}
                </PrimaryButton>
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
                    {photo?.name ?? "Upload Photo of Recipe"}
                  </span>
                  <span className="text-xs text-slate-body">
                    or click to browse · JPG, PNG, WEBP, HEIC up to 8MB
                  </span>
                  <input
                    ref={fileInputRef}
                    id="recipe-file"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) choosePhoto(file);
                    }}
                  />
                </button>
                <PrimaryButton
                  onClick={parsePhoto}
                  disabled={!photo || loading || saving}
                >
                  {loading ? "Reading photo…" : "Upload Photo of Recipe"}
                </PrimaryButton>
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
                  className={`${fieldClass} resize-y`}
                />
                <PrimaryButton
                  onClick={parseManualText}
                  disabled={!canParseText || loading || saving}
                >
                  {loading ? "Parsing…" : "Parse Recipe with AI"}
                </PrimaryButton>
              </div>
            )}

            <div className="mt-6 rounded-xl border border-white/60 bg-white/40 px-4 py-5">
              {loading ? (
                <div className="flex items-center gap-3" role="status">
                  <span
                    className="size-5 shrink-0 animate-spin rounded-full border-2 border-brand/30 border-t-brand"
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
                  : "Press Import Recipe to start extraction."}
              </p>
            </div>

            {error && (
              <p className="mt-4 text-sm font-medium text-red-700" role="alert">
                {error}
              </p>
            )}

            {reviewing && (
              <form onSubmit={onSave} className="mt-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">Review recipe</h2>
                  <p className="mt-1 text-xs text-slate-body">
                    Edit anything that looks off, then save it to your vault.
                  </p>
                </div>

                <Field label="Title" htmlFor="recipe-title">
                  <input
                    id="recipe-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className={fieldClass}
                  />
                </Field>

                <Field label="Ingredients" htmlFor="recipe-ingredients">
                  <textarea
                    id="recipe-ingredients"
                    value={ingredients}
                    onChange={(e) => setIngredients(e.target.value)}
                    rows={6}
                    className={`${fieldClass} resize-y`}
                  />
                  <p className="text-xs text-slate-body">One ingredient per line.</p>
                </Field>

                <Field label="Instructions" htmlFor="recipe-instructions">
                  <textarea
                    id="recipe-instructions"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    rows={6}
                    className={`${fieldClass} resize-y`}
                  />
                  <p className="text-xs text-slate-body">One step per line.</p>
                </Field>

                <Field label="Source" htmlFor="recipe-source">
                  <input
                    id="recipe-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="New York Times Cooking, a cookbook, or a site name"
                    className={fieldClass}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Prep Time" htmlFor="recipe-prep-time">
                    <input
                      id="recipe-prep-time"
                      value={prepTime}
                      onChange={(e) => setPrepTime(e.target.value)}
                      className={fieldClass}
                    />
                  </Field>
                  <Field label="Servings" htmlFor="recipe-servings">
                    <input
                      id="recipe-servings"
                      value={servings}
                      onChange={(e) => setServings(e.target.value)}
                      className={fieldClass}
                    />
                  </Field>
                </div>

                <PrimaryButton type="submit" disabled={saving || loading || title.trim().length === 0}>
                  {saving ? "Saving…" : "Save Recipe"}
                </PrimaryButton>

                {saved && (
                  <p className="text-sm font-medium text-brand" role="status">
                    Recipe saved to your vault.
                  </p>
                )}
              </form>
            )}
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

function linesFrom(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

function PrimaryButton({
  children,
  disabled,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: "linear-gradient(135deg, var(--brand), var(--brand-deep))",
      }}
    >
      <span aria-hidden="true">✨</span> {children}
    </button>
  );
}
