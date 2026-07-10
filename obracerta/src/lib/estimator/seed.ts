import type { BenchmarkData } from "./types";

/**
 * Benchmark seed v2026.07 (Section 4.7). Anchored to public HIA-adjacent
 * figures (kitchen median 27.5k-35k national, bathroom ~19k-35k, whole-house
 * mid-range 3BR 241k-438k Sydney; Sydney ~1.28x national, Perth ~1.18x,
 * Adelaide ~1.08x). ALL figures are indicative public benchmarks and MUST be
 * replaced before launch (LAUNCH_BLOCKERS.md).
 *
 * This module mirrors supabase/migrations/0007_benchmarks_seed.sql - keep
 * both in sync (tests/unit/benchmarks.test.ts guards structural invariants).
 * The in-repo copy powers the free planner path when no database is
 * configured; the DB copy is authoritative in production.
 */
export const BENCHMARKS_V1: BenchmarkData = {
  version: "2026.07-seed",
  effective_date: "2026-07-01",
  source_notes: "indicative public benchmarks, replace before launch",
  labour_day_rate_low_cents: 70000,
  labour_day_rate_high_cents: 95000,
  finish_multipliers: [
    { finish_level: "essential", multiplier: 0.85 },
    { finish_level: "standard", multiplier: 1.0 },
    { finish_level: "premium", multiplier: 1.35 },
  ],
  region_multipliers: [
    { state: "NSW", locality_class: "capital", multiplier: 1.28 },
    { state: "NSW", locality_class: "regional", multiplier: 1.05 },
    { state: "VIC", locality_class: "capital", multiplier: 1.1 },
    { state: "VIC", locality_class: "regional", multiplier: 1.0 },
    { state: "QLD", locality_class: "capital", multiplier: 1.05 },
    { state: "QLD", locality_class: "regional", multiplier: 1.0 },
    { state: "SA", locality_class: "capital", multiplier: 1.08 },
    { state: "SA", locality_class: "regional", multiplier: 0.98 },
    { state: "WA", locality_class: "capital", multiplier: 1.18 },
    { state: "WA", locality_class: "regional", multiplier: 1.08 },
    { state: "TAS", locality_class: "capital", multiplier: 1.0 },
    { state: "TAS", locality_class: "regional", multiplier: 0.95 },
    { state: "ACT", locality_class: "capital", multiplier: 1.12 },
    { state: "ACT", locality_class: "regional", multiplier: 1.12 },
    { state: "NT", locality_class: "capital", multiplier: 1.1 },
    { state: "NT", locality_class: "regional", multiplier: 1.18 },
  ],
  rates: [
    // bathroom
    { project_type: "bathroom", component: "demolition_strip_out", unit: "job", rate_low_cents: 180000, rate_high_cents: 350000, labour_share: 0.9 },
    { project_type: "bathroom", component: "plumbing_rough_in_and_fit_off", unit: "job", rate_low_cents: 400000, rate_high_cents: 750000, labour_share: 0.8 },
    { project_type: "bathroom", component: "electrical", unit: "job", rate_low_cents: 150000, rate_high_cents: 300000, labour_share: 0.85 },
    { project_type: "bathroom", component: "waterproofing", unit: "m2", rate_low_cents: 7000, rate_high_cents: 12000, labour_share: 0.7 },
    { project_type: "bathroom", component: "screed_and_tiling", unit: "m2", rate_low_cents: 40000, rate_high_cents: 80000, labour_share: 0.6 },
    { project_type: "bathroom", component: "fixtures_and_fit_off", unit: "job", rate_low_cents: 350000, rate_high_cents: 900000, labour_share: 0.3 },
    { project_type: "bathroom", component: "painting", unit: "job", rate_low_cents: 60000, rate_high_cents: 120000, labour_share: 0.7 },
    // kitchen
    { project_type: "kitchen", component: "demolition_strip_out", unit: "job", rate_low_cents: 120000, rate_high_cents: 250000, labour_share: 0.9 },
    { project_type: "kitchen", component: "cabinetry_and_benchtops", unit: "job", rate_low_cents: 1200000, rate_high_cents: 2200000, labour_share: 0.35 },
    { project_type: "kitchen", component: "plumbing", unit: "job", rate_low_cents: 250000, rate_high_cents: 450000, labour_share: 0.8 },
    { project_type: "kitchen", component: "electrical", unit: "job", rate_low_cents: 200000, rate_high_cents: 400000, labour_share: 0.85 },
    { project_type: "kitchen", component: "splashback", unit: "job", rate_low_cents: 90000, rate_high_cents: 250000, labour_share: 0.6 },
    { project_type: "kitchen", component: "painting_and_making_good", unit: "job", rate_low_cents: 80000, rate_high_cents: 180000, labour_share: 0.75 },
    // painting
    { project_type: "painting", component: "preparation_and_protection", unit: "job", rate_low_cents: 50000, rate_high_cents: 150000, labour_share: 0.9 },
    { project_type: "painting", component: "interior_painting_per_room", unit: "item", rate_low_cents: 70000, rate_high_cents: 160000, labour_share: 0.8 },
    // flooring
    { project_type: "flooring", component: "removal_and_disposal", unit: "m2", rate_low_cents: 800, rate_high_cents: 2500, labour_share: 0.9 },
    { project_type: "flooring", component: "subfloor_preparation", unit: "m2", rate_low_cents: 1000, rate_high_cents: 4000, labour_share: 0.7 },
    { project_type: "flooring", component: "floor_covering_supply_and_install", unit: "m2", rate_low_cents: 6000, rate_high_cents: 16000, labour_share: 0.45 },
    // roof
    { project_type: "roof", component: "access_and_safety", unit: "job", rate_low_cents: 150000, rate_high_cents: 400000, labour_share: 0.8 },
    { project_type: "roof", component: "reroofing_supply_and_install", unit: "m2", rate_low_cents: 8000, rate_high_cents: 18000, labour_share: 0.55 },
    { project_type: "roof", component: "gutters_and_downpipes", unit: "job", rate_low_cents: 200000, rate_high_cents: 450000, labour_share: 0.6 },
    // deck
    { project_type: "deck", component: "footings", unit: "job", rate_low_cents: 150000, rate_high_cents: 400000, labour_share: 0.7 },
    { project_type: "deck", component: "structure_and_decking", unit: "m2", rate_low_cents: 35000, rate_high_cents: 80000, labour_share: 0.5 },
    { project_type: "deck", component: "balustrade_and_stairs", unit: "job", rate_low_cents: 120000, rate_high_cents: 600000, labour_share: 0.5 },
    { project_type: "deck", component: "finish_coating", unit: "m2", rate_low_cents: 2000, rate_high_cents: 5000, labour_share: 0.8 },
    // fence
    { project_type: "fence", component: "removal_and_disposal", unit: "lm", rate_low_cents: 1000, rate_high_cents: 3000, labour_share: 0.9 },
    { project_type: "fence", component: "fence_supply_and_install", unit: "lm", rate_low_cents: 7500, rate_high_cents: 35000, labour_share: 0.5 },
    // garage
    { project_type: "garage", component: "slab_and_footings", unit: "m2", rate_low_cents: 10000, rate_high_cents: 18000, labour_share: 0.55 },
    { project_type: "garage", component: "structure_and_cladding", unit: "m2", rate_low_cents: 35000, rate_high_cents: 70000, labour_share: 0.45 },
    { project_type: "garage", component: "garage_door", unit: "job", rate_low_cents: 180000, rate_high_cents: 450000, labour_share: 0.4 },
    { project_type: "garage", component: "electrical", unit: "job", rate_low_cents: 120000, rate_high_cents: 280000, labour_share: 0.8 },
    // pool
    { project_type: "pool", component: "excavation_and_shell", unit: "job", rate_low_cents: 3500000, rate_high_cents: 7000000, labour_share: 0.5 },
    { project_type: "pool", component: "filtration_and_electrical", unit: "job", rate_low_cents: 500000, rate_high_cents: 1200000, labour_share: 0.6 },
    { project_type: "pool", component: "coping_and_surrounds", unit: "m2", rate_low_cents: 15000, rate_high_cents: 40000, labour_share: 0.6 },
    { project_type: "pool", component: "safety_barrier", unit: "job", rate_low_cents: 350000, rate_high_cents: 1000000, labour_share: 0.5 },
    // whole_house
    { project_type: "whole_house", component: "design_and_preliminaries", unit: "job", rate_low_cents: 800000, rate_high_cents: 2000000, labour_share: 0.7 },
    { project_type: "whole_house", component: "renovation_works", unit: "m2", rate_low_cents: 120000, rate_high_cents: 260000, labour_share: 0.45 },
    // new_build
    { project_type: "new_build", component: "preliminaries_and_approvals", unit: "job", rate_low_cents: 1500000, rate_high_cents: 3500000, labour_share: 0.6 },
    { project_type: "new_build", component: "construction", unit: "m2", rate_low_cents: 220000, rate_high_cents: 380000, labour_share: 0.4 },
    // extension
    { project_type: "extension", component: "tie_in_works", unit: "job", rate_low_cents: 600000, rate_high_cents: 1500000, labour_share: 0.6 },
    { project_type: "extension", component: "extension_construction", unit: "m2", rate_low_cents: 280000, rate_high_cents: 500000, labour_share: 0.45 },
  ],
};
