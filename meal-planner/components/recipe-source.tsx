function httpUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function sourceLabel(source: string | null, href: string | null) {
  if (source && !httpUrl(source)) return source;
  if (!href) return source;
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return source;
  }
}

export function RecipeSource({
  source,
  sourceUrl,
  className = "",
}: {
  source: string | null;
  sourceUrl: string | null;
  className?: string;
}) {
  const href = httpUrl(sourceUrl) ?? httpUrl(source);
  const label = sourceLabel(source, href);
  if (!label) return null;

  const badge =
    "inline-flex max-w-full truncate rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-slate-body " +
    className;

  if (!href) {
    return <span className={badge}>Source · {label}</span>;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`${badge} hover:text-brand`}
    >
      Source · {label}
    </a>
  );
}
