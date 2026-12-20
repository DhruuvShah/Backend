const express = require("express");
const authRoutes = require("./routes/auth.routes");
const postRoutes = require("./routes/post.routes");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === "LIMIT_FILE_SIZE")
    return res.status(413).json({ message: "Choose an image up to 5 MB." });
  if (error.name === "MulterError" || error.status === 400)
    return res.status(400).json({ message: "Invalid request." });
  console.error("Request failed", error.name);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});
module.exports = app;
