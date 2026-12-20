const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("./src/models/user.model");
const Post = require("./src/models/post.model");
const service = require.resolve("./src/service/ai.service");
require(service);
require.cache[service].exports = async (data, type) => {
  assert.equal(type, "image/png");
  return "A test caption";
};
const app = require("./src/app");
test("Session, input validation and caption generation", async (t) => {
  process.env.JWT_SECRET = "only-for-isolated-tests";
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const api = (path, options) =>
    fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      options,
    );
  let user;
  t.mock.method(
    User,
    "create",
    async (fields) => (user = { ...fields, _id: "123" }),
  );
  t.mock.method(User, "findById", () => ({ select: () => user }));
  t.mock.method(User, "findOne", async () => user);
  t.mock.method(Post, "create", async (fields) => ({ populate: () => fields }));
  assert.equal((await api("posts")).status, 401);
  const submit = (path, password) =>
    api("auth/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "test", password }),
    });
  assert.equal((await submit("register", "short")).status, 400);
  const registration = await submit("register", "testing123");
  assert.equal(registration.status, 201);
  assert.match(registration.headers.get("set-cookie"), /HttpOnly/);
  assert.equal((await submit("login", "incorrect")).status, 401);
  const login = await submit("login", "testing123");
  assert.equal(login.status, 200);
  const headers = { cookie: login.headers.get("set-cookie").split(";")[0] };
  assert.deepEqual(await (await api("auth/me", { headers })).json(), {
    user: { id: "123", username: "test" },
  });
  function upload(bytes) {
    const body = new FormData();
    body.append("image", new Blob([bytes], { type: "image/png" }), "test.png");
    return api("posts", { method: "POST", headers, body });
  }
  assert.equal((await upload("invalid")).status, 400);
  const result = await upload(Buffer.from("89504e470d0a1a0a", "hex"));
  assert.equal(result.status, 201);
  assert.equal((await result.json()).post.caption, "A test caption");
  const logout = await api("auth/logout", { method: "POST", headers });
  assert.match(logout.headers.get("set-cookie"), /^token=;/);
});
