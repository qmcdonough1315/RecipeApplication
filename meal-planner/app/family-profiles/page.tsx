import Link from "next/link";

type Profile = {
  id: string;
  name: string;
  initials: string;
  accent: "sky" | "violet" | "rose" | "brand";
  restrictions: string[];
  likes: string[];
  dislikes: string[];
};

const PROFILES: Profile[] = [
  {
    id: "maya",
    name: "Maya",
    initials: "Ma",
    accent: "sky",
    restrictions: ["Gluten-free"],
    likes: ["Salmon", "Berries", "Avocado"],
    dislikes: ["Mushrooms", "Olives"],
  },
  {
    id: "leo",
    name: "Leo",
    initials: "Le",
    accent: "violet",
    restrictions: ["Lactose intolerant"],
    likes: ["Chicken", "Rice", "Peppers"],
    dislikes: ["Cilantro"],
  },
  {
    id: "rosa",
    name: "Grandma Rosa",
    initials: "GR",
    accent: "rose",
    restrictions: ["Low-sodium"],
    likes: ["Lentils", "Rosemary", "Focaccia"],
    dislikes: ["Spice"],
  },
  {
    id: "theo",
    name: "Theo",
    initials: "Th",
    accent: "brand",
    restrictions: ["Nut allergy"],
    likes: ["Pancakes", "Maple", "Berries"],
    dislikes: ["Brussels sprouts"],
  },
];

const ACCENT_RING: Record<Profile["accent"], string> = {
  sky: "bg-aurora-sky/15 text-aurora-sky ring-aurora-sky/30",
  violet: "bg-aurora-violet/15 text-aurora-violet ring-aurora-violet/30",
  rose: "bg-aurora-rose/25 text-ink ring-aurora-rose/40",
  brand: "bg-brand/10 text-brand ring-brand/30",
};

export default function FamilyProfiles() {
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
              {PROFILES.length} members · dietary notes, likes, and dislikes for{" "}
              every plate.
            </p>
          </div>
          <button
            type="button"
            className="flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
            style={{
              background:
                "linear-gradient(135deg, var(--brand), var(--brand-deep))",
            }}
          >
            <span aria-hidden="true">+</span> Add Family Member
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PROFILES.map((p) => (
            <article key={p.id} className="prism flex flex-col rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      "grid size-11 place-items-center rounded-full font-display text-sm font-bold ring-1 " +
                      ACCENT_RING[p.accent]
                    }
                    aria-hidden="true"
                  >
                    {p.initials}
                  </span>
                  <h2 className="font-display text-xl font-bold tracking-tight">
                    {p.name}
                  </h2>
                </div>
                <button
                  type="button"
                  className="rounded-lg border border-white/70 bg-white/60 px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-white/80"
                  aria-label={`Edit ${p.name}'s profile`}
                >
                  Edit
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <ProfileSection
                  label="Dietary Restrictions"
                  tone="alert"
                  items={p.restrictions}
                />
                <ProfileSection label="Likes" tone="like" items={p.likes} />
                <ProfileSection
                  label="Dislikes"
                  tone="muted"
                  items={p.dislikes}
                />
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

type Tone = "alert" | "like" | "muted";

const TONE: Record<Tone, string> = {
  alert: "bg-red-50 text-red-700 ring-1 ring-red-200",
  like: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  muted: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

const TONE_LABEL: Record<Tone, string> = {
  alert: "text-red-600",
  like: "text-emerald-600",
  muted: "text-slate-500",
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
      <p
        className={
          "text-[11px] font-semibold uppercase tracking-wider " +
          TONE_LABEL[tone]
        }
      >
        {label}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <span className="text-xs text-slate-body/60">—</span>
        ) : (
          items.map((item) => (
            <span
              key={item}
              className={
                "rounded-full px-2.5 py-1 text-xs font-medium " + TONE[tone]
              }
            >
              {item}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
