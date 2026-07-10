import type { BenchmarkData, Estimate, EstimateInput, EstimateLineItem, RateUnit } from "./types";

/**
 * Estimation engine (Module M3): a pure, deterministic function from
 * (input, benchmark data) to a range estimate with line items. No LLM
 * involvement anywhere in this module (Non-Negotiable 3). Every line item
 * traces to a benchmark rate row, and the output records the benchmark
 * version for reproducibility.
 *
 * Contingency is fixed at 12.5 percent (inside the commission's 10-15 percent
 * band), reflecting the documented 20-30 percent overrun norm.
 */
export const CONTINGENCY_RATE = 0.125;

/** Default quantities when the homeowner has not measured yet, per unit. */
const DEFAULT_AREA_M2 = 10;
const DEFAULT_LENGTH_LM = 10;

export class EstimateError extends Error {}

function quantityFor(unit: RateUnit, input: EstimateInput): number {
  switch (unit) {
    case "m2":
      return input.area_m2 !== undefined && input.area_m2 > 0 ? input.area_m2 : DEFAULT_AREA_M2;
    case "lm":
      return input.length_lm !== undefined && input.length_lm > 0 ? input.length_lm : DEFAULT_LENGTH_LM;
    case "item":
      return input.item_count !== undefined && input.item_count > 0 ? input.item_count : 1;
    case "job":
      return 1;
  }
}

function roundCents(n: number): number {
  return Math.round(n);
}

export function computeEstimate(input: EstimateInput, data: BenchmarkData): Estimate {
  const rates = data.rates.filter((r) => r.project_type === input.projectType);
  if (rates.length === 0) {
    throw new EstimateError(`no benchmark rates for project type ${input.projectType} in version ${data.version}`);
  }

  const region = data.region_multipliers.find(
    (m) => m.state === input.state && m.locality_class === input.locality_class,
  );
  if (region === undefined) {
    throw new EstimateError(`no region multiplier for ${input.state}/${input.locality_class}`);
  }

  const finish = data.finish_multipliers.find((m) => m.finish_level === input.finish_level);
  if (finish === undefined) {
    throw new EstimateError(`no finish multiplier for ${input.finish_level}`);
  }

  const combined = region.multiplier * finish.multiplier;

  const line_items: EstimateLineItem[] = rates.map((rate) => {
    const quantity = quantityFor(rate.unit, input);
    const low = roundCents(rate.rate_low_cents * quantity * combined);
    const high = roundCents(rate.rate_high_cents * quantity * combined);
    const labourLow = roundCents(low * rate.labour_share);
    const labourHigh = roundCents(high * rate.labour_share);
    return {
      component: rate.component,
      unit: rate.unit,
      quantity,
      rate_low_cents: rate.rate_low_cents,
      rate_high_cents: rate.rate_high_cents,
      labour_low_cents: labourLow,
      labour_high_cents: labourHigh,
      materials_low_cents: low - labourLow,
      materials_high_cents: high - labourHigh,
      total_low_cents: low,
      total_high_cents: high,
    };
  });

  const sum = (f: (li: EstimateLineItem) => number) => line_items.reduce((acc, li) => acc + f(li), 0);

  const materialsLow = sum((li) => li.materials_low_cents);
  const materialsHigh = sum((li) => li.materials_high_cents);
  const labourLow = sum((li) => li.labour_low_cents);
  const labourHigh = sum((li) => li.labour_high_cents);
  const subtotalLow = materialsLow + labourLow;
  const subtotalHigh = materialsHigh + labourHigh;

  const contingencyLow = roundCents(subtotalLow * CONTINGENCY_RATE);
  const contingencyHigh = roundCents(subtotalHigh * CONTINGENCY_RATE);

  // Indicative duration: labour value divided by a crew day-rate band. The
  // faster (high) day rate bounds the low duration and vice versa.
  const durationLow = Math.max(1, Math.ceil(labourLow / data.labour_day_rate_high_cents));
  const durationHigh = Math.max(durationLow, Math.ceil(labourHigh / data.labour_day_rate_low_cents));

  return {
    benchmark_version: data.version,
    project_type: input.projectType,
    line_items,
    contingency_rate: CONTINGENCY_RATE,
    contingency_low_cents: contingencyLow,
    contingency_high_cents: contingencyHigh,
    materials_low_cents: materialsLow,
    materials_high_cents: materialsHigh,
    labour_low_cents: labourLow,
    labour_high_cents: labourHigh,
    total_low_cents: subtotalLow + contingencyLow,
    total_high_cents: subtotalHigh + contingencyHigh,
    duration_days_low: durationLow,
    duration_days_high: durationHigh,
    region_multiplier: region.multiplier,
    finish_multiplier: finish.multiplier,
  };
}

export function formatCentsAud(cents: number): string {
  const dollars = cents / 100;
  return dollars.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
}
