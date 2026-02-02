// routes/market.routes.js
import express from "express";
import {
  getMarkets,
  getMarketSymbol,
  getTicker,
  getCandles
} from "../controllers/market.controller.js";

const marketRouter = express.Router();

marketRouter.get("/", getMarkets);
marketRouter.get("/:symbol/ticker", getTicker);
marketRouter.get("/:symbol/candles", getCandles);
marketRouter.get("/:symbol", getMarketSymbol);

export default marketRouter;
