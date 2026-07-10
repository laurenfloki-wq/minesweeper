import { STATE_LICENSING } from "@/config/compliance/licensing";
import type { AuState } from "@/config/tradeCategories";

/**
 * v1 licence verification = format validation against the state register's
 * number pattern, plus a "self-declared" badge and a deep link to the public
 * register (Section 4.2). Automated register scraping is explicitly out of
 * scope for v1; the licence_status enum in the DB is designed so verification
 * can upgrade later without a migration.
 */
export function isValidLicenceFormat(state: AuState, licenceNumber: string): boolean {
  const info = STATE_LICENSING[state];
  const trimmed = licenceNumber.trim();
  if (trimmed.length === 0) return false;
  return new RegExp(info.licencePattern).test(trimmed);
}

export function licenceRegisterLink(state: AuState): { name: string; url: string } {
  const info = STATE_LICENSING[state];
  return { name: info.registerName, url: info.registerUrl };
}
