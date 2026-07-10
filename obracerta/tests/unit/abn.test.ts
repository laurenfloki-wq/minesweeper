import { describe, expect, it } from "vitest";
import { formatAbn, isValidAbn, normalizeAbn } from "@/lib/abn";

describe("ABN checksum (Section 13.5)", () => {
  it("accepts known valid ABNs", () => {
    expect(isValidAbn("51824753556")).toBe(true);
    expect(isValidAbn("53004085616")).toBe(true);
    expect(isValidAbn("51 824 753 556")).toBe(true);
  });

  it("rejects checksum failures", () => {
    expect(isValidAbn("51824753557")).toBe(false);
    expect(isValidAbn("11111111111")).toBe(false);
    expect(isValidAbn("00000000000")).toBe(false);
  });

  it("rejects malformed input", () => {
    expect(isValidAbn("")).toBe(false);
    expect(isValidAbn("5182475355")).toBe(false); // 10 digits
    expect(isValidAbn("518247535561")).toBe(false); // 12 digits
    expect(isValidAbn("5182475355a")).toBe(false);
    expect(isValidAbn("'; drop table profiles; --")).toBe(false);
  });

  it("normalizes and formats", () => {
    expect(normalizeAbn("51 824 753 556")).toBe("51824753556");
    expect(normalizeAbn("nope")).toBeNull();
    expect(formatAbn("51824753556")).toBe("51 824 753 556");
    expect(formatAbn("bad")).toBe("bad");
  });
});
