const test = require("node:test");
const assert = require("node:assert/strict");
const generateCaption = require("./src/service/ai.service");

process.env.GEMINI_API_KEY = "test-only";
process.env.GEMINI_MODEL = "gemini-3.8-flash";
process.env.GEMINI_FALLBACK_MODEL = "gemini-3.7-flash";

for (const statuses of [
  [504, 200],
  [503, 200],
  [503, 503, 200],
  [503, 503, 503],
  [400],
]) {
  test("Gemini responses " + statuses.join(", "), async (t) => {
    const calls = [];
    t.mock.method(globalThis, "fetch", async (url) => {
      const status = statuses[calls.length];
      calls.push(String(url).split("/models/")[1].split(":")[0]);
      return Response.json(
        status === 200
          ? {
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          caption: "Sunset",
                          hashtags: ["#GoldenHour", "Sky Art", "SkyArt"],
                        }),
                      },
                    ],
                  },
                },
              ],
            }
          : { error: { code: status, message: "Simulated error" } },
        { status },
      );
    });
    const result = generateCaption("AA==", "image/png");
    if (statuses.at(-1) === 200)
      assert.equal(await result, "Sunset\n\n#GoldenHour #SkyArt");
    else await assert.rejects(result, { status: statuses.at(-1) });
    assert.deepEqual(
      calls,
      ["gemini-3.8-flash", "gemini-3.8-flash", "gemini-3.7-flash"].slice(
        0,
        statuses.length,
      ),
    );
  });
}
