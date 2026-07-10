"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Info, ShieldAlert } from "lucide-react";
import type { AuState, ProjectType } from "@/config/tradeCategories";
import type { WizardAnswers, FinishLevel } from "@/config/wizards/types";
import { ESTIMATE_DISCLAIMER } from "@/config/compliance/disclaimers";
import { STATE_LICENSING } from "@/config/compliance/licensing";
import { APPROVALS_NOTES } from "@/config/compliance/approvals";
import { computeEstimate, formatCentsAud } from "@/lib/estimator/engine";
import { BENCHMARKS_V1 } from "@/lib/estimator/seed";

export function EstimatePanel({
  projectType,
  area,
  answers,
  state,
  localityClass,
}: {
  projectType: ProjectType;
  area: number | undefined;
  answers: WizardAnswers;
  state: AuState;
  localityClass: "capital" | "regional";
}) {
  const [showWhy, setShowWhy] = useState(false);

  const finish = (typeof answers["finish_level"] === "string" ? answers["finish_level"] : "standard") as FinishLevel;
  const rooms = typeof answers["rooms"] === "number" ? answers["rooms"] : undefined;
  const lengthLm = typeof answers["length_m"] === "number" ? answers["length_m"] : undefined;

  const estimate = useMemo(
    () =>
      computeEstimate(
        { projectType, area_m2: area, length_lm: lengthLm, item_count: rooms, state, locality_class: localityClass, finish_level: finish },
        BENCHMARKS_V1,
      ),
    [projectType, area, lengthLm, rooms, state, localityClass, finish],
  );

  const licensing = STATE_LICENSING[state];

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Planning estimate</h1>

      <div className="rounded border border-concrete/30 bg-paper-50 p-5 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-concrete">Indicative range</p>
        <p className="mt-1 font-mono text-3xl font-bold">
          {formatCentsAud(estimate.total_low_cents)} - {formatCentsAud(estimate.total_high_cents)}
        </p>
        <p className="mt-1 text-sm text-concrete">
          Typical duration {estimate.duration_days_low}-{estimate.duration_days_high} work days on site
        </p>
        <p className="mt-2 font-mono text-[10px] text-concrete">
          benchmarks {estimate.benchmark_version} - region x{estimate.region_multiplier} - finish x{estimate.finish_multiplier}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center text-sm">
        <div className="rounded border border-concrete/30 p-3">
          <p className="text-xs uppercase text-concrete">Materials</p>
          <p className="mt-1 font-mono">{formatCentsAud(estimate.materials_low_cents)} - {formatCentsAud(estimate.materials_high_cents)}</p>
        </div>
        <div className="rounded border border-concrete/30 p-3">
          <p className="text-xs uppercase text-concrete">Labour</p>
          <p className="mt-1 font-mono">{formatCentsAud(estimate.labour_low_cents)} - {formatCentsAud(estimate.labour_high_cents)}</p>
        </div>
        <div className="rounded border border-amber p-3">
          <p className="text-xs uppercase text-concrete">Contingency (recommended)</p>
          <p className="mt-1 font-mono">{formatCentsAud(estimate.contingency_low_cents)} - {formatCentsAud(estimate.contingency_high_cents)}</p>
        </div>
      </div>

      <p className="text-xs text-concrete">
        A contingency of {Math.round(estimate.contingency_rate * 100)} percent is included above because most
        renovators who overrun do so by 20-30 percent. Keeping it unspent is the goal, not the plan.
      </p>

      <button
        type="button"
        onClick={() => setShowWhy((v) => !v)}
        aria-expanded={showWhy}
        className="flex w-full items-center justify-between rounded border border-concrete/30 px-4 py-3 text-sm font-medium hover:border-amber"
      >
        Why this number
        <ChevronDown className={`h-4 w-4 transition-transform ${showWhy ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {showWhy && (
        <div className="overflow-x-auto rounded border border-concrete/30">
          <table className="w-full text-left text-xs">
            <thead className="bg-paper-50 font-mono uppercase">
              <tr>
                <th className="px-3 py-2">Line item</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2 text-right">Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-concrete/20">
              {estimate.line_items.map((li) => (
                <tr key={li.component}>
                  <td className="px-3 py-2">{li.component.replace(/_/g, " ")}</td>
                  <td className="px-3 py-2 font-mono">{li.quantity} {li.unit}</td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatCentsAud(li.total_low_cents)} - {formatCentsAud(li.total_high_cents)}
                  </td>
                </tr>
              ))}
              <tr className="bg-paper-50 font-medium">
                <td className="px-3 py-2">Contingency ({Math.round(estimate.contingency_rate * 100)}%)</td>
                <td className="px-3 py-2" />
                <td className="px-3 py-2 text-right font-mono">
                  {formatCentsAud(estimate.contingency_low_cents)} - {formatCentsAud(estimate.contingency_high_cents)}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="border-t border-concrete/30 px-3 py-2 text-[11px] text-concrete">
            Every line traces to a published benchmark rate (version {estimate.benchmark_version}), scaled by your
            region and finish level. No black boxes.
          </p>
        </div>
      )}

      <aside className="flex gap-2 rounded border border-navy/40 bg-paper-50 p-4 text-xs" role="note">
        <Info className="h-4 w-4 shrink-0 text-navy" aria-hidden />
        <p>{ESTIMATE_DISCLAIMER}</p>
      </aside>

      <aside className="flex gap-2 rounded border border-concrete/30 p-4 text-xs" role="note">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
        <div>
          <p>{licensing.thresholdNote}</p>
          <a href={licensing.registerUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline">
            {licensing.registerName}
          </a>
          <p className="mt-2">{APPROVALS_NOTES[projectType]}</p>
        </div>
      </aside>
    </section>
  );
}
