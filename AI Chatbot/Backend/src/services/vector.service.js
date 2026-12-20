const { Pinecone } = require("@pinecone-database/pinecone");
const { embed } = require("./ai.service");
const Message = require("../models/message.model");
let index;

function memory(user) {
  const { PINECONE_API_KEY: apiKey, PINECONE_INDEX: name } = process.env;
  if (!apiKey || !name) return null;
  index ??= new Pinecone({ apiKey }).index(name);
  return index.namespace(String(user));
}

async function recall(user, content) {
  const store = memory(user);
  if (!store) return { memories: [] };
  const vector = await embed(content);
  const { matches } = await store.query({ vector, topK: 3 });
  const ids = matches.map(hit => hit.id).filter(id => /^[a-f0-9]{24}$/i.test(id));
  const messages = await Message.find({ user, _id: { $in: ids } }).lean();
  return { memories: messages, vector };
}

async function remember(message, vector) {
  const store = memory(message.user);
  if (store) {
    const values = vector ?? await embed(message.content);
    await store.upsert([{ id: String(message._id), values }]);
  }
}
module.exports = { recall, remember };
