import axios from "axios";
import { priceStore } from "..";
import type { Request, Response } from "express";
import { BINANCE_API } from "../constants";

export interface SymbolInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  status: string;
  [key: string]: any; // include optional fields
}

export interface Candle {
  openTime: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  closeTime: number;
  quoteAssetVolume: string;
  numberOfTrades: number;
  takerBuyBaseAssetVolume: string;
  takerBuyQuoteAssetVolume: string;
  ignore: string;
}

// GET /markets
export const getMarkets = async (req: Request, res: Response) => {
  try {
    const response = await axios.get(`${BINANCE_API}/exchangeInfo`);
    const symbols: SymbolInfo[] = response.data.symbols.map((s: any) => ({
      symbol: s.symbol,
      baseAsset: s.baseAsset,
      quoteAsset: s.quoteAsset,
      status: s.status,
    }));
    res.json({ message: "Markets fetched", data: symbols });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch markets", error });
  }
};

// GET /market/:symbol
export const getMarketSymbol = async (
  req: Request<{ symbol: string }>,
  res: Response
) => {
  const { symbol } = req.params;
  try {
    const response = await axios.get(`${BINANCE_API}/exchangeInfo`);
    const market: SymbolInfo | undefined = response.data.symbols.find(
      (s: any) => s.symbol === symbol.toUpperCase()
    );
    if (!market)
      return res.status(404).json({ message: "Symbol not found" });

    res.json({ message: "Symbol fetched", data: market });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch symbol info", error });
  }
};

// GET /ticker/:symbol → live price from WS cache
export const getTicker = (
  req: Request<{ symbol: string }>,
  res: Response
) => {
  const { symbol } = req.params;
  const ticker = priceStore.get(symbol.toUpperCase());
  if (ticker === undefined)
    return res
      .status(404)
      .json({ message: "Ticker not found or not updated yet" });

  res.json({ message: "Ticker fetched", data: { symbol: symbol.toUpperCase(), price: ticker } });
};

// GET /candles/:symbol
export const getCandles = async (
  req: Request<
    { symbol: string },
    any,
    any,
    { interval?: string; limit?: string }
  >,
  res: Response
) => {
  const { symbol } = req.params;
  let { interval = "1m", limit = "500" } = req.query;

  const allowedIntervals = ["1m", "5m", "1h", "1d"];
  if (!allowedIntervals.includes(interval)) {
    return res.status(400).json({
      message: `Invalid interval. Allowed: ${allowedIntervals.join(", ")}`,
    });
  }

  const limitNum = Math.min(parseInt(limit, 10) || 500, 500);

  try {
    const response = await axios.get(`${BINANCE_API}/klines`, {
      params: {
        symbol: symbol.toUpperCase(),
        interval,
        limit: limitNum,
      },
    });

    const candles: Candle[] = response.data.map((c: any) => ({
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

    res.json({ message: "Candles fetched", data: candles });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch candles", error });
  }
};
