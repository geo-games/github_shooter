// Egyszerű WebSocket alapú signaling server GDevelophoz
const WebSocket = require("ws");
const PORT = process.env.PORT || 8080;

const wss = new WebSocket.Server({ port: PORT });
console.log("Signaling server fut a porton:", PORT);

let clients = [];

wss.on("connection", (ws) => {
  console.log("Új kliens csatlakozott.");
  clients.push(ws);

  ws.on("message", (message) => {
    // Minden üzenetet továbbítunk a többieknek
    for (let client of clients) {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message.toString());
      }
    }
  });

  ws.on("close", () => {
    console.log("Kliens kilépett.");
    clients = clients.filter((c) => c !== ws);
  });
});
