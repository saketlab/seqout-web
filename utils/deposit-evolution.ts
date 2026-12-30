import type { DepositEvolutionPoint, OrganismDepositPoint } from "@/utils/types";

export type EvolutionDimension = "organism" | "kingdom" | "species" | "tissue";
export type EvolutionUnit = "samples" | "projects";

type Category = { key: string; label: string; light: string; dark: string };

// Stack order is bottom to top. Hues are colorblind-checked between neighbours, so keep the order.
const HUES = [
  { light: "#257de0", dark: "#338ced" },
  { light: "#f47230", dark: "#e76624" },
  { light: "#00b894", dark: "#00a888" },
  { light: "#f2a600", dark: "#d28e05" },
  { light: "#ee7fac", dark: "#e24d8b" },
  { light: "#008a17", dark: "#0aac23" },
  { light: "#6a4ce2", dark: "#9887ef" },
  { light: "#ec4647", dark: "#eb6263" },
] as const;

const withHues = (defs: [key: string, label: string][]): Category[] =>
  defs.map(([key, label], i) => ({ key, label, ...HUES[i] }));

export const EVOLUTION_CATEGORIES: Record<EvolutionDimension, Category[]> = {
  organism: withHues([
    ["human", "Human"],
    ["mouse", "Mouse"],
    ["other_mammals", "Other mammals"],
    ["classic_models", "Classic non-mammalian models"],
    ["other_eukaryotes", "Other animals, fungi and protists"],
    ["plants", "Plants"],
    ["microbes", "Bacteria, archaea and viruses"],
    ["metagenomes", "Metagenomes"],
  ]),
  kingdom: withHues([
    ["animals", "Animals"],
    ["fungi", "Fungi"],
    ["protists", "Protists and other eukaryotes"],
    ["archaea", "Archaea"],
    ["viruses", "Viruses"],
    ["plants", "Plants"],
    ["bacteria", "Bacteria"],
    ["metagenomes", "Metagenomes"],
  ]),
  // Named species in full colour, the rest of each kingdom muted beside them.
  species: [
    { key: "human", label: "Human", light: "#257de0", dark: "#338ced" },
    { key: "mouse", label: "Mouse", light: "#f47230", dark: "#e76624" },
    { key: "rat", label: "Rat", light: "#00b894", dark: "#00a888" },
    { key: "pig", label: "Pig", light: "#a8478f", dark: "#b0579f" },
    { key: "chicken", label: "Chicken", light: "#a3a51c", dark: "#a3a51c" },
    { key: "xenopus", label: "Xenopus", light: "#4a5fd0", dark: "#5a6fd8" },
    { key: "zebrafish", label: "Zebrafish", light: "#f2a600", dark: "#d28e05" },
    { key: "fruit_fly", label: "Drosophila", light: "#ee7fac", dark: "#e24d8b" },
    { key: "c_elegans", label: "C. elegans", light: "#008a17", dark: "#0aac23" },
    { key: "other_animals", label: "Other animals", light: "#a3aec2", dark: "#8794ab" },
    { key: "arabidopsis", label: "Arabidopsis", light: "#1f7a4d", dark: "#24865a" },
    { key: "other_plants", label: "Other plants", light: "#a9c79f", dark: "#93b48a" },
    { key: "yeast", label: "Budding yeast", light: "#a8641a", dark: "#a8641a" },
    {
      key: "other_fungi_protists",
      label: "Other fungi and protists",
      light: "#dcc9a3",
      dark: "#cdb78e",
    },
    {
      key: "bacteria_archaea",
      label: "Bacteria and archaea",
      light: "#6a4ce2",
      dark: "#8f7cf0",
    },
    { key: "viruses", label: "Viruses", light: "#0f9fb5", dark: "#1fa3b8" },
    { key: "metagenomes", label: "Metagenomes", light: "#ec4647", dark: "#eb6263" },
  ],
  tissue: withHues([
    ["blood_immune", "Blood and immune"],
    ["nervous", "Brain, nerve and eye"],
    ["digestive", "Digestive and liver"],
    ["respiratory", "Lung and airway"],
    ["reproductive", "Breast and reproductive"],
    ["musculoskeletal_cardio", "Heart, vessel, muscle and bone"],
    ["urinary", "Kidney and urinary"],
    ["other", "Skin, fat, embryo and other"],
  ]),
};

