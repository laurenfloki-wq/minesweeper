import { z } from "zod";

/**
 * Wizard question sets are DATA, not JSX (Section 6.1). The planner UI
 * renders whatever these configs describe, and buildAnswersSchema() derives
 * a zod validator from the same source, so client and server validate
 * identically.
 */
export type WizardQuestion =
  | {
      id: string;
      label: string;
      help?: string;
      kind: "select";
      options: { value: string; label: string }[];
      required: boolean;
    }
  | { id: string; label: string; help?: string; kind: "number"; unit?: string; min: number; max: number; required: boolean }
  | { id: string; label: string; help?: string; kind: "boolean"; required: boolean }
  | { id: string; label: string; help?: string; kind: "text"; maxLength: number; required: boolean };

export interface WizardConfig {
  questions: WizardQuestion[];
}

export const FINISH_LEVELS = ["essential", "standard", "premium"] as const;
export type FinishLevel = (typeof FINISH_LEVELS)[number];

export const FINISH_LEVEL_QUESTION: WizardQuestion = {
  id: "finish_level",
  label: "What level of finish are you after?",
  help: "This drives the estimate range - you can change it later and compare.",
  kind: "select",
  options: [
    { value: "essential", label: "Essential - durable, budget-conscious" },
    { value: "standard", label: "Standard - quality mid-range" },
    { value: "premium", label: "Premium - high-end finishes" },
  ],
  required: true,
};

export const TIMELINE_QUESTION: WizardQuestion = {
  id: "timeline",
  label: "When do you want to start?",
  kind: "select",
  options: [
    { value: "asap", label: "As soon as possible" },
    { value: "3_months", label: "Within 3 months" },
    { value: "6_months", label: "Within 6 months" },
    { value: "researching", label: "Just researching" },
  ],
  required: true,
};

export const BUDGET_CEILING_QUESTION: WizardQuestion = {
  id: "budget_ceiling",
  label: "Do you have a budget ceiling? (optional)",
  help: "Used only to sanity-check your plan - never shared without your say-so.",
  kind: "number",
  unit: "AUD",
  min: 1000,
  max: 5000000,
  required: false,
};

export const NOTES_QUESTION: WizardQuestion = {
  id: "notes",
  label: "Anything else we should know? (optional)",
  kind: "text",
  maxLength: 2000,
  required: false,
};

/** Build a zod schema for a question set - shared client/server validation. */
export function buildAnswersSchema(config: WizardConfig) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const q of config.questions) {
    let field: z.ZodTypeAny;
    switch (q.kind) {
      case "select": {
        const values = q.options.map((o) => o.value) as [string, ...string[]];
        field = z.enum(values);
        break;
      }
      case "number":
        field = z.number().min(q.min).max(q.max);
        break;
      case "boolean":
        field = z.boolean();
        break;
      case "text":
        field = z.string().max(q.maxLength);
        break;
    }
    shape[q.id] = q.required ? field : field.optional();
  }
  return z.object(shape).strict();
}

export type WizardAnswers = Record<string, string | number | boolean | undefined>;
