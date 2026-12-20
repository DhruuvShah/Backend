const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const options = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" };
function signIn(res, user, status) {
  const { _id, email, fullName } = user;
  const token = jwt.sign({ id: _id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, { ...options, maxAge: 604800000 });
  res.status(status).json({ user: { _id, email, fullName } });
}

function credentials(req, res, next) {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Use a valid email and a password of at least 8 characters (maximum 72 bytes)." });
  }
  req.body.email = email.trim().toLowerCase();
  next();
}

async function register(req, res) {
  const { email, password, fullName } = req.body;
  const names = [fullName?.firstName, fullName?.lastName];
  if (!names.every(n => typeof n === "string" && n.trim() && n.trim().length <= 60)) {
    return res.status(400).json({ message: "Enter your first and last name." });
  }
  const user = await User.create({
    email, password: await bcrypt.hash(password, 12),
    fullName: { firstName: names[0].trim(), lastName: names[1].trim() }
  });
  signIn(res, user, 201);
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  signIn(res, user, 200);
}

function logout(req, res) {
  res.clearCookie("token", options).json({ user: null });
}
module.exports = { credentials, register, login, logout };
