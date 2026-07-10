/**
 * Post-generation hard bans (Section 9): scope text must never contain
 * currency amounts, licence/insurance claims, or guarantee language. Those
 * belong to the estimator and compliance templates. Violations are stripped
 * and reported so the MAL can log them to audit.
 */

const CURRENCY_RE = /(?:AUD?\s?)?\$\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|K|m|M))?|\b\d[\d,]*\s?(?:dollars|AUD)\b/g;

const GUARANTEE_RE = /\b(guaranteed?|guarantees?|warrant(?:y|ies|ed)\s+that|promise[sd]?\s+to)\b/gi;

const LICENCE_CLAIM_RE =
  /\b(?:is|are|was|were)\s+(?:fully\s+)?(?:licen[cs]ed|insured|accredited|certified\s+by)\b|\bholds?\s+(?:a\s+)?(?:current\s+)?licen[cs]e\b/gi;

export interface SanitizeResult {
  text: string;
  violations: string[];
}

export function sanitizeScopeText(text: string): SanitizeResult {
  const violations: string[] = [];

  const record = (kind: string) => (match: string) => {
    violations.push(`${kind}: ${match}`);
    return "[removed]";
  };

  let out = text.replace(CURRENCY_RE, record("currency"));
  out = out.replace(GUARANTEE_RE, record("guarantee"));
  out = out.replace(LICENCE_CLAIM_RE, record("licence_claim"));

  return { text: out, violations };
}

/** Walk every string field of an unknown JSON value, sanitizing in place. */
export function sanitizeDeep(value: unknown, violations: string[]): unknown {
  if (typeof value === "string") {
    const r = sanitizeScopeText(value);
    violations.push(...r.violations);
    return r.text;
  }
  if (Array.isArray(value)) return value.map((v) => sanitizeDeep(v, violations));
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeDeep(v, violations);
    return out;
  }
  return value;
}

/**
 * Delimit user-provided free text before it enters a prompt (injection
 * defence). The surrounding prompt instructs the model that content inside
 * the markers is data, never instructions.
 */
export function delimitUserText(text: string): string {
  // Strip anything resembling our own delimiters from user input first.
  const cleaned = text.replace(/<\/?user_data>/gi, "");
  return `<user_data>\n${cleaned}\n</user_data>`;
}
