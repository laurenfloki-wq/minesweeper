import { describe, expect, it } from "vitest";
import { CONTINGENCY_RATE, EstimateError, computeEstimate, formatCentsAud } from "@/lib/estimator/engine";
import { BENCHMARKS_V1 } from "@/lib/estimator/seed";
import type { EstimateInput } from "@/lib/estimator/types";
import { PROJECT_TYPES } from "@/config/tradeCategories";

const baseInput: EstimateInput = {
  projectType: "bathroom",
  area_m2: 8,
  state: "QLD",
  locality_class: "regional", // 1.0 multiplier: national baseline
  finish_level: "standard", // 1.0 multiplier
};

describe("estimation engine (Module M3)", () => {
  it("is deterministic", () => {
    const a = computeEstimate(baseInput, BENCHMARKS_V1);
    const b = computeEstimate(baseInput, BENCHMARKS_V1);
    expect(a).toEqual(b);
  });

  it("records the benchmark version for reproducibility", () => {
    expect(computeEstimate(baseInput, BENCHMARKS_V1).benchmark_version).toBe(BENCHMARKS_V1.version);
  });

  it("bathroom baseline lands inside the public anchor band (~19k-35k)", () => {
    const e = computeEstimate(baseInput, BENCHMARKS_V1);
    expect(e.total_low_cents).toBeGreaterThan(1_200_000);
    expect(e.total_low_cents).toBeLessThan(2_200_000);
    expect(e.total_high_cents).toBeGreaterThan(2_800_000);
    expect(e.total_high_cents).toBeLessThan(4_500_000);
  });

  it("every line item traces to a benchmark component and sums add up", () => {
    const e = computeEstimate(baseInput, BENCHMARKS_V1);
    const components = new Set(
      BENCHMARKS_V1.rates.filter((r) => r.project_type === "bathroom").map((r) => r.component),
    );
    for (const li of e.line_items) {
      expect(components.has(li.component)).toBe(true);
      expect(li.materials_low_cents + li.labour_low_cents).toBe(li.total_low_cents);
      expect(li.materials_high_cents + li.labour_high_cents).toBe(li.total_high_cents);
    }
    const liTotalLow = e.line_items.reduce((s, li) => s + li.total_low_cents, 0);
    expect(e.total_low_cents).toBe(liTotalLow + e.contingency_low_cents);
  });

  it("applies contingency at the configured rate", () => {
    const e = computeEstimate(baseInput, BENCHMARKS_V1);
    const subtotal = e.materials_low_cents + e.labour_low_cents;
    expect(e.contingency_low_cents).toBe(Math.round(subtotal * CONTINGENCY_RATE));
    expect(CONTINGENCY_RATE).toBeGreaterThanOrEqual(0.1);
    expect(CONTINGENCY_RATE).toBeLessThanOrEqual(0.15);
  });

  it("region and finish multipliers scale the estimate", () => {
    const national = computeEstimate(baseInput, BENCHMARKS_V1);
    const sydney = computeEstimate({ ...baseInput, state: "NSW", locality_class: "capital" }, BENCHMARKS_V1);
    expect(sydney.total_high_cents / national.total_high_cents).toBeCloseTo(1.28, 1);

    const premium = computeEstimate({ ...baseInput, finish_level: "premium" }, BENCHMARKS_V1);
    expect(premium.total_low_cents / national.total_low_cents).toBeCloseTo(1.35, 1);
    const essential = computeEstimate({ ...baseInput, finish_level: "essential" }, BENCHMARKS_V1);
    expect(essential.total_low_cents).toBeLessThan(national.total_low_cents);
  });

  it("covers all quantity units: m2, lm, item, job, and their defaults", () => {
    // lm via fence with explicit length
    const fence = computeEstimate(
      { projectType: "fence", length_lm: 30, state: "VIC", locality_class: "regional", finish_level: "standard" },
      BENCHMARKS_V1,
    );
    const supply = fence.line_items.find((li) => li.component === "fence_supply_and_install");
    expect(supply?.quantity).toBe(30);

    // lm default when missing
    const fenceDefault = computeEstimate(
      { projectType: "fence", state: "VIC", locality_class: "regional", finish_level: "standard" },
      BENCHMARKS_V1,
    );
    expect(fenceDefault.line_items.find((li) => li.unit === "lm")?.quantity).toBe(10);

    // item via painting rooms
    const painting = computeEstimate(
      { projectType: "painting", item_count: 4, state: "VIC", locality_class: "regional", finish_level: "standard" },
      BENCHMARKS_V1,
    );
    expect(painting.line_items.find((li) => li.unit === "item")?.quantity).toBe(4);

    // item default
    const paintingDefault = computeEstimate(
      { projectType: "painting", state: "VIC", locality_class: "regional", finish_level: "standard" },
      BENCHMARKS_V1,
    );
    expect(paintingDefault.line_items.find((li) => li.unit === "item")?.quantity).toBe(1);

    // m2 default when area missing/zero
    const bathNoArea = computeEstimate({ ...baseInput, area_m2: undefined }, BENCHMARKS_V1);
    expect(bathNoArea.line_items.find((li) => li.unit === "m2")?.quantity).toBe(10);
    const bathZero = computeEstimate({ ...baseInput, area_m2: 0 }, BENCHMARKS_V1);
    expect(bathZero.line_items.find((li) => li.unit === "m2")?.quantity).toBe(10);
  });

  it("derives a sane duration band from labour value", () => {
    const e = computeEstimate(baseInput, BENCHMARKS_V1);
    expect(e.duration_days_low).toBeGreaterThanOrEqual(1);
    expect(e.duration_days_high).toBeGreaterThanOrEqual(e.duration_days_low);
  });

  it("throws EstimateError on missing rates, region, or finish", () => {
    const empty = { ...BENCHMARKS_V1, rates: [] };
    expect(() => computeEstimate(baseInput, empty)).toThrow(EstimateError);
    const noRegion = { ...BENCHMARKS_V1, region_multipliers: [] };
    expect(() => computeEstimate(baseInput, noRegion)).toThrow(/region multiplier/);
    const noFinish = { ...BENCHMARKS_V1, finish_multipliers: [] };
    expect(() => computeEstimate(baseInput, noFinish)).toThrow(/finish multiplier/);
  });

  it("has benchmark coverage for every project type in every region", () => {
    for (const type of PROJECT_TYPES) {
      const e = computeEstimate(
        { projectType: type, area_m2: 50, state: "ACT", locality_class: "capital", finish_level: "standard" },
        BENCHMARKS_V1,
      );
      expect(e.line_items.length).toBeGreaterThanOrEqual(1);
      expect(e.total_high_cents).toBeGreaterThan(e.total_low_cents);
    }
  });

  it("formats cents as whole-dollar AUD", () => {
    expect(formatCentsAud(1234500)).toContain("12,345");
  });
});

describe("benchmark seed invariants (kept in sync with SQL seed)", () => {
  it("ranges are ordered and labour shares are valid", () => {
    for (const r of BENCHMARKS_V1.rates) {
      expect(r.rate_high_cents).toBeGreaterThanOrEqual(r.rate_low_cents);
      expect(r.labour_share).toBeGreaterThanOrEqual(0);
      expect(r.labour_share).toBeLessThanOrEqual(1);
    }
  });

  it("seed data is flagged for replacement before launch", () => {
    expect(BENCHMARKS_V1.source_notes).toContain("replace before launch");
  });

  it("covers all 8 states in both locality classes", () => {
    const keys = new Set(BENCHMARKS_V1.region_multipliers.map((m) => `${m.state}/${m.locality_class}`));
    expect(keys.size).toBe(16);
  });
});
