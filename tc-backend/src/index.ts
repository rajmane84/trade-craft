import express from "express";
import dotenv from 'dotenv';
import cors from 'cors';
import { startBinanceTicker } from "./ws/binance-ticker";

dotenv.config();

const app = express();
const PORT = 5000 | Number(process.env.PORT!);

// Shared in-memory store
const priceStore = new Map();

// Start Binance WS
startBinanceTicker(priceStore);

let CORS_ORIGIN;
if(process.env.NODE_ENV === "production"){
    CORS_ORIGIN = process.env.CORS_ORIGIN!;
} else {
    CORS_ORIGIN = "*"
}

app.use(
  cors({
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
    origin: CORS_ORIGIN,
  }),
);
app.use(express.json());
app.use(express.urlencoded());

app.get("/", (req, res) => {
    return res.send("Hello world")
})

app.get("/test", (req, res) => {
  res.json({
    message: "Server is running",
    storedSymbols: priceStore.size
  });
});

// Get BTC price
app.get("/btc", (req, res) => {
  const btc = priceStore.get("BTCUSDT");

  if (!btc) {
    return res.status(503).json({ message: "Data not ready yet" });
  }

  res.json(btc);
});

app.get("/stocks/:symbol", (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const data = priceStore.get(symbol);

  if (!data) {
    return res.status(404).json({ message: "Symbol not found" });
  }

  res.json(data);
});

app.listen(PORT, () => {
    console.log(`Server started on PORT ${PORT}`);
})