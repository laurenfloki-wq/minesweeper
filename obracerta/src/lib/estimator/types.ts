import type { AuState, ProjectType } from "@/config/tradeCategories";
import type { FinishLevel } from "@/config/wizards/types";

/** Mirrors the benchmark_* tables (Section 4.7). All money is integer cents AUD. */

export type RateUnit = "m2" | "lm" | "item" | "job";
export type LocalityClass = "capital" | "regional";

export interface BenchmarkRate {
  project_type: ProjectType;
  component: string;
  unit: RateUnit;
  rate_low_cents: number;
  rate_high_cents: number;
  /** 0..1 share of the rate that is labour (rest is materials) */
  labour_share: number;
}

export interface RegionMultiplier {
  state: AuState;
  locality_class: LocalityClass;
  multiplier: number;
}

export interface FinishMultiplier {
  finish_level: FinishLevel;
  multiplier: number;
}

export interface BenchmarkData {
  version: string;
  effective_date: string;
  source_notes: string;
  rates: BenchmarkRate[];
  region_multipliers: RegionMultiplier[];
  finish_multipliers: FinishMultiplier[];
  /** crew day-rate band used to derive indicative durations from labour value */
  labour_day_rate_low_cents: number;
  labour_day_rate_high_cents: number;
}

export interface EstimateLineItem {
  component: string;
  unit: RateUnit;
  quantity: number;
  rate_low_cents: number;
  rate_high_cents: number;
  materials_low_cents: number;
  materials_high_cents: number;
  labour_low_cents: number;
  labour_high_cents: number;
  total_low_cents: number;
  total_high_cents: number;
}

export interface Estimate {
  benchmark_version: string;
  project_type: ProjectType;
  line_items: EstimateLineItem[];
  contingency_rate: number;
  contingency_low_cents: number;
  contingency_high_cents: number;
  materials_low_cents: number;
  materials_high_cents: number;
  labour_low_cents: number;
  labour_high_cents: number;
  total_low_cents: number;
  total_high_cents: number;
  duration_days_low: number;
  duration_days_high: number;
  region_multiplier: number;
  finish_multiplier: number;
}

export interface EstimateInput {
  projectType: ProjectType;
  /** total measured or stated area in m2, if known */
  area_m2?: number;
  /** linear metres, for lm-unit components (e.g. fencing) */
  length_lm?: number;
  /** item count for item-unit components (rooms, bays); defaults to 1 */
  item_count?: number;
  state: AuState;
  locality_class: LocalityClass;
  finish_level: FinishLevel;
}
