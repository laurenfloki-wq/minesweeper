"use client";

/**
 * Dimension-line stage nav (Section 12): Plan - Scope - Estimate - Trades -
 * Materials rendered as a technical-drawing dimension line with animated
 * progress. Signature element carried from the prototype.
 */
export const STAGES = ["Plan", "Scope", "Estimate", "Trades", "Materials"] as const;
export type Stage = (typeof STAGES)[number];

export function StageNav({ current, onNavigate }: { current: Stage; onNavigate?: (stage: Stage) => void }) {
  const currentIdx = STAGES.indexOf(current);
  const pct = (currentIdx / (STAGES.length - 1)) * 100;

  return (
    <nav aria-label="Project stages" className="w-full py-4 no-print">
      <div className="relative mx-auto max-w-3xl px-6">
        {/* dimension line */}
        <div className="relative h-px bg-concrete/60">
          <div
            className="absolute left-0 top-0 h-px bg-amber transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
          {/* end ticks, drafting style */}
          <div className="absolute -left-px -top-2 h-4 w-px bg-concrete/60" />
          <div className="absolute -right-px -top-2 h-4 w-px bg-concrete/60" />
        </div>
        <ol className="relative -mt-[9px] flex justify-between">
          {STAGES.map((stage, i) => {
            const active = i === currentIdx;
            const done = i < currentIdx;
            return (
              <li key={stage} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => onNavigate?.(stage)}
                  disabled={onNavigate === undefined}
                  aria-current={active ? "step" : undefined}
                  className="group flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`block h-[17px] w-[17px] rotate-45 border transition-colors ${
                      active
                        ? "border-amber bg-amber"
                        : done
                          ? "border-amber bg-paper"
                          : "border-concrete/60 bg-paper"
                    }`}
                  />
                  <span
                    className={`font-mono text-[11px] tracking-wider uppercase ${
                      active ? "text-navy font-semibold" : "text-concrete"
                    }`}
                  >
                    {stage}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
