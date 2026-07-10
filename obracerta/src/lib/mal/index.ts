import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { ProjectType } from "@/config/tradeCategories";
import type { WizardAnswers } from "@/config/wizards/types";
import type { MeasuredSection, Scope } from "@/lib/scope/schema";
import { ScopeSchema } from "@/lib/scope/schema";
import { assembleFallbackScope } from "@/lib/scope/fallback";
import { sanitizeDeep } from "./sanitize";
import { SCOPE_PROMPT_ID, buildScopeSystemPrompt, buildScopeUserPrompt } from "./prompts/scope.v1";

/**
 * Model Abstraction Layer (Section 9). The ONLY module allowed to touch the
 * Anthropic SDK. Model ids come from env, never call sites. Every call gets
 * retries with backoff, a timeout, schema validation of output, hard-ban
 * sanitisation, and a deterministic fallback so the product works with the
 * LLM down.
 */

export interface MalCallLog {
  prompt_id: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  outcome: "ok" | "schema_retry_ok" | "fallback";
  violations: string[];
}

export interface GenerateScopeResult {
  scope: Scope;
  generatedBy: string; // model id or "fallback:template"
  log: MalCallLog;
}

const MAX_RETRIES = 2;
const BACKOFF_MS = [1000, 3000];

function env(name: string): string | undefined {
  return process.env[name];
}

function malConfig() {
  return {
    apiKey: env("ANTHROPIC_API_KEY"),
    model: env("MAL_MODEL_SCOPE") ?? "claude-sonnet-5",
    maxTokens: Number(env("MAL_MAX_TOKENS") ?? 4096),
    timeoutMs: Number(env("MAL_TIMEOUT_MS") ?? 60000),
  };
}

/** Loose JSON-schema rendering of ScopeSchema for the prompt. */
function scopeJsonSchemaText(): string {
  return JSON.stringify(
    {
      type: "object",
      required: ["schema_version", "project_type", "title", "summary", "phases"],
      properties: {
        schema_version: { const: 1 },
        project_type: { type: "string" },
        title: { type: "string" },
        summary: { type: "string" },
        phases: {
          type: "array",
          items: {
            type: "object",
            required: ["id", "name", "order", "tasks"],
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              order: { type: "integer" },
              tasks: {
                type: "array",
                items: {
                  type: "object",
                  required: ["id", "title", "description", "trade_tag"],
                  properties: {
                    id: { type: "string" },
                    title: { type: "string" },
                    description: { type: "string" },
                    trade_tag: { type: "string" },
                    dependencies: { type: "array", items: { type: "string" } },
                    hold_point: { type: "boolean" },
                  },
                },
              },
            },
          },
        },
        homeowner_decisions_required: {
          type: "array",
          items: {
            type: "object",
            required: ["decision", "deadline_note", "before_phase"],
            properties: {
              decision: { type: "string" },
              deadline_note: { type: "string" },
              before_phase: { type: "string" },
            },
          },
        },
        inclusions: { type: "array", items: { type: "string" } },
        exclusions: { type: "array", items: { type: "string" } },
        assumptions: { type: "array", items: { type: "string" } },
      },
    },
    null,
    0,
  );
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("no JSON object in model output");
  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

async function callModelOnce(
  client: Anthropic,
  model: string,
  maxTokens: number,
  timeoutMs: number,
  system: string,
  user: string,
): Promise<{ text: string; inputTokens: number; outputTokens: number }> {
  const response = await client.messages.create(
    {
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    },
    { timeout: timeoutMs },
  );
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { text, inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens };
}

/**
 * Generate a Scope of Works. LLM structures/wording; validation, sanitising
 * and all figures stay deterministic. Falls back to template assembly after
 * one schema-validation retry, or immediately when no API key is configured.
 */
export async function generateScope(
  projectType: ProjectType,
  answers: WizardAnswers,
  sections: MeasuredSection[],
): Promise<GenerateScopeResult> {
  const cfg = malConfig();
  const started = Date.now();
  const violations: string[] = [];

  const fallback = (outcome: MalCallLog["outcome"]): GenerateScopeResult => ({
    scope: assembleFallbackScope(projectType, answers, sections),
    generatedBy: "fallback:template",
    log: {
      prompt_id: SCOPE_PROMPT_ID,
      model: cfg.model,
      input_tokens: 0,
      output_tokens: 0,
      latency_ms: Date.now() - started,
      outcome,
      violations,
    },
  });

  if (cfg.apiKey === undefined || cfg.apiKey === "") {
    return fallback("fallback");
  }

  const client = new Anthropic({ apiKey: cfg.apiKey });
  const system = buildScopeSystemPrompt();
  const { notes, ...structuredAnswers } = answers;
  const user = buildScopeUserPrompt({
    projectType,
    answersJson: JSON.stringify(structuredAnswers),
    measurementsJson: JSON.stringify(sections),
    userNotes: typeof notes === "string" ? notes : undefined,
    schemaJson: scopeJsonSchemaText(),
  });

  let totalIn = 0;
  let totalOut = 0;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await callModelOnce(client, cfg.model, cfg.maxTokens, cfg.timeoutMs, system, user);
      totalIn += result.inputTokens;
      totalOut += result.outputTokens;

      const raw = extractJson(result.text);
      const sanitized = sanitizeDeep(raw, violations);
      const parsed = ScopeSchema.safeParse(sanitized);
      if (parsed.success) {
        return {
          scope: parsed.data,
          generatedBy: cfg.model,
          log: {
            prompt_id: SCOPE_PROMPT_ID,
            model: cfg.model,
            input_tokens: totalIn,
            output_tokens: totalOut,
            latency_ms: Date.now() - started,
            outcome: attempt === 0 ? "ok" : "schema_retry_ok",
            violations,
          },
        };
      }
      // Schema mismatch: retry once (Section 9), then fall back.
      if (attempt >= 1) break;
    } catch (err) {
      if (err instanceof z.ZodError || err instanceof SyntaxError) {
        if (attempt >= 1) break;
      } else if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]));
      } else {
        break;
      }
    }
  }

  return fallback("fallback");
}
