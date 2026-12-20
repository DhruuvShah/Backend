const path = require("node:path");
require("dotenv").config({ quiet: true, path: path.join(__dirname, "../.env") });
const http = require("node:http");
const connectDB = require("./src/db/db");
const app = require("./src/app");
const initSockets = require("./src/sockets/socket.server");

async function start() {
  const required = ["MONGO_URI", "JWT_SECRET", "GEMINI_API_KEY"];
  const missing = required.filter(key => !process.env[key]?.trim());
  if (missing.length) {
    console.error("Missing settings:", missing.join(", "));
    process.exitCode = 1;
    return;
  }
  await connectDB();
  const server = http.createServer(app);
  initSockets(server);
  const port = Number(process.env.PORT || 3000);
  server.listen(port, "127.0.0.1", () => console.log("Echo listening on port", port));
}

start().catch(() => {
  console.error("Startup failed. Check database access and service configuration.");
  process.exit(1);
});
