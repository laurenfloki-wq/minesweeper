import { describe, expect, it } from "vitest";
import { isValidLicenceFormat, licenceRegisterLink } from "@/lib/licence";
import { AU_STATES } from "@/config/tradeCategories";

describe("licence format validation (Section 4.2)", () => {
  it("accepts plausible formats per state", () => {
    expect(isValidLicenceFormat("NSW", "123456C")).toBe(true);
    expect(isValidLicenceFormat("QLD", "1234567")).toBe(true);
    expect(isValidLicenceFormat("ACT", "20001234")).toBe(true);
  });

  it("rejects empty and junk input", () => {
    for (const state of AU_STATES) {
      expect(isValidLicenceFormat(state, "")).toBe(false);
      expect(isValidLicenceFormat(state, "not a licence!!")).toBe(false);
    }
  });

  it("provides a register deep link for every state", () => {
    for (const state of AU_STATES) {
      const link = licenceRegisterLink(state);
      expect(link.url).toMatch(/^https:\/\//);
      expect(link.name.length).toBeGreaterThan(5);
    }
  });
});
