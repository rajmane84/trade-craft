import { z } from "zod";

export const SymbolParamSchema = z.object({
  symbol: z.string().min(1, "Symbol is required").toUpperCase(),
});

export const CandleQuerySchema = z.object({
  interval: z.enum(["1m", "5m", "1h", "1d"]).default("1m"),
  limit: z.preprocess(
    (val) => parseInt(val as string, 10),
    z.number().min(1).max(500).default(500)
  ),
});