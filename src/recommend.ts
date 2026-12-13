import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ValidationError, RateLimitError } from "./errors.js";

const SYSTEM_PROMPT = `You are a supply-chain analyst. Given recent sales history, current on-hand inventory, lead time, and any external demand signals, produce a reorder recommendation. Be conservative when signals are weak. Prefer round case-pack quantities. Cite the dominant signal driving the recommendation.`;

const RecommendationSchema = z.object({
  sku: z.string(),
  reorder_quantity: z.number().int().nonnegative(),
  recommended_safety_stock: z.number().int().nonnegative(),
  forecast_horizon_days: z.number().int().positive(),
  forecast_units: z.number().nonnegative(),
  confidence: z.enum(["low", "medium", "high"]),
  dominant_signal: z.string(),
  rationale: z.string(),
});

export type Recommendation = z.infer<typeof RecommendationSchema>;

export interface DemandInput {
  sku: string;
  recent_sales_units_per_day: number[];
  on_hand_units: number;
  lead_time_days: number;
  case_pack_size: number;
  external_signals?: string[];
}

const client = new Anthropic();

/** Validate demand input fields before sending to the API. */
export function validateInput(input: DemandInput): void {
  if (!input.sku || input.sku.trim().length === 0) {
    throw new ValidationError("sku", "must be a non-empty string");
  }
  if (input.recent_sales_units_per_day.length === 0) {
    throw new ValidationError("recent_sales_units_per_day", "must not be empty");
  }
  if (input.recent_sales_units_per_day.some((v) => v < 0 || !Number.isFinite(v))) {
    throw new ValidationError("recent_sales_units_per_day", "all values must be finite non-negative numbers");
  }
  if (input.on_hand_units < 0) {
    throw new ValidationError("on_hand_units", "must be non-negative");
  }
  if (input.lead_time_days <= 0 || !Number.isInteger(input.lead_time_days)) {
    throw new ValidationError("lead_time_days", "must be a positive integer");
  }
  if (input.case_pack_size <= 0 || !Number.isInteger(input.case_pack_size)) {
    throw new ValidationError("case_pack_size", "must be a positive integer");
  }
}

export async function recommendReorder(
  input: DemandInput,
  options?: { model?: string; maxRetries?: number },
): Promise<Recommendation> {
  validateInput(input);
  const userText = buildUserMessage(input);
  const model = options?.model ?? "claude-sonnet-4-20250514";
  const maxRetries = options?.maxRetries ?? 2;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await client.messages.create({
        model,
        max_tokens: 16000,
        system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: userText }],
        ...zodOutputFormat(RecommendationSchema, "recommendation"),
      });
      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      if (!textBlock) {
        throw new Error(`model returned no text block (stop_reason=${response.stop_reason})`);
      }
      return RecommendationSchema.parse(JSON.parse(textBlock.text));
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const isRetryable =
        lastError.message.includes("overloaded") || lastError.message.includes("rate_limit");
      if (attempt < maxRetries && isRetryable) {
        const backoffMs = 1000 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      if (lastError.message.includes("rate_limit")) {
        throw new RateLimitError(Date.now() + 60_000);
      }
      throw lastError;
    }
  }
  throw lastError!;
}

export function buildUserMessage(input: DemandInput): string {
  const sales = input.recent_sales_units_per_day;
  if (sales.length === 0) throw new ValidationError("recent_sales_units_per_day", "must not be empty");
  const signals = input.external_signals ?? [];
  return [
    `SKU: ${input.sku}`,
    `Recent daily sales (oldest → newest): ${sales.join(", ")}`,
    `On-hand inventory: ${input.on_hand_units} units`,
    `Supplier lead time: ${input.lead_time_days} days`,
    `Case pack size: ${input.case_pack_size}`,
    signals.length > 0 ? `External signals:\n- ${signals.join("\n- ")}` : "External signals: none",
    "",
    "Produce the recommendation in the required schema.",
  ].join("\n");
}
