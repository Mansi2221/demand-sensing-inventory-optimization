import { recommendReorder, type DemandInput } from "./recommend.js";

const input: DemandInput = {
  sku: process.argv[2] ?? "WIDGET-RED-12OZ",
  recent_sales_units_per_day: [42, 51, 47, 60, 58, 71, 78, 84, 92, 88, 95, 110, 118, 125],
  on_hand_units: 480,
  lead_time_days: 7,
  case_pack_size: 24,
  external_signals: [
    "Promotional email scheduled for next Tuesday",
    "Competitor stockout reported in same region",
  ],
};

console.error(`Analyzing SKU: ${input.sku}`);
const start = performance.now();

const result = await recommendReorder(input);

const elapsed = ((performance.now() - start) / 1000).toFixed(1);
console.error(`Done in ${elapsed}s (confidence: ${result.confidence})`);
console.log(JSON.stringify(result, null, 2));
