import express from "express";
import dotenv from 'dotenv';
import cors from 'cors';
import { startBinanceTicker, setupUserWsServer } from "./ws/binance-ticker";
import http from "http";

// route imports
import authRouter from "./routes/auth.routes";
import { connectDB } from "./db/connectDB";
import marketRouter from "./routes/maket.routes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT!) || 5000;

const MONGO_URI = process.env.MONGO_URI!;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not defined");
  process.exit(1);
}

export const priceStore = new Map<string, number>();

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

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/market", marketRouter);

async function startServer() {
  try {
    await connectDB(MONGO_URI);

    const server = http.createServer(app);

    // Start Binance WS (client)
    startBinanceTicker(priceStore);

    // Start User WS Server
    setupUserWsServer(server);

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // shutting down the server gracefully
    const shutdown = async () => {
      console.log("\nShutting down...");
      server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
}

startServer();