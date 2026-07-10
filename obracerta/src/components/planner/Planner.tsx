"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileDown, Sparkles, ArrowLeft } from "lucide-react";
import { StageNav, type Stage } from "@/components/StageNav";
import { MeasureTool } from "@/components/MeasureTool";
import { BRAND } from "@/config/brand";
import {
  PROJECT_TYPES, PROJECT_TYPE_LABELS, PROJECT_TYPE_TRADES, AU_STATES,
  type ProjectType, type AuState,
} from "@/config/tradeCategories";
import { WIZARDS } from "@/config/wizards";
import { buildAnswersSchema, type WizardAnswers } from "@/config/wizards/types";
import type { MeasuredSection, Scope } from "@/lib/scope/schema";
import { totalAreaM2 } from "@/lib/scope/schema";
import { assembleFallbackScope } from "@/lib/scope/fallback";
import { ScopeView } from "./ScopeView";
import { EstimatePanel } from "./EstimatePanel";
import { MaterialsPanel } from "./MaterialsPanel";

interface PlannerState {
  projectType: ProjectType | null;
  answers: WizardAnswers;
  sections: MeasuredSection[];
  state: AuState;
  localityClass: "capital" | "regional";
  scope: Scope | null;
  scopeVersion: number;
  doneTaskIds: string[];
}

const EMPTY: PlannerState = {
  projectType: null,
  answers: {},
  sections: [],
  state: "ACT",
  localityClass: "capital",
  scope: null,
  scopeVersion: 0,
  doneTaskIds: [],
};

const STORAGE_KEY = "obracerta.planner.v1";

/** Server-rendered branded PDF; print stylesheet as offline fallback. */
async function exportPdf(scope: Scope | null) {
  if (scope === null) return;
  try {
    const res = await fetch("/api/scope/pdf", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(scope),
    });
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scope-of-works.pdf";
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    window.print();
  }
}

