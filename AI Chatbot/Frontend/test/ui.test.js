import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { submitOnEnter } from "../src/components/keyboard.js";
import chat, { actions as a } from "../src/store/chatSlice.js";

test("all SVG references and literal component IDs resolve uniquely", () => {
  const root = new URL("../", import.meta.url);
  const components = readdirSync(new URL("src/components/",root)).filter(f => f.endsWith(".jsx"));
  const ui = ["index.html", "src/App.jsx", ...components.map(f => "src/components/" + f)]
    .map(file => readFileSync(new URL(file, root), "utf8")).join("\n");
  const ids = [...ui.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of ui.matchAll(/href="#(\w+)"/g)) assert.ok(ids.includes(id), id);
});

test("Enter submits once while Shift+Enter, repeat and composition do not", () => {
  let submissions = 0;
  const form = { requestSubmit() { submissions++; } };
  for (const extra of [{ shiftKey:true }, { nativeEvent:{ isComposing:true } }, { repeat:true }, { keyCode:229 }, {}]) {
    submitOnEnter({ key:"Enter", currentTarget:{ form }, preventDefault(){}, ...extra });
  }
  assert.equal(submissions, 1);
});

const thread = { _id:"mine", title:"Example" };
function pending() {
  return [a.draft("hello"), a.begin("one"), a.sent(thread)]
    .reduce(chat, chat(undefined, a.loading(false)));
}

test("streams only the current request and retains a stopped partial response", () => {
  const id = { chat:"mine", requestId:"one" };
  let state = pending();
  state = chat(state, a.delta({ ...id, requestId:"old", text:"wrong" }));
  state = chat(state, a.delta({ ...id, chat:"other", text:"wrong" }));
  state = chat(state, a.delta({ ...id, text:"Hello" }));
  state = chat(state, a.stopping());
  state = chat(state, a.delta({ ...id, text:"world" }));
  assert.equal(state.turn.output, "Hello");
  state = chat(state, a.finish({ ...id, stopped:true, content:"Hello" }));
  assert.equal(state.turn, null);
  assert.deepEqual(state.messages.map(m => m.content), ["hello", "Hello"]);
  assert.ok(state.messages[1].stopped);
});

test("failed or empty replies restore the original prompt without duplicate bubbles", () => {
  for (const result of [{message:"Offline"}, {stopped:true,content:""}]) {
    const state = chat(pending(), a.finish({ chat:"mine",requestId:"one", ...result }));
    assert.equal(state.draft, "hello");
    assert.equal(state.messages.length, 0);
    assert.equal(state.turn, null);
  }
});

test("sign-in keeps guest draft and a new chat clears current messages", () => {
  let state = chat(undefined, a.draft("draft"));
  state = chat(state, a.account({ fullName:{firstName:"Test"} }));
  assert.equal(state.draft, "draft");
  state = chat(state, a.selected({chat:thread,messages:[{role:"user",content:"hi"}]}));
  assert.equal(state.current._id, thread._id);
  state = chat(state, a.selected({chat:null,messages:[]}));
  assert.equal(state.messages.length, 0);
  assert.equal(state.current, null);
});
