import { describe, expect, it } from "vitest";

import {
  formatMoney,
  formatMonthLabel,
  formatMonthShortLabel,
  formatShortDate,
  formatSignedMoney,
  shiftMonth,
} from "./format";

describe("formatMoney", () => {
  it("formats a decimal string as BRL currency", () => {
    expect(formatMoney("1234.56")).toBe("R$ 1.234,56");
  });

  it("formats a number the same way as a string", () => {
    expect(formatMoney(89.9)).toBe("R$ 89,90");
  });
});

describe("formatSignedMoney", () => {
  it("prefixes negative values with a minus sign before the currency", () => {
    expect(formatSignedMoney(-42)).toBe("-R$ 42,00");
  });

  it("does not add a sign for positive values", () => {
    expect(formatSignedMoney(42)).toBe("R$ 42,00");
  });
});

describe("formatShortDate", () => {
  it("formats an ISO date as dd/mm", () => {
    expect(formatShortDate("2026-09-21")).toBe("21/09");
  });
});

describe("formatMonthLabel", () => {
  it("formats an ISO month as a capitalized full label", () => {
    expect(formatMonthLabel("2026-09")).toBe("Setembro de 2026");
  });
});

describe("formatMonthShortLabel", () => {
  it("formats an ISO month as an abbreviated label", () => {
    expect(formatMonthShortLabel("2026-09")).toBe("Set/26");
  });
});

describe("shiftMonth", () => {
  it("moves forward across year boundaries", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("moves backward across year boundaries", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("returns the same month when delta is zero", () => {
    expect(shiftMonth("2026-09", 0)).toBe("2026-09");
  });
});
