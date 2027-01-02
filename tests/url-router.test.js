"use strict";

var assert = require("assert");
var utils = require("../src/utils");

// URL auto-detection
var r1 = utils.parseAddressInput("youtube.com", "google");
assert.strictEqual(r1.type, "url");
assert.strictEqual(r1.url, "https://youtube.com");
assert.strictEqual(r1.likelyBlocked, true);

var r2 = utils.parseAddressInput("https://example.com/test?a=1", "google");
assert.strictEqual(r2.type, "url");
assert.strictEqual(r2.url, "https://example.com/test?a=1");
assert.strictEqual(r2.likelyBlocked, false);

var r3 = utils.parseAddressInput("http://192.168.1.10:8080/app", "google");
assert.strictEqual(r3.type, "url");
assert.strictEqual(r3.url, "http://192.168.1.10:8080/app");

var r4 = utils.parseAddressInput("192.168.1.5", "google");
assert.strictEqual(r4.type, "url");
assert.strictEqual(r4.url, "http://192.168.1.5");

var r5 = utils.parseAddressInput("localhost:8000", "google");
assert.strictEqual(r5.type, "url");
assert.strictEqual(r5.url, "http://localhost:8000");

// Search queries
var s1 = utils.parseAddressInput("Best movies 2027", "google");
assert.strictEqual(s1.type, "search");
assert.strictEqual(s1.url, "https://www.google.com/search?q=Best%20movies%202027");
assert.strictEqual(s1.engine, "google");

var s2 = utils.parseAddressInput("أخبار اليوم", "google");
assert.strictEqual(s2.type, "search");
assert.strictEqual(s2.engine, "google");
assert.ok(s2.url.indexOf("https://www.google.com/search?q=") === 0);

var s3 = utils.parseAddressInput("weather cairo", "duckduckgo");
assert.strictEqual(s3.type, "search");
assert.strictEqual(s3.url, "https://duckduckgo.com/?q=weather%20cairo");

// Empty & dangerous schemes
assert.strictEqual(utils.parseAddressInput("   ", "google").type, "empty");
assert.strictEqual(utils.parseAddressInput("javascript:alert(1)", "google").type, "invalid");
assert.strictEqual(utils.parseAddressInput("data:text/html,hi", "google").type, "invalid");
assert.strictEqual(utils.parseAddressInput("file:///etc/passwd", "google").type, "invalid");
assert.strictEqual(utils.parseAddressInput("https://not a valid url", "google").type, "invalid");

// Helpers
assert.strictEqual(utils.isArabicText("مرحبا"), true);
assert.strictEqual(utils.isArabicText("Hello"), false);
assert.strictEqual(utils.formatTime(65), "1:05");
assert.strictEqual(utils.formatTime(3661), "1:01:01");
assert.strictEqual(utils.getDisplayTitle("https://www.bbc.com/arabic"), "bbc.com");

var bm = utils.sanitizeBookmark({ title: "  BBC  ", url: "bbc.com/arabic" });
assert.strictEqual(bm.title, "BBC");
assert.strictEqual(bm.url, "https://bbc.com/arabic");
assert.strictEqual(utils.sanitizeBookmark({ url: "javascript:void(0)" }), null);

// Direct media URL detection
assert.strictEqual(utils.isDirectMediaUrl("https://cdn.example.com/movie.mp4"), true);
assert.strictEqual(utils.isDirectMediaUrl("https://cdn.example.com/clip.webm?token=abc"), true);
assert.strictEqual(utils.isDirectMediaUrl("https://cdn.example.com/live/master.m3u8"), true);
assert.strictEqual(utils.isDirectMediaUrl("https://cdn.example.com/page.html"), false);

// Relative URL resolution
assert.strictEqual(utils.resolveRelativeUrl("/vid/a.mp4", "https://example.com/watch/1"), "https://example.com/vid/a.mp4");
assert.strictEqual(utils.resolveRelativeUrl("b.webm", "https://example.com/watch/index.html"), "https://example.com/watch/b.webm");
assert.strictEqual(utils.resolveRelativeUrl("//cdn.example.com/c.mp4", "https://example.com/"), "https://cdn.example.com/c.mp4");

// Lite HTML video & text extractor (strips scripts/styles/ads)
var sampleHtml = "<html><head><title>Sample Video Page</title><script>var bad='x';</script><style>body{color:red}</style></head>" +
  "<body><h1>Big Headline</h1><p>This is a clean readable paragraph for the Smart TV Lite reader view.</p>" +
  "<video src=\"/media/movie.mp4\"></video>" +
  "<script>var url = 'https://cdn.example.com/stream.m3u8';</script>" +
  "</body></html>";
var extracted = utils.extractLiteContent(sampleHtml, "https://example.com/post/1");
assert.strictEqual(extracted.title, "Sample Video Page");
assert.strictEqual(extracted.videos.length, 2);
assert.strictEqual(extracted.videos[0].url, "https://example.com/media/movie.mp4");
assert.strictEqual(extracted.videos[1].url, "https://cdn.example.com/stream.m3u8");
assert.strictEqual(extracted.textBlocks.length, 2);
assert.strictEqual(extracted.textBlocks[0].text, "Big Headline");

console.log("URL router, media & Lite extractor tests passed.");
