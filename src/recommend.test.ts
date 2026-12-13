import { describe, it, expect } from "vitest";
import { buildUserMessage, validateInput, type DemandInput } from "./recommend.js";
import { ValidationError } from "./errors.js";

const BASE_INPUT: DemandInput = {
  sku: "TEST-SKU",
  recent_sales_units_per_day: [10, 20, 30],
  on_hand_units: 100,
  lead_time_days: 5,
  case_pack_size: 12,
};

describe("buildUserMessage", () => {
  it("includes SKU and sales data", () => {
    const msg = buildUserMessage(BASE_INPUT);
    expect(msg).toContain("SKU: TEST-SKU");
    expect(msg).toContain("10, 20, 30");
  });

  it("includes inventory and lead time", () => {
    const msg = buildUserMessage(BASE_INPUT);
    expect(msg).toContain("On-hand inventory: 100 units");
    expect(msg).toContain("Supplier lead time: 5 days");
    expect(msg).toContain("Case pack size: 12");
  });

  it("shows external signals when provided", () => {
    const input = { ...BASE_INPUT, external_signals: ["Promo next week", "Competitor stockout"] };
    const msg = buildUserMessage(input);
    expect(msg).toContain("- Promo next week");
    expect(msg).toContain("- Competitor stockout");
  });

  it("shows 'none' when no external signals", () => {
    const msg = buildUserMessage(BASE_INPUT);
    expect(msg).toContain("External signals: none");
  });

  it("throws on empty sales array", () => {
    const input = { ...BASE_INPUT, recent_sales_units_per_day: [] };
    expect(() => buildUserMessage(input)).toThrow(ValidationError);
  });
});

describe("validateInput", () => {
  it("accepts valid input without throwing", () => {
    expect(() => validateInput(BASE_INPUT)).not.toThrow();
  });

  it("rejects empty SKU", () => {
    expect(() => validateInput({ ...BASE_INPUT, sku: "" })).toThrow(ValidationError);
    expect(() => validateInput({ ...BASE_INPUT, sku: "  " })).toThrow(ValidationError);
  });

  it("rejects empty sales array", () => {
    expect(() => validateInput({ ...BASE_INPUT, recent_sales_units_per_day: [] })).toThrow(
      ValidationError,
    );
  });

  it("rejects negative sales values", () => {
    expect(() =>
      validateInput({ ...BASE_INPUT, recent_sales_units_per_day: [10, -5, 20] }),
    ).toThrow(ValidationError);
  });

  it("rejects non-finite sales values", () => {
    expect(() =>
      validateInput({ ...BASE_INPUT, recent_sales_units_per_day: [10, Infinity] }),
    ).toThrow(ValidationError);
    expect(() =>
      validateInput({ ...BASE_INPUT, recent_sales_units_per_day: [NaN] }),
    ).toThrow(ValidationError);
  });

  it("rejects negative on_hand_units", () => {
    expect(() => validateInput({ ...BASE_INPUT, on_hand_units: -1 })).toThrow(ValidationError);
  });

  it("rejects zero or fractional lead_time_days", () => {
    expect(() => validateInput({ ...BASE_INPUT, lead_time_days: 0 })).toThrow(ValidationError);
    expect(() => validateInput({ ...BASE_INPUT, lead_time_days: 2.5 })).toThrow(ValidationError);
  });

  it("rejects zero or fractional case_pack_size", () => {
    expect(() => validateInput({ ...BASE_INPUT, case_pack_size: 0 })).toThrow(ValidationError);
    expect(() => validateInput({ ...BASE_INPUT, case_pack_size: 1.5 })).toThrow(ValidationError);
  });

  it("allows input without external_signals", () => {
    const { external_signals: _, ...noSignals } = { ...BASE_INPUT, external_signals: undefined };
    expect(() => validateInput(noSignals as DemandInput)).not.toThrow();
  });
});
