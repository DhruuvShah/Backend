const mongoose = require("mongoose");
const name = { type: String, required: true, maxlength: 60 };
module.exports = mongoose.model("User", new mongoose.Schema({
  fullName: { firstName: name, lastName: name },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true, select: false }
}, { timestamps: true }));
