import { describe, expect, it } from "vitest";
import {
  MAMMAL_KEYS,
  organismLine,
  sharePct,
  toEvolutionYears,
} from "./deposit-evolution";

describe("toEvolutionYears", () => {
  const points = [
    { year: 2011, category: "human", samples: 1200, projects: 120 },
    { year: 2011, category: "mouse", samples: 400, projects: 40 },
    { year: 2011, category: "plants", samples: 400, projects: 40 },
    { year: 2011, category: "unclassified", samples: 18000, projects: 1800 },
    { year: 2011, category: "cultured", samples: 500, projects: 50 },
    { year: 2009, category: "human", samples: 1600, projects: 160 },
    { year: 2010, category: "human", samples: 60, projects: 6 },
  ];
  const years = toEvolutionYears(points, "samples");

  it("starts after the last sparse year", () => {
    expect(years.map((y) => y.year)).toEqual([2011]);
  });

  it("keeps unclassified and cultured samples out of the share denominator", () => {
    expect(years[0]).toMatchObject({
      total: 2000,
      unclassified: 18000,
      cultured: 500,
    });
    expect(sharePct(years[0], MAMMAL_KEYS)).toBe(80);
  });

  it("counts projects on request", () => {
    expect(toEvolutionYears(points, "projects")[0].total).toBe(200);
  });
});

describe("organismLine", () => {
  const at = (year: number, samples: number) => ({ year, samples, projects: 1 });
  const points = [at(2011, 10), at(2013, 30)];
  const totals = [at(2010, 100), at(2011, 100), at(2012, 100), at(2013, 100)];
  const ys = (cumulative: boolean, asShare: boolean) =>
    organismLine(points, totals, "samples", { cumulative, asShare }).map(
      (p) => p.y,
    );

  it("fills missing years with zero", () => {
    expect(ys(false, false)).toEqual([10, 0, 30]);
  });

  it("divides cumulative shares by everything deposited so far", () => {
    expect(ys(true, true)).toEqual([5, (10 / 300) * 100, 10]);
  });
});
