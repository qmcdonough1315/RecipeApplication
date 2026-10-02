"use client";

import {
  deleteFamilyMember,
  listFamilyMembers,
  saveFamilyMember,
  type FamilyMember,
} from "@/app/family-profiles/actions";
import Link from "next/link";
import { useEffect, useState } from "react";

const ACCENTS = [
  "bg-aurora-sky/15 text-aurora-sky ring-aurora-sky/30",
  "bg-aurora-violet/15 text-aurora-violet ring-aurora-violet/30",
  "bg-aurora-rose/25 text-ink ring-aurora-rose/40",
  "bg-brand/10 text-brand ring-brand/30",
];

type Draft = {
  id?: string;
  name: string;
  preferences: string;
  allergies: string;
};

const EMPTY_DRAFT: Draft = { name: "", preferences: "", allergies: "" };

export default function FamilyProfiles() {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listFamilyMembers().then((result) => {
      if (!active) return;
      setMembers(result.members);
      setError(result.error ?? null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  function startEdit(member: FamilyMember) {
    setDraft({
      id: member.id,
      name: member.name,
      preferences: member.preferences.join("\n"),
      allergies: member.allergies.join("\n"),
    });
    setError(null);
  }

  async function onSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError(null);

    const result = await saveFamilyMember({
      id: draft.id,
      name: draft.name,
      preferences: linesFrom(draft.preferences),
      allergies: linesFrom(draft.allergies),
    });

    if (result.error || !result.member) {
      setError(result.error ?? "Could not save that family member.");
      setSaving(false);
      return;
    }

    setMembers((current) => {
      const exists = current.some((member) => member.id === result.member!.id);
      if (!exists) return [...current, result.member!];
      return current.map((member) => (member.id === result.member!.id ? result.member! : member));
    });
    setDraft(null);
    setSaving(false);
  }

  async function onDelete(member: FamilyMember) {
    const confirmed = window.confirm(`Delete ${member.name} from the family?`);
    if (!confirmed) return;

    setDeletingId(member.id);
    setError(null);
    const result = await deleteFamilyMember(member.id);
    if (result.error) {
      setError(result.error);
      setDeletingId(null);
      return;
    }

    setMembers((current) => current.filter((item) => item.id !== member.id));
    if (draft?.id === member.id) setDraft(null);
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

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-body transition-colors hover:text-brand"
        >
          <span aria-hidden="true">←</span> Back to vault
        </Link>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Family profiles
            </h1>
            <p className="mt-2 text-sm text-slate-body">
              {loading ? "Loading members…" : `${members.length} members · dietary preferences and allergies.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft(EMPTY_DRAFT);
              setError(null);
            }}
            className="flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
            style={{
              background: "linear-gradient(135deg, var(--brand), var(--brand-deep))",
            }}
          >
            <span aria-hidden="true">+</span> Add Family Member
          </button>
        </div>

        {error && (
          <p className="mb-4 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        {draft && (
          <form onSubmit={onSave} className="prism mb-6 rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold">
              {draft.id ? "Edit family member" : "Add family member"}
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <label className="text-sm font-semibold">
                Name
                <input
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  required
                  className="mt-1 w-full rounded-xl border border-white/70 bg-white/60 px-3 py-2 text-base font-normal outline-none focus:border-brand/40"
                />
              </label>
              <label className="text-sm font-semibold">
                Dietary preferences
                <textarea
                  value={draft.preferences}
                  onChange={(event) => setDraft({ ...draft, preferences: event.target.value })}
                  rows={3}
                  placeholder="One preference per line"
                  className="mt-1 w-full resize-y rounded-xl border border-white/70 bg-white/60 px-3 py-2 text-base font-normal outline-none focus:border-brand/40"
                />
              </label>
              <label className="text-sm font-semibold">
                Allergies
                <textarea
                  value={draft.allergies}
                  onChange={(event) => setDraft({ ...draft, allergies: event.target.value })}
                  rows={3}
                  placeholder="One allergy per line"
                  className="mt-1 w-full resize-y rounded-xl border border-white/70 bg-white/60 px-3 py-2 text-base font-normal outline-none focus:border-brand/40"
                />
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save member"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-body hover:text-brand"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-slate-body" role="status">
            Loading family members…
          </p>
        ) : members.length === 0 ? (
          <div className="prism rounded-2xl px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold">No family members yet</p>
            <p className="mt-1 text-sm text-slate-body">Add someone to track preferences and allergies.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {members.map((member, index) => (
              <article key={member.id} className="prism flex flex-col rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        "grid size-11 place-items-center rounded-full font-display text-sm font-bold ring-1 " +
                        ACCENTS[index % ACCENTS.length]
                      }
                      aria-hidden="true"
                    >
                      {initials(member.name)}
                    </span>
                    <h2 className="font-display text-xl font-bold tracking-tight">{member.name}</h2>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(member)}
                      className="rounded-lg border border-white/70 bg-white/60 px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-white/80"
                      aria-label={`Edit ${member.name}'s profile`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(member)}
                      disabled={deletingId === member.id}
                      className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      {deletingId === member.id ? "Deleting…" : "Delete Member"}
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <ProfileSection label="Dietary preferences" tone="like" items={member.preferences} />
                  <ProfileSection label="Allergies" tone="alert" items={member.allergies} />
                </div>
              </article>
            ))}
          </div>
        )}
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

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

type Tone = "alert" | "like";

const TONE: Record<Tone, string> = {
  alert: "bg-red-50 text-red-700 ring-1 ring-red-200",
  like: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
};

const TONE_LABEL: Record<Tone, string> = {
  alert: "text-red-600",
  like: "text-emerald-600",
};

function ProfileSection({
  label,
  tone,
  items,
}: {
  label: string;
  tone: Tone;
  items: string[];
}) {
  return (
    <div>
      <p className={"text-[11px] font-semibold uppercase tracking-wider " + TONE_LABEL[tone]}>
        {label}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <span className="text-xs text-slate-body/60">—</span>
        ) : (
          items.map((item) => (
            <span key={item} className={"rounded-full px-2.5 py-1 text-xs font-medium " + TONE[tone]}>
              {item}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
