import { describe, it, expect } from "vitest";
import { calcInvoiceTotals, formatHours } from "../utils/invoice.js";

describe("calcInvoiceTotals", () => {
  it("returns zeros when items list is empty", () => {
    const totals = calcInvoiceTotals([], 0.18);
    expect(totals.subtotal).toBe(0);
    expect(totals.tax).toBe(0);
    expect(totals.total).toBe(0);
  });

  it("calculates subtotal from quantity * rate", () => {
    const totals = calcInvoiceTotals(
      [{ quantity: 2, rate: 50 }, { quantity: 3, rate: 100 }],
      0
    );
    expect(totals.subtotal).toBe(400);
    expect(totals.total).toBe(400);
  });

  it("applies tax rate correctly", () => {
    const totals = calcInvoiceTotals([{ quantity: 1, rate: 100 }], 0.18);
    expect(totals.subtotal).toBe(100);
    expect(totals.tax).toBeCloseTo(18, 5);
    expect(totals.total).toBeCloseTo(118, 5);
  });

  it("handles string numbers and missing values gracefully", () => {
    const totals = calcInvoiceTotals(
      [{ quantity: "2", rate: "10" }, { quantity: undefined, rate: 5 }],
      0.1
    );
    expect(totals.subtotal).toBe(20);
    expect(totals.total).toBeCloseTo(22, 5);
  });
});

describe("formatHours", () => {
  it("converts minutes to hours rounded to 1 decimal", () => {
    expect(formatHours(60)).toBe(1);
    expect(formatHours(90)).toBe(1.5);
    expect(formatHours(75)).toBe(1.3);
    expect(formatHours(0)).toBe(0);
  });
});
