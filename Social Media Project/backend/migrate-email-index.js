// Run once on legacy databases with: node --env-file=.env migrate-email-index.js
const mongoose = require("mongoose");
const assert = require("node:assert/strict");
const connect = require("./src/db/db");

async function migrate() {
  await connect();
  const users = mongoose.connection.db.collection("users");
  const indexes = await users.indexes();
  const legacy = indexes.find((index) => index.name === "email_1");
  if (!legacy || legacy.sparse || legacy.partialFilterExpression) {
    console.log("No legacy email index to replace.");
    return;
  }
  assert.deepEqual(legacy.key, { email: 1 });
  assert.equal(legacy.unique, true);
  assert.ok(!legacy.collation && !legacy.hidden);
  assert.ok(
    indexes.some(
      (index) =>
        index.unique &&
        index.key.username === 1 &&
        Object.keys(index.key).length === 1 &&
        !index.partialFilterExpression,
    ),
  );
  const name = "unique_email_when_present";
  const partialFilterExpression = { email: { $exists: true } };
  // Keep the old constraint in place until the new one is ready.
  await users.createIndex(
    { email: 1 },
    { name, unique: true, partialFilterExpression },
  );
  const replacement = (await users.indexes()).find(
    (index) => index.name === name,
  );
  assert.equal(replacement.unique, true);
  assert.deepEqual(replacement.key, legacy.key);
  assert.deepEqual(
    replacement.partialFilterExpression,
    partialFilterExpression,
  );
  await users.dropIndex(legacy.name);
  console.log("Replaced legacy email index. No user documents written.");
}

migrate()
  .catch((error) => {
    console.error("Index migration failed", error.codeName || error.name);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
