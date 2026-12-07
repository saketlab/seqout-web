const JOURNAL_ALIASES: Record<string, string> = {
  "Proceedings of the National Academy of Sciences of the United States of America":
    "PNAS",
};

export function cleanJournalName(name: string): string {
  if (JOURNAL_ALIASES[name]) return JOURNAL_ALIASES[name];
  let cleaned = name;
  const colonIndex = cleaned.indexOf(": ");
  if (colonIndex !== -1) cleaned = cleaned.slice(0, colonIndex);
  const parenIndex = cleaned.indexOf("(");
  if (parenIndex !== -1) cleaned = cleaned.slice(0, parenIndex);
  return cleaned.trimEnd();
}

/** Parse recognized dates in UTC and preserve bare years. V8 extracts dates from unrecognized strings and interprets numeric years as timestamps, inventing dates that pass a NaN check. */
export function formatPubDate(value: string | number | null): string | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  if (/^\d{4}$/.test(raw)) return raw;

  if (/^\d{4}-\d{2}$/.test(raw)) {
    return new Date(`${raw}-01T00:00:00Z`).toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  return raw;
}

const ORGANISM_DISPLAY_NAMES: Record<string, string> = {
  Bacteroides_fragilis_rel: "Bacteroides fragilis",
  EBV_HHV4: "EBV (HHV-4)",
  HHV6A: "HHV-6A",
  HHV6B: "HHV-6B",
  HIV1: "HIV-1",
  HTLV1: "HTLV-1",
  InfluenzaA: "Influenza A",
  InfluenzaB: "Influenza B",
  Staph_aureus: "Staphylococcus aureus",
};

export function formatOrganismName(name: string): string {
  return ORGANISM_DISPLAY_NAMES[name] ?? name.replace(/_/g, " ");
}

export function humanize(value: number): string {
  if (value >= 1_000_000_000)
    return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (value >= 1_000_000)
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000)
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${value}`;
}

const EB = 1e18;
const PB = 1e15;
const TB = 1e12;
const GB = 1e9;
const MB = 1e6;

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, i);
  return `${val.toFixed(val < 10 ? 1 : 0)} ${units[i]}`;
}

export function formatFirstLastAuthor(authors: string | null): string | null {
  if (!authors) return null;
  const list = authors
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list[0]} ... ${list[list.length - 1]}`;
}

export function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return "";
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    ...[...upper].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

export function titleCaseCenter(name: string): string {
  return name
    .split(" ")
    .map((w) =>
      w === w.toUpperCase()
        ? w
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join(" ");
}

// leaves the rest of each word untouched so acronyms survive
export function titleCaseTerm(term: string): string {
  return term
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function humanizeBytes(value: number): string {
  if (value >= EB) return `${(value / EB).toFixed(1).replace(/\.0$/, "")} EB`;
  if (value >= PB) return `${(value / PB).toFixed(1).replace(/\.0$/, "")} PB`;
  if (value >= TB) return `${(value / TB).toFixed(1).replace(/\.0$/, "")} TB`;
  if (value >= GB) return `${(value / GB).toFixed(1).replace(/\.0$/, "")} GB`;
  if (value >= MB) return `${(value / MB).toFixed(1).replace(/\.0$/, "")} MB`;
  return `${value}`;
}

/** Release date, the field the server's date_from/date_to bound; falls back to updated_at. */
export function releaseDate(r: {
  published_at?: string | null;
  updated_at: string | null;
}): string | null {
  return r.published_at ?? r.updated_at;
}
