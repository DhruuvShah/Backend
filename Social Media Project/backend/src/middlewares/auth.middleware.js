const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

module.exports = async function authMiddleware(req, res, next) {
  let decoded;
  try {
    decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      maxAge: "7d",
    });
  } catch {
    return res.status(401).json({ message: "Please sign in again." });
  }
  req.user = await User.findById(decoded.id).select("_id username");
  if (!req.user)
    return res.status(401).json({ message: "Please sign in again." });
  next();
};
