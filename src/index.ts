import { recommendReorder } from "./recommend.js";

const result = await recommendReorder({
  sku: "WIDGET-RED-12OZ",
  recent_sales_units_per_day: [42, 51, 47, 60, 58, 71, 78, 84, 92, 88, 95, 110, 118, 125],
  on_hand_units: 480,
  lead_time_days: 7,
  case_pack_size: 24,
  external_signals: [
    "Promotional email scheduled for next Tuesday",
    "Competitor stockout reported in same region",
  ],
});

console.log(JSON.stringify(result, null, 2));
