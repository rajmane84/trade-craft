import axios from "axios";
import { priceStore } from "../ws/index..js";
import type { Request, Response } from "express";
import { BINANCE_API } from "../constants";
import { asyncHandler } from "../utils/async-handler";
import { sendResponse } from "../utils/send-response.js";
import { SymbolParamSchema, CandleQuerySchema } from "../validators/market.schema";

// GET /markets
export const getMarkets = asyncHandler(async (req: Request, res: Response) => {
  const response = await axios.get(`${BINANCE_API}/exchangeInfo`);
  const symbols = response.data.symbols.map((s: any) => ({
    symbol: s.symbol,
    baseAsset: s.baseAsset,
    quoteAsset: s.quoteAsset,
    status: s.status,
  }));
  
  return sendResponse(res, 200, "Markets fetched", symbols);
});

// GET /market/:symbol
export const getMarketSymbol = asyncHandler(async (req: Request, res: Response) => {
  // Validate Params
  const { symbol } = SymbolParamSchema.parse(req.params);

  const response = await axios.get(`${BINANCE_API}/exchangeInfo`);
  const market = response.data.symbols.find(
    (s: any) => s.symbol === symbol
  );
  
  if (!market) {
    return sendResponse(res, 404, "Symbol not found", null, "NotFoundError");
  }

  return sendResponse(res, 200, "Symbol fetched", market);
});

// GET /ticker/:symbol
export const getTicker = asyncHandler(async (req: Request, res: Response) => {
  // Validate Params
  const { symbol } = SymbolParamSchema.parse(req.params);
  
  const ticker = priceStore.get(symbol);
  
  if (ticker === undefined) {
    return sendResponse(res, 404, "Ticker not found or not updated yet", null, "NotFoundError");
  }

  return sendResponse(res, 200, "Ticker fetched", { ticker });
});

// GET /candles/:symbol
export const getCandles = asyncHandler(async (req: Request, res: Response) => {
  // Validate both Params and Query
  const { symbol } = SymbolParamSchema.parse(req.params);
  const { interval, limit } = CandleQuerySchema.parse(req.query);

  const response = await axios.get(`${BINANCE_API}/klines`, {
    params: {
      symbol,
      interval,
      limit,
    },
  });

  const candles = response.data.map((c: any) => ({
    openTime: c[0],
    open: c[1],
    high: c[2],
    low: c[3],
    close: c[4],
    volume: c[5],
    closeTime: c[6],
    quoteAssetVolume: c[7],
    numberOfTrades: c[8],
    takerBuyBaseAssetVolume: c[9],
    takerBuyQuoteAssetVolume: c[10],
    ignore: c[11],
  }));

  return sendResponse(res, 200, "Candles fetched", candles);
});