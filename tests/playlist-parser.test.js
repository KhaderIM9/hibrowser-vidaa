"use strict";

var assert = require("assert");
var parser = require("../src/playlist-parser");
var base = "https://example.test/lists/main.m3u";

var m3u = parser.parse(
  "#EXTM3U\n#EXTINF:-1 tvg-logo=\"https://img.example/logo.png\" group-title=\"News\",World News\n../live/news.m3u8\n",
  base
);
assert.strictEqual(m3u.length, 1);
assert.strictEqual(m3u[0].title, "World News");
assert.strictEqual(m3u[0].group, "News");
assert.strictEqual(m3u[0].url, "https://example.test/live/news.m3u8");
assert.strictEqual(m3u[0].logo, "https://img.example/logo.png");

var json = parser.parse(JSON.stringify({
  categories: [{ name: "Movies", items: [{ title: "Film", url: "https://media.example/film.mp4" }] }]
}), base);
assert.strictEqual(json.length, 1);
assert.strictEqual(json[0].title, "Film");
assert.strictEqual(json[0].group, "Movies");

var xmlParser = function () {};
xmlParser.prototype.parseFromString = function () {
  var titleNode = { textContent: "XML Channel" };
  var urlNode = { textContent: "https://media.example/channel.m3u8" };
  var item = {
    nodeName: "item",
    getAttribute: function () { return ""; },
    getElementsByTagName: function (name) {
      return name === "title" ? [titleNode] : name === "url" ? [urlNode] : [];
    }
  };
  return {
    getElementsByTagName: function (name) {
      return name === "*" ? [item] : [];
    }
  };
};
var xml = parser.parse("<catalog />", base, xmlParser);
assert.strictEqual(xml.length, 1);
assert.strictEqual(xml[0].title, "XML Channel");
assert.strictEqual(xml[0].url, "https://media.example/channel.m3u8");

assert.strictEqual(parser.resolveUrl("javascript:alert(1)", base), "");
assert.strictEqual(parser.parse("#EXTM3U\n#EXTINF:-1,One\nhttps://media.example/1\n#EXTINF:-1,Duplicate\nhttps://media.example/1\n", base).length, 1);
var badXmlParser = function () {};
badXmlParser.prototype.parseFromString = function () {
  return { getElementsByTagName: function (name) { return name === "parsererror" ? [{}] : []; } };
};
assert.throws(function () { parser.parse("<not-xml", base, badXmlParser); });

console.log("Playlist parser tests passed.");
