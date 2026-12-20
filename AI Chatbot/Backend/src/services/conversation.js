function validPrompt(content) {
  return typeof content === "string" && content.length <= 8000 && !!content.trim();
}

function context(history, memories, prompt) {
  const recent = history.slice(-20);
  const seen = new Set(recent.map(m => String(m._id)));
  const excerpts = memories.filter(m => !seen.has(String(m._id)))
    .map(m => m.content.slice(0, 1500));
  const contents = [];
  if (excerpts.length) {
    contents.push({ role: "user", parts: [{ text: "Past excerpts: " + JSON.stringify(excerpts) }] });
  }
  for (const { role, content } of recent) {
    if (!contents.length && role === "model") continue;
    contents.push({ role, parts: [{ text: content }] });
  }
  contents.push({ role: "user", parts: [{ text: prompt }] });
  return contents;
}

module.exports = { validPrompt, context };
