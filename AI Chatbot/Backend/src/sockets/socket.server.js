const { Server } = require("socket.io");
const { setTimeout: pause } = require("node:timers/promises");
const { cookies, sessionUser } = require("../middlewares/auth.middleware");
const { ownedChat } = require("../controllers/chat.controller");
const Message = require("../models/message.model");
const { generate } = require("../services/ai.service");
const { recall, remember } = require("../services/vector.service");
const { validPrompt, context } = require("../services/conversation");

function memoryWarning() {
  console.warn("Long-term memory unavailable.");
}

async function answer(chat, content, signal, emit) {
  const filter = { user: chat.user, chat: chat._id };
  const contextReady = Promise.all([
    Message.find(filter).sort({ _id: -1 }).limit(20).lean(),
    recall(chat.user, content).catch(() => { memoryWarning(); return { memories: [] }; })
  ]);
  const cancelled = new Promise(resolve => signal.addEventListener("abort", () => resolve(null), { once: true }));
  const result = await Promise.race([contextReady, cancelled]);
  if (!result || signal.aborted) return "";
  const [history, { memories, vector }] = result;
  let reply = "", carry = "";
  // Gemini chunks may split words. Keep the last fragment until the next chunk.
  async function flush(text, final = false) {
    const words = (carry + text).match(/\s+|\S+\s*/gu) || [];
    carry = !final && words.length && !/\s$/.test(words.at(-1)) ? words.pop() : "";
    for (const word of words) {
      signal.throwIfAborted();
      reply += word;
      emit(word);
      await pause(24, undefined, { signal });
    }
  }
  try {
    await Promise.race([
      generate(context(history.reverse(), memories, content), signal, flush),
      cancelled
    ]);
    signal.throwIfAborted();
    await flush("", true);
  } catch (err) {
    if (!signal.aborted) throw err;
  }
  if (!reply.trim()) {
    if (signal.aborted) return "";
    throw new Error("Empty response");
  }
  const pair = await Message.insertMany([
    { ...filter, role: "user", content },
    { ...filter, role: "model", content: reply, stopped: signal.aborted }
  ]);
  await chat.updateOne({ lastActivity: new Date() });
  remember(pair[0], vector).catch(memoryWarning);
  if (!signal.aborted) remember(pair[1]).catch(memoryWarning);
  return reply;
}

module.exports = function initSockets(server) {
  const io = new Server(server, {
    maxHttpBufferSize: 65536,
    allowRequest(req, done) {
      const origin = req.headers.origin;
      done(null, !origin || origin === "https://" + req.headers.host || origin === "http://" + req.headers.host);
    }
  });
  io.engine.use(cookies);
  io.use(async (socket, next) => {
    try {
      const user = await sessionUser(socket.request.cookies.token);
      if (user) return next();
    } catch { /* reject failed authentication */ }
    next(new Error("Please sign in again."));
  });

  const busy = new Set();
  io.on("connection", socket => {
    let active;
    socket.on("ai-stop", data => {
      if (active && data?.requestId === active.requestId) active.controller.abort();
    });
    socket.on("disconnect", () => active?.controller.abort());
    socket.on("ai-message", async payload => {
      const { chat, content, requestId } = payload || {};
      const fail = message => socket.emit("ai-error", { chat, requestId, message });
      if (!validPrompt(content)) return fail("Enter up to 8,000 characters.");
      if (active) return fail("A reply is already in progress.");
      const controller = new AbortController();
      active = { requestId, controller };
      try {
        const user = await sessionUser(socket.request.cookies.token);
        if (!user) return fail("Session expired. Please sign in again.");
        const thread = await ownedChat(user._id, chat);
        if (!thread) return fail("Chat unavailable.");
        const id = String(thread._id);
        if (busy.has(id)) return fail("This chat is already generating a reply.");
        busy.add(id);
        try {
          const reply = controller.signal.aborted ? "" : await answer(thread, content.trim(), controller.signal,
            text => socket.emit("ai-delta", { chat, requestId, text }));
          socket.emit("ai-response", { chat, requestId, content: reply, stopped: controller.signal.aborted });
        } finally {
          busy.delete(id);
        }
      } catch (error) {
        if (error.status === 429) return fail("The request limit was reached. Wait a little before retrying.");
        fail("Could not generate a reply. Check the AI configuration and try again.");
      } finally {
        active = null;
      }
    });
  });
};
