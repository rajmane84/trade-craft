import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage, Server } from "http";
import { priceStore } from "..";

const BINANCE_WS = "wss://stream.binance.com:9443/ws/!ticker@arr";
const subscriptions: Map<string, Set<WebSocket>> = new Map();

type ActionType = "SUBSCRIBE" | "UNSUBSCRIBE";

interface ClientMessage {
  type: ActionType;
  symbol: string;
}

export function setupUserWsServer(server: Server) {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws: WebSocket, request: IncomingMessage) => {
    console.log(`New client connected from ${request.socket.remoteAddress}`);

    ws.on("message", (message: Buffer) => {
      try {
        const data: ClientMessage = JSON.parse(message.toString());
        const { type, symbol } = data;

        if (!symbol) return;

        if (type === "SUBSCRIBE") {
          if (!subscriptions.has(symbol)) {
            subscriptions.set(symbol, new Set());
          }
          subscriptions.get(symbol)?.add(ws);

          const lastPrice = priceStore.get(symbol);
          if (lastPrice) {
            ws.send(JSON.stringify({ type: "SNAPSHOT", data: lastPrice }));
          }

          console.log(`Client subscribed to ${symbol}`);
        }

        if (type === "UNSUBSCRIBE") {
          subscriptions.get(symbol)?.delete(ws);

          // Optional: Remove the symbol key if no one is listening anymore
          if (subscriptions.get(symbol)?.size === 0) {
            subscriptions.delete(symbol);
          }
          console.log(`Client unsubscribed from ${symbol}`);
        }
      } catch (err) {
        console.error("Failed to parse client message:", err);
      }
    });

    ws.on("close", () => {
      subscriptions.forEach((clients, symbol) => {
        clients.delete(ws);
        if (clients.size === 0) {
          subscriptions.delete(symbol);
        }
      });
      console.log("Client disconnected and cleaned up");
    });

    ws.on("error", (err) => console.error("Client WS Error:", err));
  });
}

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

        tickers.forEach((ticker: any) => {
          const symbol = ticker.s;

          const tickerUpdate = {
            symbol: symbol,
            price: ticker.c,
            change24h: ticker.p,
            volume: ticker.v,
            high24h: ticker.h,
            low24h: ticker.l,
            bid: ticker.b,
            ask: ticker.a,
            updatedAt: Date.now(),
          };

          // 1. Update the global price store (for REST API or internal use)
          priceStore.set(symbol, tickerUpdate);

          // 2. BROADCAST: Check if any users are subscribed to THIS specific symbol
          const interestedClients = subscriptions.get(symbol);

          if (interestedClients && interestedClients.size > 0) {
            const payload = JSON.stringify({
              stream: "ticker",
              data: tickerUpdate,
            });

            interestedClients.forEach((client) => {
              // Only send if the user's connection is still open
              if (client.readyState === WebSocket.OPEN) {
                client.send(payload);
              }
            });
          }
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
