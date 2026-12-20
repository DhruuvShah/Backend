const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
  role: { type: String, enum: ["user", "model"], required: true },
  stopped: { type: Boolean, default: false },
  content: { type: String, required: true }
}, { timestamps: true });
schema.index({ user: 1, chat: 1, _id: 1 });
module.exports = mongoose.model("Message", schema);
