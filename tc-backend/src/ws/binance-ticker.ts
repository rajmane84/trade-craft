import WebSocket from "ws";

const BINANCE_WS = "wss://stream.binance.com:9443/ws/!ticker@arr";

/**
 * Starts Binance ticker websocket and updates the provided store
 * @param {Map} priceStore - Map to store latest ticker data
 */
export function startBinanceTicker(priceStore: Map<any, any>) {
  let ws;

  const connect = () => {
    ws = new WebSocket(BINANCE_WS);

    ws.on("open", () => {
      console.log("✅ Connected to Binance WebSocket");
    });

    ws.on("message", (data) => {
      try {
        const tickers = JSON.parse(data.toLocaleString());
        
        // @ts-ignore
        tickers.forEach((ticker) => {
          priceStore.set(ticker.s, {
            symbol: ticker.s,
            price: ticker.c,
            change24h: ticker.p,
            volume: ticker.v,
            high24h: ticker.h,
            low24h: ticker.l,
            bid: ticker.b,
            ask: ticker.a,
            updatedAt: Date.now()
          });
        });
      } catch (err) {
        console.error("❌ Error parsing Binance data", err);
      }
    });

    ws.on("close", () => {
      console.warn("⚠️ Binance WS closed. Reconnecting in 5s...");
      setTimeout(connect, 5000);
    });

    ws.on("error", (err) => {
      console.error("❌ Binance WS error", err);
    });
  };

  connect();
}