export const MAMMAL_KEYS = ["human", "mouse", "other_mammals"];

/** Years with fewer classified samples or projects swing too much to plot as shares. */
const MIN_PER_YEAR: Record<EvolutionUnit, number> = {
  samples: 1000,
  projects: 100,
};

export type EvolutionYear = {
  year: number;
  /** Classified samples or projects; the denominator for shares. */
  total: number;
  unclassified: number;
  /** Cell lines and other cultures, which the tissue view leaves out. */
  cultured: number;
  counts: Record<string, number>;
};

/** Yearly totals, starting at the first year from which every later year is large enough. */
export function toEvolutionYears(
  points: DepositEvolutionPoint[],
  unit: EvolutionUnit,
): EvolutionYear[] {
  const byYear = new Map<number, EvolutionYear>();
  for (const point of points) {
    const { year, category } = point;
    const n = point[unit];
    const row = byYear.get(year) ?? {
      year,
      total: 0,
      unclassified: 0,
      cultured: 0,
      counts: {},
    };
    if (category === "unclassified" || category === "cultured") {
      row[category] += n;
    } else {
      row.total += n;
      row.counts[category] = (row.counts[category] ?? 0) + n;
    }
    byYear.set(year, row);
  }
  const rows = [...byYear.values()].sort((a, b) => a.year - b.year);
  const lastSparse = rows.findLastIndex((r) => r.total < MIN_PER_YEAR[unit]);
  return rows.slice(lastSparse + 1);
}

/** Percentage of the year's classified total that fall in any of `keys`. */
export function sharePct(row: EvolutionYear, keys: string[]): number {
  const n = keys.reduce((sum, k) => sum + (row.counts[k] ?? 0), 0);
  return row.total ? (n / row.total) * 100 : 0;
}

/**
 * One organism's yearly line in one archive, from its first year to the
 * archive's last. Years without it count as zero.
 */
export function organismLine(
  points: OrganismDepositPoint[],
  totals: OrganismDepositPoint[],
  unit: EvolutionUnit,
  { cumulative, asShare }: { cumulative: boolean; asShare: boolean },
): { x: number; y: number }[] {
  const byYear = new Map(points.map((p) => [p.year, p[unit]]));
  const first = Math.min(...byYear.keys());
  let n = 0;
  let total = 0;
  const line: { x: number; y: number }[] = [];
  for (const t of totals) {
    const count = byYear.get(t.year) ?? 0;
    n = cumulative ? n + count : count;
    total = cumulative ? total + t[unit] : t[unit];
    if (t.year < first) continue;
    line.push({ x: t.year, y: asShare ? (total ? (n / total) * 100 : 0) : n });
  }
  return line;
}

const KINGDOM_REST: Record<string, { rest: string; species: string[] }> = {
  animals: {
    rest: "other_animals",
    species: [
      "human",
      "mouse",
      "rat",
      "pig",
      "chicken",
      "xenopus",
      "zebrafish",
      "fruit_fly",
      "c_elegans",
    ],
  },
  plants: { rest: "other_plants", species: ["arabidopsis"] },
  fungi: { rest: "other_fungi_protists", species: ["yeast"] },
  protists: { rest: "other_fungi_protists", species: [] },
  bacteria: { rest: "bacteria_archaea", species: [] },
  archaea: { rest: "bacteria_archaea", species: [] },
};

/** Replaces the species view's single "other" band with what is left of each kingdom. */
export function withKingdomRest(
  species: DepositEvolutionPoint[],
  kingdoms: DepositEvolutionPoint[],
): DepositEvolutionPoint[] {
  const named = species.filter(
    (p) => p.category !== "other_species" && p.category !== "unclassified",
  );
  const rest = kingdoms.map((k) => {
    const rule = KINGDOM_REST[k.category];
    if (!rule) return k;
    const left = { ...k, category: rule.rest };
    for (const p of named) {
      if (p.year !== k.year || !rule.species.includes(p.category)) continue;
      left.samples -= p.samples;
      left.projects -= p.projects;
    }
    // counts are rounded per category, so a remainder can dip below zero
    left.samples = Math.max(0, left.samples);
    left.projects = Math.max(0, left.projects);
    return left;
  });
  return [...named, ...rest];
}
