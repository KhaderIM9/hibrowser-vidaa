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

console.log("URL router & utils tests passed.");
