/**
 * ABN validation using the official ATO checksum algorithm:
 * subtract 1 from the first digit, apply weights, sum mod 89 === 0.
 * Server-side validation is mandatory on trade onboarding (Section 4.2).
 */
const ABN_WEIGHTS = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19] as const;

/** Strip spaces; returns null if the input is not 11 digits. */
export function normalizeAbn(input: string): string | null {
  const digits = input.replace(/\s+/g, "");
  return /^\d{11}$/.test(digits) ? digits : null;
}

export function isValidAbn(input: string): boolean {
  const abn = normalizeAbn(input);
  if (abn === null) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const digit = abn.charCodeAt(i) - 48;
    const adjusted = i === 0 ? digit - 1 : digit;
    sum += adjusted * ABN_WEIGHTS[i]!;
  }
  return sum % 89 === 0;
}

/** Format an 11-digit ABN as "NN NNN NNN NNN" for display. */
export function formatAbn(input: string): string {
  const abn = normalizeAbn(input);
  if (abn === null) return input;
  return `${abn.slice(0, 2)} ${abn.slice(2, 5)} ${abn.slice(5, 8)} ${abn.slice(8, 11)}`;
}
