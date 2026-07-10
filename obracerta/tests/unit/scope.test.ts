import { describe, expect, it } from "vitest";
import { PROJECT_TYPES } from "@/config/tradeCategories";
import { WIZARDS } from "@/config/wizards";
import { buildAnswersSchema } from "@/config/wizards/types";
import { assembleFallbackScope } from "@/lib/scope/fallback";
import { ScopeSchema, MeasuredSectionsSchema, totalAreaM2 } from "@/lib/scope/schema";
import { deriveChecklist, checklistProgress } from "@/lib/scope/checklist";
import { SCOPE_TEMPLATES } from "@/lib/scope/templates";

describe("wizard configs (Section 6.1)", () => {
  it("every project type has a wizard with finish level and timeline", () => {
    for (const type of PROJECT_TYPES) {
      const ids = WIZARDS[type].questions.map((q) => q.id);
      expect(ids).toContain("finish_level");
      expect(ids).toContain("timeline");
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("derived zod schema validates and rejects", () => {
    const schema = buildAnswersSchema(WIZARDS.bathroom);
    expect(
      schema.safeParse({
        layout_change: false,
        wet_area_items: "shower_only",
        finish_level: "standard",
        timeline: "asap",
      }).success,
    ).toBe(true);
    expect(schema.safeParse({ finish_level: "gold_plated", timeline: "asap" }).success).toBe(false);
    // strict(): unknown keys rejected (injection surface reduction)
    expect(
      schema.safeParse({
        layout_change: false,
        wet_area_items: "shower_only",
        finish_level: "standard",
        timeline: "asap",
        evil: "payload",
      }).success,
    ).toBe(false);
  });
});

describe("sequencing templates and deterministic fallback (Section 6.2)", () => {
  it("every project type assembles a schema-valid scope with the LLM down", () => {
    for (const type of PROJECT_TYPES) {
      const scope = assembleFallbackScope(type, { finish_level: "standard", timeline: "asap" }, []);
      expect(() => ScopeSchema.parse(scope)).not.toThrow();
      expect(scope.phases.length).toBeGreaterThanOrEqual(3);
      expect(scope.homeowner_decisions_required.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("bathroom sequencing keeps waterproofing as a hold point after rough-in and before tiling", () => {
    const scope = assembleFallbackScope("bathroom", {}, []);
    const names = scope.phases.map((p) => p.name.toLowerCase());
    const wp = names.findIndex((n) => n.includes("waterproof"));
    const roughIn = names.findIndex((n) => n.includes("rough-in"));
    const tiling = names.findIndex((n) => n.includes("tiling"));
    expect(wp).toBeGreaterThan(roughIn);
    expect(tiling).toBeGreaterThan(wp);
    expect(scope.phases[wp]!.tasks.some((t) => t.hold_point)).toBe(true);
  });

  it("decision deadlines reference existing phases", () => {
    for (const type of PROJECT_TYPES) {
      const t = SCOPE_TEMPLATES[type];
      for (const d of t.decisions) {
        expect(d.before_phase_index).toBeGreaterThanOrEqual(1);
        expect(d.before_phase_index).toBeLessThanOrEqual(t.phases.length);
      }
    }
  });

  it("uses measured sections over answer area and notes missing measurements", () => {
    const withMeasure = assembleFallbackScope("bathroom", { area_m2: 99 }, [
      { name: "Main", length_m: 2, width_m: 3 },
    ]);
    expect(withMeasure.summary).toContain("6.0 square metres");
    const without = assembleFallbackScope("bathroom", {}, []);
    expect(without.assumptions.join(" ")).toContain("not yet measured");
  });
});

describe("measured sections (metric only)", () => {
  it("validates and totals", () => {
    const sections = MeasuredSectionsSchema.parse([
      { name: "Floor", length_m: 2.5, width_m: 2 },
      { name: "Nook", length_m: 1, width_m: 1 },
    ]);
    expect(totalAreaM2(sections)).toBeCloseTo(6);
    expect(MeasuredSectionsSchema.safeParse([{ name: "", length_m: 1, width_m: 1 }]).success).toBe(false);
    expect(MeasuredSectionsSchema.safeParse([{ name: "x", length_m: -1, width_m: 1 }]).success).toBe(false);
  });
});

describe("checklist derivation (Section 6.3)", () => {
  it("is deterministic, ordered, and preserves done-states across regeneration", () => {
    const scope = assembleFallbackScope("bathroom", {}, []);
    const first = deriveChecklist(scope);
    expect(first.map((p) => p.order)).toEqual([...first.map((p) => p.order)].sort((a, b) => a - b));

    const doneIds = new Set([first[0]!.tasks[0]!.task_id]);
    const second = deriveChecklist(scope, doneIds);
    expect(second[0]!.tasks[0]!.done).toBe(true);
    const progress = checklistProgress(second);
    expect(progress.done).toBe(1);
    expect(progress.total).toBeGreaterThan(5);
  });
});
