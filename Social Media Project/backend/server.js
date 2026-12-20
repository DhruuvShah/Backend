require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/db/db");

async function start() {
  if (!process.env.JWT_SECRET || !process.env.MONGO_URI)
    throw new Error("Missing configuration");
  await connectDB();
  const port = process.env.PORT || 3010;
  app.listen(port, () => console.log("Stillnote listening on port", port));
}
start().catch((error) => {
  console.error(
    "Startup failed. Check JWT_SECRET, MONGO_URI and database connectivity.",
    error.name,
  );
  process.exitCode = 1;
});