export function Planner() {
  const params = useSearchParams();
  const [stage, setStage] = useState<Stage>("Plan");
  const [state, setState] = useState<PlannerState>(EMPTY);
  const [generating, setGenerating] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // hydrate from localStorage, then apply ?type= deep link
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) setState((s) => ({ ...s, ...(JSON.parse(raw) as Partial<PlannerState>) }));
    } catch {
      // corrupted local state: start fresh
    }
    const t = params.get("type");
    if (t !== null && (PROJECT_TYPES as readonly string[]).includes(t)) {
      setState((s) => ({ ...s, projectType: t as ProjectType }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable: planner still works in memory
    }
  }, [state]);

  const wizard = state.projectType !== null ? WIZARDS[state.projectType] : null;

  const generate = async () => {
    if (state.projectType === null || wizard === null) return;
    const parsed = buildAnswersSchema(wizard).safeParse(state.answers);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${String(i.path[0] ?? "answer")}: ${i.message}`));
      return;
    }
    setErrors([]);
    setGenerating(true);
    let scope: Scope | null = null;
    try {
      const res = await fetch("/api/scope", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectType: state.projectType,
          answers: state.answers,
          sections: state.sections,
        }),
      });
      if (res.ok) {
        const body = (await res.json()) as { scope: Scope };
        scope = body.scope;
      }
    } catch {
      // offline or static deployment: deterministic fallback below
    }
    scope ??= assembleFallbackScope(state.projectType, state.answers, state.sections);
    setState((s) => ({ ...s, scope, scopeVersion: s.scopeVersion + 1, doneTaskIds: [] }));
    setGenerating(false);
    setStage("Scope");
  };

  const neededTrades = useMemo(
    () => (state.projectType !== null ? PROJECT_TYPE_TRADES[state.projectType] : []),
    [state.projectType],
  );

  const area = totalAreaM2(state.sections) > 0
    ? totalAreaM2(state.sections)
    : typeof state.answers["area_m2"] === "number"
      ? (state.answers["area_m2"] as number)
      : undefined;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <header className="flex items-center justify-between py-4 no-print">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-concrete hover:text-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {BRAND.name}
        </Link>
        {state.scope !== null && (
          <span className="font-mono text-xs text-concrete">
            Scope v{state.scopeVersion} - {state.projectType !== null ? PROJECT_TYPE_LABELS[state.projectType] : ""}
          </span>
        )}
      </header>

      <StageNav current={stage} onNavigate={(s) => (state.scope !== null || s === "Plan") && setStage(s)} />

      {stage === "Plan" && (
        <section>
          {state.projectType === null ? (
            <div>
              <h1 className="text-2xl font-bold">What are you planning?</h1>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PROJECT_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setState((s) => ({ ...s, projectType: t, answers: {}, scope: null, scopeVersion: 0 }))}
                    className="rounded border border-concrete/30 bg-paper-50 p-4 text-sm font-medium hover:border-amber"
                  >
                    {PROJECT_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between">
                <h1 className="text-2xl font-bold">{PROJECT_TYPE_LABELS[state.projectType]}</h1>
                <button
                  type="button"
                  className="text-sm text-concrete underline"
                  onClick={() => setState((s) => ({ ...s, projectType: null }))}
                >
                  change type
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">
                  <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">State</span>
                  <select
                    value={state.state}
                    onChange={(e) => setState((s) => ({ ...s, state: e.target.value as AuState }))}
                    className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
                  >
                    {AU_STATES.map((st) => <option key={st}>{st}</option>)}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Area type</span>
                  <select
                    value={state.localityClass}
                    onChange={(e) => setState((s) => ({ ...s, localityClass: e.target.value as "capital" | "regional" }))}
                    className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
                  >
                    <option value="capital">Capital city</option>
                    <option value="regional">Regional</option>
                  </select>
                </label>
              </div>

              {wizard?.questions.map((q) => (
                <label key={q.id} className="block text-sm">
                  <span className="mb-1 block font-medium">
                    {q.label}
                    {!q.required && <span className="ml-1 text-xs text-concrete">(optional)</span>}
                  </span>
                  {q.help !== undefined && <span className="mb-1 block text-xs text-concrete">{q.help}</span>}
                  {q.kind === "select" && (
                    <select
                      value={String(state.answers[q.id] ?? "")}
                      onChange={(e) =>
                        setState((s) => ({ ...s, answers: { ...s.answers, [q.id]: e.target.value || undefined } }))
                      }
                      className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
                    >
                      <option value="">Select...</option>
                      {q.options.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  )}
                  {q.kind === "number" && (
                    <input
                      inputMode="decimal"
                      value={String(state.answers[q.id] ?? "")}
                      onChange={(e) => {
                        const v = e.target.value === "" ? undefined : Number(e.target.value);
                        setState((s) => ({
                          ...s,
                          answers: { ...s.answers, [q.id]: Number.isFinite(v) ? v : undefined },
                        }));
                      }}
                      placeholder={q.unit}
                      className="w-full rounded border border-concrete/50 bg-paper px-3 py-2 font-mono"
                    />
                  )}
                  {q.kind === "boolean" && (
                    <select
                      value={state.answers[q.id] === undefined ? "" : state.answers[q.id] === true ? "yes" : "no"}
                      onChange={(e) =>
                        setState((s) => ({
                          ...s,
                          answers: {
                            ...s.answers,
                            [q.id]: e.target.value === "" ? undefined : e.target.value === "yes",
                          },
                        }))
                      }
                      className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
                    >
                      <option value="">Select...</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  )}
                  {q.kind === "text" && (
                    <textarea
                      value={String(state.answers[q.id] ?? "")}
                      maxLength={q.maxLength}
                      onChange={(e) =>
                        setState((s) => ({ ...s, answers: { ...s.answers, [q.id]: e.target.value || undefined } }))
                      }
                      rows={3}
                      className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
                    />
                  )}
                </label>
              ))}

              <MeasureTool
                sections={state.sections}
                onChange={(sections) => setState((s) => ({ ...s, sections }))}
              />

              {errors.length > 0 && (
                <ul className="rounded border border-error bg-paper-50 p-3 text-sm text-error">
                  {errors.map((e) => <li key={e}>{e}</li>)}
                </ul>
              )}

              <button
                type="button"
                onClick={() => void generate()}
                disabled={generating}
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-amber px-6 py-3 font-semibold text-navy hover:bg-amber-600 disabled:opacity-50 sm:w-auto"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                {generating ? "Generating your project..." : "Generate my project"}
              </button>
            </div>
          )}
        </section>
      )}

      {stage === "Scope" && state.scope !== null && (
        <section>
          <div className="mb-4 flex items-center justify-between no-print">
            <h1 className="text-2xl font-bold">Scope of Works</h1>
            <button
              type="button"
              onClick={() => void exportPdf(state.scope)}
              className="inline-flex items-center gap-1.5 rounded border border-navy px-3 py-2 text-sm font-medium hover:bg-navy hover:text-paper"
            >
              <FileDown className="h-4 w-4" aria-hidden /> Export PDF
            </button>
          </div>
          <ScopeView
            scope={state.scope}
            doneTaskIds={new Set(state.doneTaskIds)}
            onToggleTask={(id) =>
              setState((s) => ({
                ...s,
                doneTaskIds: s.doneTaskIds.includes(id)
                  ? s.doneTaskIds.filter((t) => t !== id)
                  : [...s.doneTaskIds, id],
              }))
            }
            onEditScope={(scope) => setState((s) => ({ ...s, scope, scopeVersion: s.scopeVersion + 1 }))}
          />
          <p className="mt-8 border-t border-concrete/30 pt-3 text-center font-mono text-[10px] text-concrete">
            Prepared with {BRAND.name} - {BRAND.url}
          </p>
        </section>
      )}

      {stage === "Estimate" && state.projectType !== null && (
        <EstimatePanel
          projectType={state.projectType}
          area={area}
          answers={state.answers}
          state={state.state}
          localityClass={state.localityClass}
        />
      )}

      {stage === "Trades" && (
        <section>
          <h1 className="text-2xl font-bold">Trades for this project</h1>
          <p className="mt-2 text-sm text-concrete">
            Based on your scope, you will likely need the trades below. Browse the directory, then send
            your brief to up to three trades per category - they are never charged to receive it.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {neededTrades.map((t) => (
              <li key={t}>
                <Link
                  href={`/trades?category=${t}`}
                  className="inline-block rounded border border-concrete/40 bg-paper-50 px-3 py-1.5 text-sm hover:border-amber"
                >
                  {t.replace(/_/g, " ")}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded border border-concrete/30 bg-paper-50 p-3 text-sm text-concrete">
            Sending briefs and comparing quotes requires an account. Sign-in and brief sending activate
            once the platform backend is configured for your region.
          </p>
        </section>
      )}

      {stage === "Materials" && state.projectType !== null && (
        <MaterialsPanel projectType={state.projectType} area={area} answers={state.answers} />
      )}
    </main>
  );
}
