const Chat = require("../models/chat.model");
const Message = require("../models/message.model");
const { isObjectIdOrHexString } = require("mongoose");

async function ownedChat(user, id) {
  if (typeof id !== "string" || !isObjectIdOrHexString(id)) return null;
  return Chat.findOne({ _id: id, user });
}

async function create(req, res) {
  const title = req.body?.title;
  if (typeof title !== "string" || !title.trim() || title.length > 100) {
    return res.status(400).json({ message: "Please enter a short chat title." });
  }
  res.status(201).json({ chat: await Chat.create({ user: req.user._id, title: title.trim() }) });
}

async function list(req, res) {
  res.json({ chats: await Chat.find({ user: req.user._id }).sort({ lastActivity: -1 }) });
}

async function history(req, res) {
  const user = req.user._id;
  const chat = await ownedChat(user, req.params.id);
  if (!chat) return res.status(404).json({ message: "Chat unavailable." });
  res.json({ messages: await Message.find({ user, chat: chat._id }).sort({ _id: 1 }) });
}
module.exports = { ownedChat, create, list, history };
