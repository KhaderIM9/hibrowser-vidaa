"use strict";

var assert = require("assert");
var storage = require("../src/storage");

var input = {
  sources: [],
  bookmarks: [],
  history: [],
  favorites: [],
  watchHistory: [],
  playlists: {},
  progress: {},
  settings: { startup: "unknown", subtitles: "" }
};
for (var i = 0; i < 60; i += 1) {
  input.sources.push({ id: "source-" + i });
}
for (i = 0; i < 220; i += 1) {
  input.bookmarks.push({ url: "https://example.test/" + i });
}
input.settings.startup = "unknown";

var normalized = storage.normalize(input);
assert.strictEqual(normalized.sources.length, 50);
assert.strictEqual(normalized.bookmarks.length, 200);
assert.strictEqual(normalized.settings.startup, "home");
assert.deepStrictEqual(storage.normalize(null).sources, []);

storage.load(function (loaded, indexedDbAvailable) {
  assert.strictEqual(indexedDbAvailable, false);
  assert.strictEqual(loaded.settings.startup, "home");
});
storage.save(input, function (saved) {
  assert.strictEqual(saved, false);
});
storage.clear(function (cleared) {
  assert.strictEqual(cleared, false);
});

console.log("Storage tests passed.");
