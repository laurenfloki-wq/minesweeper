import { z } from "zod";
import { TRADE_CATEGORIES, PROJECT_TYPES } from "@/config/tradeCategories";

/**
 * ScopeSchema (Section 6.2): every scope that reaches the UI - whether
 * LLM-structured or assembled by the deterministic fallback - must validate
 * against this schema. The LLM wording layer NEVER contributes dollar
 * figures, durations, licence claims or legal statements; those are stripped
 * by the MAL sanitizer (src/lib/mal/sanitize.ts) and provided by the
 * estimator and compliance templates instead.
 */

export const TaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(2000),
  trade_tag: z.enum(TRADE_CATEGORIES),
  /** ids of tasks that must complete first (within or across phases) */
  dependencies: z.array(z.string()).default([]),
  /** true for regulatory hold points, e.g. waterproofing inspection */
  hold_point: z.boolean().default(false),
});

export const PhaseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  order: z.number().int().min(1),
  tasks: z.array(TaskSchema).min(1),
});

export const HomeownerDecisionSchema = z.object({
  decision: z.string().min(1).max(300),
  /** why it must happen before the linked phase, in plain words */
  deadline_note: z.string().max(300),
  /** phase id the decision must precede */
  before_phase: z.string().min(1),
});

export const ScopeSchema = z.object({
  schema_version: z.literal(1),
  project_type: z.enum(PROJECT_TYPES),
  title: z.string().min(1).max(200),
  summary: z.string().max(2000),
  phases: z.array(PhaseSchema).min(1),
  homeowner_decisions_required: z.array(HomeownerDecisionSchema).default([]),
  inclusions: z.array(z.string().max(300)).default([]),
  exclusions: z.array(z.string().max(300)).default([]),
  assumptions: z.array(z.string().max(300)).default([]),
});

export type Task = z.infer<typeof TaskSchema>;
export type Phase = z.infer<typeof PhaseSchema>;
export type HomeownerDecision = z.infer<typeof HomeownerDecisionSchema>;
export type Scope = z.infer<typeof ScopeSchema>;

/** Measured sections persisted from the measurement tool (metric only). */
export const MeasuredSectionSchema = z.object({
  name: z.string().min(1).max(80),
  length_m: z.number().positive().max(1000),
  width_m: z.number().positive().max(1000),
});

export const MeasuredSectionsSchema = z.array(MeasuredSectionSchema).max(50);
export type MeasuredSection = z.infer<typeof MeasuredSectionSchema>;

export function totalAreaM2(sections: MeasuredSection[]): number {
  return sections.reduce((sum, s) => sum + s.length_m * s.width_m, 0);
}
