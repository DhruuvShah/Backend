// From backend: node scripts/import-covers.js "D:\Dhruv\Songs" [--apply]
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const ImageKit = require("imagekit");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const Song = require("../src/models/song.model");

const directory = process.argv[2];
const apply = process.argv.includes("--apply");
const folder = "/Song_Cover";
const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const kit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

function readCover(stem, file) {
  const jpg = path.join(directory, "Song Covers", stem + ".jpg");
  const bytes = fs.existsSync(jpg)
    ? fs.readFileSync(jpg)
    : execFileSync(
        "ffmpeg",
        [
          "-v",
          "error",
          "-i",
          file,
          "-map",
          "0:v:0",
          "-frames:v",
          "1",
          "-c:v",
          "copy",
          "-f",
          "image2pipe",
          "pipe:1",
        ],
        { windowsHide: true, maxBuffer: 10000000 },
      );
  if (
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    throw Error("Invalid JPEG for " + stem);
  return bytes;
}

async function run() {
  const local = new Map();
  for (const relative of fs.readdirSync(directory, { recursive: true })) {
    if (!relative.endsWith(".mp3")) continue;
    const stem = path.basename(relative, ".mp3");
    const key = normalize(stem);
    if (local.has(key) && local.get(key).stem !== stem)
      throw Error("Ambiguous filename " + stem);
    local.set(key, { stem, file: path.join(directory, relative) });
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const records = await Song.find({}).lean();
  const covers = new Map();
  for (const song of records) {
    if (song.albumArt) continue;
    // Match the uploaded audio filename before ImageKit's unique suffix.
    const filename = decodeURIComponent(
      path.basename(new URL(song.audio).pathname),
    );
    const matches = [...local].filter(([key]) =>
      normalize(filename).startsWith(key),
    );
    if (matches.length !== 1) throw Error("Check filename for " + song.title);
    const { stem, file } = matches[0][1];
    const bytes = readCover(stem, file);
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
    if (!covers.has(hash)) {
      const title = stem.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 65);
      covers.set(hash, { name: title + "-" + hash + ".jpg", bytes, songs: [] });
    }
    covers.get(hash).songs.push(song);
  }
  console.log(
    records.length,
    "records,",
    covers.size,
    "distinct covers to link",
  );
  if (!apply || !covers.size) return;
  const existing = await kit.listFiles({
    path: folder,
    limit: 1000,
    type: "file",
  });
  const work = [...covers.values()];
  let done = 0;
  async function worker() {
    while (work.length) {
      const { name, bytes, songs } = work.pop();
      const asset =
        existing.find((f) => f.name === name) ||
        (await kit.upload({
          file: bytes,
          fileName: name,
          folder,
          useUniqueFileName: false,
          overwriteFile: false,
        }));
      if (!asset.url || asset.filePath !== folder + "/" + name)
        throw Error("Unexpected upload path for " + name);
      for (const song of songs) {
        const result = await Song.updateOne(
          { _id: song._id, audio: song.audio, albumArt: { $in: [null, ""] } },
          { $set: { albumArt: asset.url } },
        );
        if (result.modifiedCount !== 1)
          throw Error("Record changed for " + song.title);
      }
      if (++done % 20 === 0 || done === covers.size)
        console.log("Linked", done, "covers");
    }
  }
  const results = await Promise.allSettled(Array.from({ length: 3 }, worker));
  for (const result of results)
    if (result.status === "rejected") throw result.reason;
}

run()
  .catch((error) => {
    console.error(error.name, error.message, error.statusCode);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
