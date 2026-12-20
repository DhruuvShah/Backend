const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { context, validPrompt } = require("../src/services/conversation");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("prompt validation rejects blank, oversized and structured payloads", () => {
  for (const input of ["  ", null, {}, 1, "a".repeat(8001)]) assert.equal(validPrompt(input), false);
  assert.equal(validPrompt("a".repeat(8000)), true);
});

test("uses the last 20 messages in order and appends the prompt once", () => {
  const history = Array.from({ length: 24 }, (_, i) => ({
    _id: i, content: String(i), role: i % 2 ? "model" : "user"
  }));
  const result = context(history, [history[23], history[0]], "next");
  assert.equal(result.length, 22);
  assert.equal(result[0].parts[0].text, 'Past excerpts: ["0"]');
  assert.equal(result[1].parts[0].text, "4");
  assert.equal(result.at(-2).parts[0].text, "23");
  assert.equal(result.at(-1).parts[0].text, "next");
});

// Load only our handler with in-memory substitutes for external services.
function fixture(generate = async (contents, signal, push) => {
  await push(contents.at(-1).parts[0].text);
  await push("!");
}) {
  const events = [], handlers = {}, saved = [];
  const socket = {
    request: { cookies: {} },
    on(event, callback) { handlers[event] = callback; },
    emit(event, payload) { events.push({ event, payload }); }
  };
  class Server {
    engine = { use() {} };
    use() {}
    on(event, callback) { callback(socket); }
  }
  const mocks = {
    "socket.io": { Server },
    "node:timers/promises": require("node:timers/promises"),
    "../middlewares/auth.middleware": { sessionUser: async () => ({ _id: "owner" }) },
    "../controllers/chat.controller": {
      ownedChat: async (user, id) => id === "mine" && { _id: id, user, updateOne: async () => {} }
    },
    "../models/message.model": {
      find: () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) }),
      async insertMany(pair) { saved.push(...pair); return pair; }
    },
    "../services/ai.service": { generate },
    "../services/vector.service": { recall: async () => ({ memories: [] }), remember: async () => {} },
    "../services/conversation": { validPrompt, context }
  };
  const mod = {};
  vm.runInNewContext(read("src/sockets/socket.server.js"), { module: mod, AbortController, require: id => mocks[id] });
  mod.exports({});
  return { events, saved, send: handlers["ai-message"], stop: handlers["ai-stop"], disconnect: handlers.disconnect };
}

test("denied chat produces an error without a write", async () => {
  const { send, saved, events } = fixture();
  await send({ chat: "other", content: "hello" });
  assert.equal(events[0].event, "ai-error");
  assert.equal(saved.length, 0);
});

test("successful turn stores both roles and routes the response to its chat", async () => {
  const { send, saved, events } = fixture();
  await send({ chat: "mine", content: " hello " });
  assert.deepEqual(saved.map(m => m.role), ["user", "model"]);
  assert.ok(saved.every(m => m.user === "owner" && m.chat === "mine"));
  assert.equal(events[0].event, "ai-delta");
  assert.equal(events[0].payload.chat, "mine");
  assert.equal(events[0].payload.text, "hello!");
  assert.equal(events.at(-1).event, "ai-response");
  assert.equal(events.at(-1).payload.content, "hello!");
});

test("word boundaries and whitespace survive split chunks", async () => {
  const { send, events, saved } = fixture(async (_, signal, push) => {
    await push("First wo");
    await push("rd\n  second.\n");
  });
  await send({ chat: "mine", content: "go", requestId: "one" });
  assert.deepEqual(events.slice(0,-1).map(e => e.payload.text), ["First ", "word\n  ", "second.\n"]);
  assert.equal(saved[1].content, "First word\n  second.\n");
});

test("only the active request stops and its partial reply is saved", async () => {
  const { send, stop, events, saved } = fixture(async (_, signal, push) => {
    stop({ requestId: "old" });
    await push("First ");
    stop({ requestId: "one" });
    await push("later ");
  });
  await send({ chat: "mine", content: "go", requestId: "one" });
  assert.equal(events.at(-1).payload.stopped, true);
  assert.equal(saved[1].stopped, true);
  assert.equal(saved[1].content, "First ");
});

test("stop before first word releases the chat without storing an empty reply", async () => {
  const { send, stop, events, saved } = fixture();
  const job = send({ chat: "mine", content: "go", requestId: "one" });
  stop({ requestId: "one" });
  await job;
  assert.equal(events[0].payload.stopped, true);
  assert.equal(saved.length, 0);
  await send({ chat: "mine", content: "again", requestId: "two" });
  assert.equal(saved.length, 2);
});

test("Pinecone recall scopes both stores to the same user and reuses embeddings", async () => {
  const id = "ab".repeat(12);
  let filter, namespace, stored, embeddings = 0;
  const store = {
    async query(options) {
      assert.equal(options.topK, 3);
      return { matches: [{ id }, { id: "invalid" }] };
    },
    async upsert(records) { stored = records; }
  };
  class Pinecone {
    index() { return { namespace(user) { namespace = user; return store; } }; }
  }
  const mocks = {
    "@pinecone-database/pinecone": { Pinecone },
    "./ai.service": { embed: async () => { embeddings++; return [1]; } },
    "../models/message.model": { find(query) { filter = query; return { lean: async () => [] }; } }
  };
  const mod = {}, env = {};
  vm.runInNewContext(read("src/services/vector.service.js"), {
    module: mod, require: key => mocks[key], process: { env }
  });
  const { recall, remember } = mod.exports;
  await recall("owner", "hello");
  assert.equal(embeddings, 0);
  env.PINECONE_API_KEY = env.PINECONE_INDEX = "fixture";
  const result = await recall("owner", "hello");
  assert.equal(namespace, "owner");
  assert.equal(filter.user, "owner");
  assert.deepEqual([...filter._id.$in], [id]);
  await remember({ user: "owner", _id: id, content: "hello" }, result.vector);
  assert.equal(stored[0].id, id);
  assert.equal(embeddings, 1);
});

test("Gemini defaults to Flash-Lite and honors a model override", async () => {
  const mod = {}, env = {};
  class GoogleGenAI {
    models = { generateContentStream: async function* (options) {
      assert.ok(options.config.abortSignal);
      yield { text: options.model };
    } };
  }
  vm.runInNewContext(read("src/services/ai.service.js"), {
    module: mod, require: () => ({ GoogleGenAI }), process: { env }
  });
  const models = [];
  const run = () => mod.exports.generate([], new AbortController().signal, text => models.push(text));
  await run();
  env.GEMINI_MODEL = "override";
  await run();
  assert.deepEqual(models, ["gemini-3.1-flash-lite", "override"]);
});

