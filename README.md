# demand-sensing-inventory-optimization

AI-powered demand forecasting and reorder recommendations for supply chain management. Uses Claude to analyze sales trends, external signals, and inventory levels to produce actionable restocking decisions.

## How it works

1. Feed in a SKU's recent daily sales history, current on-hand inventory, supplier lead time, and case pack size
2. Optionally include external demand signals (promotions, competitor stockouts, weather, etc.)
3. Claude analyzes the data and returns a structured recommendation with reorder quantity, safety stock, forecast, and confidence level

## Quick start

```bash
npm install
cp .env.example .env  # add your ANTHROPIC_API_KEY
npm start             # analyze default SKU
npx tsx src/index.ts CUSTOM-SKU-123  # analyze a specific SKU
```

Requires an `ANTHROPIC_API_KEY` environment variable.

## Architecture

```
src/
├── index.ts       # CLI entrypoint — accepts SKU arg, logs timing
└── recommend.ts   # Core logic — builds prompt, calls Claude, validates response
```

The recommendation engine uses Claude's structured output (Zod schema) to guarantee
valid JSON responses. Retries with exponential backoff on API overload. Model is
configurable via the `options` parameter.

## Example output

```json
{
  "sku": "WIDGET-RED-12OZ",
  "reorder_quantity": 1200,
  "recommended_safety_stock": 350,
  "forecast_horizon_days": 14,
  "forecast_units": 1680,
  "confidence": "high",
  "dominant_signal": "Strong upward sales trend reinforced by scheduled promotion",
  "rationale": "Sales trending from ~45 to ~120 units/day over 14 days..."
}
```

## Stack

- **TypeScript** with strict mode
- **Claude API** (Anthropic SDK) with structured output via Zod schemas
- **Zod** for runtime validation of AI responses

## License

MIT
