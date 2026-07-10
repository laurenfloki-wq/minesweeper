import { NextResponse } from "next/server";
import { z } from "zod";
import { PROJECT_TYPES } from "@/config/tradeCategories";
import { WIZARDS } from "@/config/wizards";
import { buildAnswersSchema } from "@/config/wizards/types";
import { MeasuredSectionsSchema } from "@/lib/scope/schema";
import { generateScope } from "@/lib/mal";

export const runtime = "nodejs";

const BodySchema = z.object({
  projectType: z.enum(PROJECT_TYPES),
  answers: z.record(z.unknown()),
  sections: MeasuredSectionsSchema,
});

/**
 * Anonymous-path rate limit (5 scope generations per hour per client,
 * Section 13.4). Authenticated flows use the atomic Postgres
 * consume_rate_limit('generate_scope', 5, '1 hour') instead; this in-memory
 * guard covers the free, signed-out planner on a single instance.
 */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 5;
const buckets = new Map<string, { windowStart: number; count: number }>();

function allow(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (bucket === undefined || now - bucket.windowStart > WINDOW_MS) {
    buckets.set(key, { windowStart: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= LIMIT;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(ip)) {
    return NextResponse.json({ error: "Rate limit exceeded: 5 scope generations per hour." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request.", issues: parsed.error.issues }, { status: 400 });
  }

  // Server-side validation of wizard answers against the type's question set
  // (Non-Negotiable 5: never trust client validation alone).
  const answersParsed = buildAnswersSchema(WIZARDS[parsed.data.projectType]).safeParse(parsed.data.answers);
  if (!answersParsed.success) {
    return NextResponse.json({ error: "Invalid answers.", issues: answersParsed.error.issues }, { status: 400 });
  }

  const result = await generateScope(parsed.data.projectType, answersParsed.data, parsed.data.sections);
  return NextResponse.json({ scope: result.scope, generatedBy: result.generatedBy });
}
