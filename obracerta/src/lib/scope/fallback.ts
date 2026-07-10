import type { ProjectType } from "@/config/tradeCategories";
import { PROJECT_TYPE_LABELS } from "@/config/tradeCategories";
import type { WizardAnswers } from "@/config/wizards/types";
import type { MeasuredSection } from "./schema";
import { ScopeSchema, type Scope, totalAreaM2 } from "./schema";
import { SCOPE_TEMPLATES } from "./templates";

/**
 * Deterministic scope assembly (Non-Negotiable 7 / Section 9): the app must
 * function with the LLM down. This builds a valid Scope purely from the
 * sequencing templates and the homeowner's answers. The MAL uses the LLM
 * only to improve wording on top of the same structure; when that fails
 * schema validation twice, this is what ships.
 */
export function assembleFallbackScope(
  projectType: ProjectType,
  answers: WizardAnswers,
  sections: MeasuredSection[],
): Scope {
  const template = SCOPE_TEMPLATES[projectType];
  const label = PROJECT_TYPE_LABELS[projectType];

  const measuredArea = totalAreaM2(sections);
  const answerArea = typeof answers["area_m2"] === "number" ? answers["area_m2"] : undefined;
  const area = measuredArea > 0 ? measuredArea : answerArea;

  const summaryParts: string[] = [`${label} project.`];
  if (area !== undefined) summaryParts.push(`Approximate area ${area.toFixed(1)} square metres.`);
  if (sections.length > 0) summaryParts.push(`Measured sections: ${sections.map((s) => s.name).join(", ")}.`);
  if (typeof answers["finish_level"] === "string") summaryParts.push(`Finish level: ${answers["finish_level"]}.`);
  summaryParts.push("Phases follow standard trade sequencing; hold points must be inspected before work continues.");

  const phases = template.phases.map((phase, phaseIdx) => ({
    id: `phase-${phaseIdx + 1}`,
    name: phase.name,
    order: phaseIdx + 1,
    tasks: phase.tasks.map((task, taskIdx) => ({
      id: `task-${phaseIdx + 1}-${taskIdx + 1}`,
      title: task.title,
      description: task.description,
      trade_tag: task.trade_tag,
      // Within the standard sequence, each phase depends on the previous
      // phase's tasks completing; finer-grained dependencies are an edit.
      dependencies: phaseIdx > 0 ? [`phase-${phaseIdx}`] : [],
      hold_point: task.hold_point ?? false,
    })),
  }));

  const assumptions = [...template.assumptions];
  if (area === undefined) {
    assumptions.push("Areas not yet measured; add measurements for a tighter estimate.");
  }

  const scope: Scope = {
    schema_version: 1,
    project_type: projectType,
    title: `${label} - Scope of Works`,
    summary: summaryParts.join(" "),
    phases,
    homeowner_decisions_required: template.decisions.map((d) => ({
      decision: d.decision,
      deadline_note: d.deadline_note,
      before_phase: `phase-${d.before_phase_index}`,
    })),
    inclusions: [...template.inclusions],
    exclusions: [...template.exclusions],
    assumptions,
  };

  // Guarantee the fallback itself always satisfies the contract.
  return ScopeSchema.parse(scope);
}
