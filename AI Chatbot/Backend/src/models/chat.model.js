const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, maxlength: 100 },
  lastActivity: { type: Date, default: Date.now }
}, { timestamps: true });
schema.index({ user: 1, lastActivity: -1 });
module.exports = mongoose.model("Chat", schema);
