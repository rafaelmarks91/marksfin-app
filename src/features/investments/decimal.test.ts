import { describe, expect, it } from "vitest";

import { parseDecimalInput } from "./decimal";

describe("parseDecimalInput", () => {
  it("accepts Brazilian and dotted formats without rounding", () => {
    expect(parseDecimalInput("1.234,5678", 8)).toBe("1234.5678");
    expect(parseDecimalInput("36.80", 8)).toBe("36.80");
    expect(parseDecimalInput("R$ 0,25", 2)).toBe("0.25");
    expect(parseDecimalInput("007", 8)).toBe("7");
  });

  it("rejects text and too many decimals", () => {
    expect(parseDecimalInput("abc", 8)).toBeNull();
    expect(parseDecimalInput("1,234", 2)).toBeNull();
    expect(parseDecimalInput("", 2)).toBeNull();
  });
});
