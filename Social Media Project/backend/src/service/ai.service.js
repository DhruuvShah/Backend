const { GoogleGenAI } = require("@google/genai");
const { setTimeout: wait } = require("node:timers/promises");

function formatCaption(response) {
  const { caption, hashtags } = JSON.parse(response);
  if (
    typeof caption !== "string" ||
    !caption.trim() ||
    !Array.isArray(hashtags)
  )
    throw new Error("Invalid caption");
  const body = caption.replace(/\s+/g, " ").trim();
  const tags = new Map();
  for (const value of hashtags) {
    if (typeof value !== "string") continue;
    const tag = value.replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
    if (tag) tags.set(tag.toLowerCase(), "#" + tag);
    if (tags.size === 3) break;
  }
  return [body, [...tags.values()].join(" ")].filter(Boolean).join("\n\n");
}

module.exports = async function generateCaption(data, mimeType) {
  const ai = new GoogleGenAI({ httpOptions: { timeout: 60000 } });
  const primary = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const fallback = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.7-flash";
  // Bound the whole retry sequence below the frontend's 90-second timeout.
  const abortSignal = AbortSignal.timeout(75000);
  const request = {
    contents: [
      { inlineData: { mimeType, data } },
      { text: "Caption this image." },
    ],
    config: {
      abortSignal,
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          caption: { type: "string" },
          hashtags: {
            type: "array",
            items: { type: "string" },
            minItems: 2,
            maxItems: 3,
          },
        },
        required: ["caption", "hashtags"],
      },
      systemInstruction: [
        "Write a ready-to-post caption in the photographer's voice.",
        "Anchor it in a distinctive visible detail. Do not invent names, places or events.",
        "Use one or two short conversational sentences, up to 28 words and at most one emoji.",
        "Skip generic slogans, labels, quotation marks, Markdown and hashtags in the caption.",
        "Provide two or three specific, distinct hashtags in CamelCase in the hashtags array.",
      ].join(" "),
    },
  };
  const models = [primary, primary, fallback];
  for (const [attempt, model] of models.entries()) {
    try {
      const response = await ai.models.generateContent({ ...request, model });
      const text = response.text?.trim();
      if (!text) throw new Error("Empty caption");
      return formatCaption(text);
    } catch (error) {
      if (![503, 504].includes(error.status) || attempt === models.length - 1)
        throw error;
      await wait(1000 * 2 ** attempt + Math.random() * 250, undefined, {
        signal: abortSignal,
      });
    }
  }
};
