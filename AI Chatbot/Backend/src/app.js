const express = require("express");
const path = require("node:path");
const { cookies, authenticate } = require("./middlewares/auth.middleware");

const app = express();
app.disable("x-powered-by");
app.get("/highlight.min.js", (req, res) => {
  res.sendFile(path.join(__dirname, "../node_modules/@highlightjs/cdn-assets/highlight.min.js"));
});
app.use(express.static(path.resolve(__dirname, "../../Frontend/dist")));
app.use("/api", cookies, express.json({ limit: "48kb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && !req.is("application/json")) {
    return res.status(415).json({ message: "Expected JSON." });
  }
  next();
});
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/chat", authenticate, require("./routes/chat.routes"));
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: "Email already registered." });
  if (err.status === 400 || err.status === 413) {
    return res.status(err.status).json({ message: "Invalid request or too much text." });
  }
  res.status(500).json({ message: "Could not complete request. Please try again." });
});
module.exports = app;
