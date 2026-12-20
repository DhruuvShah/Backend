const User = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

function authenticate(register) {
  return async (req, res) => {
    const { username, password } = req.body || {};
    if (
      typeof username !== "string" ||
      !username.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: "Enter your username and password." });
    }
    if (register && (password.length < 8 || Buffer.byteLength(password) > 72)) {
      return res
        .status(400)
        .json({
          message:
            "Use at least 8 characters and at most 72 bytes for your password.",
        });
    }
    let user;
    if (register) {
      try {
        user = await User.create({
          username,
          password: await bcrypt.hash(password, 10),
        });
      } catch (error) {
        if (error.code === 11000 && error.keyPattern?.username)
          return res.status(409).json({ message: "That username is taken." });
        throw error;
      }
    } else {
      user = await User.findOne({ username });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res
          .status(401)
          .json({ message: "Incorrect username or password." });
      }
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 604800000,
    });
    res
      .status(register ? 201 : 200)
      .json({ user: { id: user._id, username: user.username } });
  };
}
module.exports = {
  loginController: authenticate(false),
  registerController: authenticate(true),
};
