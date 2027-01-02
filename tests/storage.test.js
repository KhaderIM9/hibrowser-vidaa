"use strict";

var assert = require("assert");
var storage = require("../src/storage");

var input = {
  bookmarks: [],
  history: [],
  tabs: [],
  activeTabId: "tab-1",
  settings: {
    language: "invalid",
    navMode: "unknown",
    searchEngine: "unknown",
    keyboardMode: "unknown",
    perfMode: "unknown",
    remoteHud: true
  }
};
for (var i = 0; i < 220; i += 1) {
  input.bookmarks.push({ url: "https://example.test/" + i });
}
for (i = 0; i < 130; i += 1) {
  input.history.push({ url: "https://example.test/h/" + i });
}
for (i = 0; i < 10; i += 1) {
  input.tabs.push({ id: "tab-" + i, url: "https://example.test/" + i });
}

var normalized = storage.normalize(input);
assert.strictEqual(normalized.bookmarks.length, 200);
assert.strictEqual(normalized.history.length, 100);
assert.strictEqual(normalized.tabs.length, 6);
assert.strictEqual(normalized.settings.language, "auto");
assert.strictEqual(normalized.settings.navMode, "smart");
assert.strictEqual(normalized.settings.searchEngine, "google");
assert.strictEqual(normalized.settings.keyboardMode, "button");
assert.strictEqual(normalized.settings.perfMode, "standard");
assert.strictEqual(normalized.settings.remoteHud, true);
assert.deepStrictEqual(storage.normalize(null).bookmarks, []);

storage.load(function (loaded, indexedDbAvailable) {
  assert.strictEqual(indexedDbAvailable, false);
  assert.strictEqual(loaded.settings.navMode, "smart");
});
storage.save(input, function (saved) {
  assert.strictEqual(saved, false);
});
storage.clear(function (cleared) {
  assert.strictEqual(cleared, false);
});

console.log("Storage tests passed.");
