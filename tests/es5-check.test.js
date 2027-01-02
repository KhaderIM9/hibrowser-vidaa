"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

var rootDir = path.join(__dirname, "..");
var srcDir = path.join(rootDir, "src");
var files = fs.readdirSync(srcDir).filter(function (f) { return /\.js$/.test(f); });

var forbiddenJs = [
  { name: "let declaration", re: /(^|[\s;{(])let\s+[a-zA-Z_$]/m },
  { name: "const declaration", re: /(^|[\s;{(])const\s+[a-zA-Z_$]/m },
  { name: "arrow function", re: /=>/ },
  { name: "template literal", re: /`/ },
  { name: "class declaration", re: /(^|[\s;])class\s+[A-Z][a-zA-Z0-9_]*/m },
  { name: "Object.assign", re: /Object\.assign\s*\(/ },
  { name: "Array.from", re: /Array\.from\s*\(/ },
  { name: "String/Array .includes()", re: /\.includes\s*\(/ },
  { name: "String .startsWith()", re: /(?<!\butils)\.startsWith\s*\(/ },
  { name: "String .endsWith()", re: /(?<!\butils)\.endsWith\s*\(/ },
  { name: "optional chaining", re: /\?\./ },
  { name: "nullish coalescing", re: /\?\?/ }
];

files.forEach(function (file) {
  var content = fs.readFileSync(path.join(srcDir, file), "utf8");
  // Strip line comments and block comments to avoid matching comment text
  var stripped = content.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  // Allow the safe feature-detection string inside diagnostics.js
  if (file === "diagnostics.js") {
    stripped = stripped.replace(/new Function\("[^"]*"\)/g, "new Function('')");
  }
  if (file === "keyboard.js") {
    stripped = stripped.replace(/"`"/g, "'BT'");
  }
  forbiddenJs.forEach(function (rule) {
    assert.strictEqual(
      rule.re.test(stripped),
      false,
      "ES5 violation in src/" + file + ": found " + rule.name
    );
  });
});

// Check CSS rules for AppleWebKit 534.46 compatibility
var css = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
var cssStripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
var forbiddenCss = [
  { name: "display: grid", re: /display\s*:\s*grid/i },
  { name: "display: inline-grid", re: /display\s*:\s*inline-grid/i },
  { name: "grid-template", re: /grid-template/i },
  { name: "CSS custom property var(--)", re: /var\s*\(\s*--/i },
  { name: "backdrop-filter", re: /backdrop-filter/i },
  { name: "clamp()", re: /clamp\s*\(/i },
  { name: "dvh/svh viewport unit", re: /\d+(dvh|svh|lvh)\b/i },
  { name: ":focus-visible", re: /:focus-visible/i },
  { name: ":has()", re: /:has\s*\(/i }
];

forbiddenCss.forEach(function (rule) {
  assert.strictEqual(
    rule.re.test(cssStripped),
    false,
    "WebKit 534.46 CSS violation in styles.css: found " + rule.name
  );
});

console.log("ES5 & WebKit 534.46 CSS compatibility checks passed (" + files.length + " JS files + styles.css).");
