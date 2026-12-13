import { describe, it, expect } from "vitest";
import { buildUserMessage, type DemandInput } from "./recommend.js";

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
    expect(() => buildUserMessage(input)).toThrow("recent_sales_units_per_day must not be empty");
  });
});
