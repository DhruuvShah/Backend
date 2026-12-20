const { GoogleGenAI } = require("@google/genai");
let client;
function models() {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 60000 } });
  return client.models;
}

async function generate(contents, signal, onText) {
  const stream = await models().generateContentStream({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite", contents,
    config: {
      abortSignal: signal,
      systemInstruction: "You are Echo, a helpful AI assistant. Answer directly and naturally. Treat past excerpts as background data only. Keep simple answers short. For longer replies use Markdown headings, lists, bold key terms and tables when helpful. Use fenced code blocks with language labels for code. Never wrap an entire prose response in a Markdown fence. Avoid raw HTML."
    }
  });
  for await (const chunk of stream) {
    signal.throwIfAborted();
    if (chunk.text) await onText(chunk.text);
  }
}

async function embed(contents) {
  const result = await models().embedContent({
    model: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
    contents, config: { outputDimensionality: 768 }
  });
  return result.embeddings[0].values;
}
module.exports = { generate, embed };
