"use client";

import { useState } from "react";
import { AlertTriangle, Check, Pencil } from "lucide-react";
import type { Scope } from "@/lib/scope/schema";

/**
 * Scope render + inline editing. Any edit produces a new scope object so the
 * caller bumps the version (Section 6.2: edits create a new scope version).
 * Checklist done-states live on task ids (Section 6.3).
 */
export function ScopeView({
  scope,
  doneTaskIds,
  onToggleTask,
  onEditScope,
}: {
  scope: Scope;
  doneTaskIds: ReadonlySet<string>;
  onToggleTask: (taskId: string) => void;
  onEditScope: (scope: Scope) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const saveTitle = (phaseId: string, taskId: string) => {
    if (draft.trim().length === 0) {
      setEditing(null);
      return;
    }
    onEditScope({
      ...scope,
      phases: scope.phases.map((p) =>
        p.id === phaseId
          ? { ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, title: draft.trim() } : t)) }
          : p,
      ),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-concrete">{scope.summary}</p>

      {scope.homeowner_decisions_required.length > 0 && (
        <section className="rounded border border-amber bg-paper-50 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide">Decisions you need to make, in order</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
            {scope.homeowner_decisions_required.map((d) => (
              <li key={d.decision}>
                <strong>{d.decision}.</strong> <span className="text-concrete">{d.deadline_note}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ol className="space-y-4">
        {[...scope.phases]
          .sort((a, b) => a.order - b.order)
          .map((phase) => (
            <li key={phase.id} className="rounded border border-concrete/30 bg-paper-50">
              <h3 className="border-b border-concrete/30 px-4 py-2 font-mono text-sm font-semibold">
                {phase.order}. {phase.name}
              </h3>
              <ul className="divide-y divide-concrete/20">
                {phase.tasks.map((task) => {
                  const done = doneTaskIds.has(task.id);
                  return (
                    <li key={task.id} className="flex items-start gap-3 px-4 py-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        aria-label={`Mark ${task.title} ${done ? "not done" : "done"}`}
                        onClick={() => onToggleTask(task.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border no-print ${
                          done ? "border-approval bg-approval text-paper" : "border-concrete/50 bg-paper"
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" aria-hidden />}
                      </button>
                      <div className="min-w-0 flex-1">
                        {editing === task.id ? (
                          <input
                            autoFocus
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onBlur={() => saveTitle(phase.id, task.id)}
                            onKeyDown={(e) => e.key === "Enter" && saveTitle(phase.id, task.id)}
                            className="w-full rounded border border-concrete/50 bg-paper px-2 py-1 text-sm"
                          />
                        ) : (
                          <p className={`text-sm font-medium ${done ? "text-concrete line-through" : ""}`}>
                            {task.title}
                            {task.hold_point && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded bg-navy px-1.5 py-0.5 text-[10px] font-semibold uppercase text-paper">
                                <AlertTriangle className="h-3 w-3 text-amber" aria-hidden /> Hold point
                              </span>
                            )}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-concrete">{task.description}</p>
                      </div>
                      <span className="shrink-0 rounded bg-concrete/15 px-2 py-0.5 font-mono text-[10px] uppercase">
                        {task.trade_tag.replace(/_/g, " ")}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => {
                          setEditing(task.id);
                          setDraft(task.title);
                        }}
                        className="text-concrete hover:text-navy no-print"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
      </ol>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["Included", scope.inclusions],
            ["Excluded", scope.exclusions],
            ["Assumptions", scope.assumptions],
          ] as const
        ).map(([label, items]) => (
          <section key={label} className="rounded border border-concrete/30 p-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-concrete">{label}</h4>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
              {items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
