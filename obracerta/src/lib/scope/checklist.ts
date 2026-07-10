import type { Scope } from "./schema";
import type { TradeCategory } from "@/config/tradeCategories";

/**
 * Checklist derivation (Section 6.3): deterministic transform of the scope's
 * phases - explicitly NOT a separate LLM call. Done-states are persisted on
 * the checklist, keyed by stable task ids, so regenerating from the same
 * scope version preserves progress.
 */
export interface ChecklistTask {
  task_id: string;
  title: string;
  trade_tag: TradeCategory;
  hold_point: boolean;
  done: boolean;
}

export interface ChecklistPhase {
  phase_id: string;
  name: string;
  order: number;
  tasks: ChecklistTask[];
}

export function deriveChecklist(scope: Scope, previousDone: ReadonlySet<string> = new Set()): ChecklistPhase[] {
  return [...scope.phases]
    .sort((a, b) => a.order - b.order)
    .map((phase) => ({
      phase_id: phase.id,
      name: phase.name,
      order: phase.order,
      tasks: phase.tasks.map((task) => ({
        task_id: task.id,
        title: task.title,
        trade_tag: task.trade_tag,
        hold_point: task.hold_point,
        done: previousDone.has(task.id),
      })),
    }));
}

export function checklistProgress(phases: ChecklistPhase[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const phase of phases) {
    for (const task of phase.tasks) {
      total += 1;
      if (task.done) done += 1;
    }
  }
  return { done, total };
}
