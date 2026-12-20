const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const cookies = require("cookie-parser")();

async function sessionUser(token) {
  if (!token) return null;
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  return User.findById(claims.id).select("fullName email");
}

async function authenticate(req, res, next) {
  req.user = await sessionUser(req.cookies.token);
  if (!req.user) return res.status(401).json({ message: "Please sign in." });
  next();
}
module.exports = { cookies, authenticate, sessionUser };
