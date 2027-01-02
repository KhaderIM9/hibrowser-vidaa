(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var remote = window.HiBrowserRemote;
  var media = window.HiBrowserMedia;
  var storage = window.HiBrowserStorage;

  var CHECKLIST_ITEMS = [
    { id: "t01", label: "Test 1: Application startup" },
    { id: "t02", label: "Test 2: Main interface rendering (1920x1080)" },
    { id: "t03", label: "Test 3: Remote-control navigation" },
    { id: "t04", label: "Test 4: Address bar focus" },
    { id: "t05", label: "Test 5: Text input (native or TV keyboard)" },
    { id: "t06", label: "Test 6: Google search" },
    { id: "t07", label: "Test 7: Open an external website" },
    { id: "t08", label: "Test 8: Navigate between pages" },
    { id: "t09", label: "Test 9: Back and Forward" },
    { id: "t10", label: "Test 10: Reload & Stop" },
    { id: "t11", label: "Test 11: Bookmarks (add/edit/remove)" },
    { id: "t12", label: "Test 12: Browser history" },
    { id: "t13", label: "Test 13: LocalStorage persistence" },
    { id: "t14", label: "Test 14: HTML5 video playback" },
    { id: "t15", label: "Test 15: Fullscreen mode" },
    { id: "t16", label: "Test 16: Error handling & offline screen" },
    { id: "t17", label: "Test 17: Memory & performance stability" },
    { id: "t18", label: "Test 18: Arabic & English text rendering" },
    { id: "t19", label: "Test 19: Repeated navigation & tabs" },
    { id: "t20", label: "Test 20: Remote Back button behavior" }
  ];

  var callbacks = {};
  var lastReport = null;

  function safeTest(fn) {
    try {
      return fn();
    } catch (err) {
      return "FAIL";
    }
  }

  function testCssProperty(prop, value) {
    var el = document.createElement("div");
    if (!el || !el.style) {
      return "UNKNOWN";
    }
    var prefixes = ["", "webkit", "Webkit", "moz", "Moz", "ms"];
    var i;
    var p;
    for (i = 0; i < prefixes.length; i += 1) {
      if (prefixes[i]) {
        p = prefixes[i] + prop.charAt(0).toUpperCase() + prop.substring(1);
      } else {
        p = prop;
      }
      if (typeof el.style[p] !== "undefined") {
        if (value === undefined) {
          return "PASS";
        }
        try {
          el.style[p] = value;
          if (String(el.style[p] || "").indexOf(value.split("(")[0]) >= 0 || el.style[p] === value) {
            return "PASS";
          }
        } catch (err) {}
      }
    }
    return "FAIL";
  }

  function parseWebKitVersion() {
    var ua = String((window.navigator && window.navigator.userAgent) || "");
    var match = ua.match(/AppleWebKit\/([0-9.]+)/i);
    return match ? match[1] : "Not detected";
  }

  function detectEnvironment() {
    var nav = window.navigator || {};
    var scr = window.screen || {};
    return [
      { name: "User-Agent", value: nav.userAgent || "Unknown" },
      { name: "Platform", value: nav.platform || "Unknown" },
      { name: "Language", value: nav.language || nav.userLanguage || "Unknown" },
      { name: "WebKit Engine Version", value: parseWebKitVersion() },
      { name: "Screen Resolution", value: (scr.width || "?") + " x " + (scr.height || "?") },
      { name: "Viewport Size", value: (window.innerWidth || "?") + " x " + (window.innerHeight || "?") },
      { name: "Color Depth", value: scr.colorDepth ? scr.colorDepth + "-bit" : "Unknown" },
      { name: "navigator.onLine", value: typeof nav.onLine === "boolean" ? (nav.onLine ? "true (Online)" : "false (Offline)") : "UNKNOWN" },
      { name: "Cookies Enabled", value: typeof nav.cookieEnabled === "boolean" ? String(nav.cookieEnabled) : "UNKNOWN" }
    ];
  }

  function detectJsFeatures() {
    return [
      { name: "JSON", status: (typeof JSON === "object" && typeof JSON.parse === "function") ? "PASS" : "FAIL" },
      { name: "XMLHttpRequest", status: (typeof XMLHttpRequest === "function" || typeof XMLHttpRequest === "object") ? "PASS" : "FAIL" },
      { name: "Promise", status: (typeof window.Promise === "function") ? "PASS" : "FAIL" },
      { name: "Fetch API", status: (typeof window.fetch === "function") ? "PASS" : "FAIL" },
      { name: "ES6 Arrow Functions", status: safeTest(function () { var f = new Function("return (function(){return (()=>1)();})();"); return f() === 1 ? "PASS" : "FAIL"; }) },
      { name: "WebSocket", status: (typeof window.WebSocket === "function") ? "PASS" : "FAIL" },
      { name: "Canvas 2D", status: safeTest(function () { var c = document.createElement("canvas"); return (c && c.getContext && c.getContext("2d")) ? "PASS" : "FAIL"; }) },
      { name: "Fullscreen API", status: (document.fullscreenEnabled || document.webkitFullscreenEnabled || document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) ? "PASS" : "FAIL" },
      { name: "Geolocation API", status: (window.navigator && window.navigator.geolocation) ? "PASS" : "FAIL" },
      { name: "History API", status: (window.history && typeof window.history.pushState === "function") ? "PASS" : "FAIL" },
      { name: "LocalStorage", status: storage.isLocalStorageAvailable() ? "PASS" : "FAIL" },
      { name: "SessionStorage", status: safeTest(function () { window.sessionStorage.setItem("__t", "1"); window.sessionStorage.removeItem("__t"); return "PASS"; }) },
      { name: "IndexedDB", status: (window.indexedDB && typeof window.indexedDB.open === "function") ? "PASS" : "FAIL" },
      { name: "querySelector", status: (typeof document.querySelector === "function") ? "PASS" : "FAIL" },
      { name: "addEventListener", status: (typeof document.addEventListener === "function") ? "PASS" : "FAIL" },
      { name: "postMessage", status: (typeof window.postMessage === "function") ? "PASS" : "FAIL" },
      { name: "requestAnimationFrame", status: (window.requestAnimationFrame || window.webkitRequestAnimationFrame) ? "PASS" : "FAIL" },
      { name: "DOMParser", status: (typeof window.DOMParser === "function") ? "PASS" : "FAIL" },
      { name: "URL Constructor", status: safeTest(function () { return (typeof window.URL === "function" && new window.URL("https://example.com").hostname === "example.com") ? "PASS" : "FAIL"; }) },
      { name: "MediaSource (MSE)", status: (typeof window.MediaSource === "function" || typeof window.WebKitMediaSource === "function") ? "PASS" : "FAIL" }
    ];
  }

  function detectCssFeatures() {
    var flexModern = testCssProperty("display", "flex");
    var flexLegacy = testCssProperty("display", "-webkit-box");
    return [
      { name: "CSS Grid (Not Used)", status: testCssProperty("display", "grid") },
      { name: "Flexbox (standard)", status: flexModern },
      { name: "Flexbox (legacy -webkit-box)", status: flexLegacy },
      { name: "CSS Transform", status: testCssProperty("transform") },
      { name: "CSS Animation", status: testCssProperty("animationName") },
      { name: "Border Radius", status: testCssProperty("borderRadius") },
      { name: "Position Fixed", status: testCssProperty("position", "fixed") },
      { name: "CSS calc()", status: testCssProperty("width", "calc(10px + 10px)") },
      { name: "CSS Custom Properties (--var)", status: safeTest(function () { return (window.CSS && window.CSS.supports && window.CSS.supports("--a", "0")) ? "PASS" : "UNKNOWN"; }) },
      { name: "Media Queries (matchMedia)", status: (typeof window.matchMedia === "function") ? "PASS" : "UNKNOWN" }
    ];
  }

  function detectTvApis() {
    var checks = [
      { name: "Hisense / VIDAA Bridge (window.vidaa / Hisense)", found: !!(window.vidaa || window.Hisense || window.hisense) },
      { name: "HbbTV / oipfObjectFactory", found: !!(window.oipfObjectFactory || window.hbbtv) },
      { name: "Samsung Tizen (window.tizen / webapis)", found: !!(window.tizen || window.webapis) },
      { name: "LG webOS (window.webOS / PalmSystem)", found: !!(window.webOS || window.PalmSystem) },
      { name: "Opera TV / Vewd", found: !!(window.opera || /vewd|opr\//i.test((window.navigator && window.navigator.userAgent) || "")) },
      { name: "Cordova / Android Bridge", found: !!(window.cordova || window.Android) }
    ];
    var out = [];
    var i;
    for (i = 0; i < checks.length; i += 1) {
      out.push({
        name: checks[i].name,
        status: checks[i].found ? "PASS" : "FAIL",
        note: checks[i].found ? "Detected" : "Not exposed"
      });
    }
    return out;
  }

  function renderKvList(containerId, items) {
    var el = utils.byId(containerId);
    if (!el) {
      return;
    }
    utils.clearElement(el);
    var i;
    for (i = 0; i < items.length; i += 1) {
      var row = utils.makeEl("div", "diag-row");
      row.appendChild(utils.makeEl("span", "diag-name", items[i].name));
      row.appendChild(utils.makeEl("span", "diag-value", items[i].value));
      el.appendChild(row);
    }
  }

  function renderStatusList(containerId, items) {
    var el = utils.byId(containerId);
    if (!el) {
      return;
    }
    utils.clearElement(el);
    var i;
    for (i = 0; i < items.length; i += 1) {
      var row = utils.makeEl("div", "diag-row");
      row.appendChild(utils.makeEl("span", "diag-name", items[i].name));
      var badge = utils.makeEl("span", "status-badge badge-" + items[i].status.toLowerCase(), items[i].note || items[i].status);
      row.appendChild(badge);
      el.appendChild(row);
    }
  }

  function renderRemoteLog(latest, allLogs) {
    var el = utils.byId("diag-remote-log");
    if (!el) {
      return;
    }
    utils.clearElement(el);
    var list = allLogs || remote.getKeyLog();
    if (!list.length) {
      el.appendChild(utils.makeEl("p", "empty-note", "Press any button on your TV remote or keyboard."));
      return;
    }
    var i;
    for (i = 0; i < list.length && i < 14; i += 1) {
      var item = list[i];
      var row = utils.makeEl("div", "diag-key-row");
      row.appendChild(utils.makeEl("span", "key-badge", item.action));
      row.appendChild(utils.makeEl("span", "key-detail",
        item.type + " · keyCode=" + item.keyCode + " · which=" + item.which +
        (item.key ? " · key=\"" + item.key + "\"" : "") +
        " · " + item.time));
      el.appendChild(row);
    }
  }

  function renderChecklist() {
    var el = utils.byId("diag-checklist");
    if (!el) {
      return;
    }
    utils.clearElement(el);
    var saved = callbacks.getTestResults ? callbacks.getTestResults() : {};
    var i;
    for (i = 0; i < CHECKLIST_ITEMS.length; i += 1) {
      (function (item) {
        var status = saved[item.id] || "NOT TESTED";
        var cls = status === "PASS" ? "pass" : (status === "FAIL" ? "fail" : (status === "UNKNOWN" ? "unknown" : "untested"));
        var row = utils.makeEl("div", "diag-row diag-check-row");
        row.appendChild(utils.makeEl("span", "diag-name", item.label));

        var actions = utils.makeEl("div", "diag-check-actions");
        var badge = utils.makeEl("span", "status-badge badge-" + cls, status);
        actions.appendChild(badge);

        var btn = utils.makeEl("button", "button button-sm", "Cycle");
        btn.type = "button";
        btn.onclick = function () {
          var order = ["NOT TESTED", "PASS", "FAIL", "UNKNOWN"];
          var nextIdx = (utils.arrayIndexOf(order, status) + 1) % order.length;
          if (callbacks.setTestResult) {
            callbacks.setTestResult(item.id, order[nextIdx]);
          }
          renderChecklist();
        };
        actions.appendChild(btn);
        row.appendChild(actions);
        el.appendChild(row);
      }(CHECKLIST_ITEMS[i]));
    }
  }

  function runAll() {
    var env = detectEnvironment();
    var js = detectJsFeatures();
    var css = detectCssFeatures();
    var tv = detectTvApis();
    var codecs = media ? media.probeCodecs() : [];
    var mediaItems = [];
    var i;
    for (i = 0; i < codecs.length; i += 1) {
      mediaItems.push({
        name: codecs[i].label,
        status: codecs[i].status,
        note: codecs[i].status + (codecs[i].raw ? " (" + codecs[i].raw + ")" : "")
      });
    }

    renderKvList("diag-env-list", env);
    renderStatusList("diag-js-list", js);
    renderStatusList("diag-css-list", css);
    renderStatusList("diag-media-list", mediaItems);
    renderStatusList("diag-tv-list", tv);
    renderRemoteLog(null, remote.getKeyLog());
    renderChecklist();

    lastReport = {
      generatedAt: new Date().toISOString ? new Date().toISOString() : String(new Date()),
      environment: env,
      javascript: js,
      css: css,
      media: mediaItems,
      tvApis: tv,
      remoteLog: remote.getKeyLog().slice(0, 15),
      manualTests: callbacks.getTestResults ? callbacks.getTestResults() : {}
    };
  }

  function generateReport() {
    runAll();
    var out = utils.byId("diag-report-output");
    if (out) {
      out.value = JSON.stringify(lastReport, null, 2);
      utils.removeClass(out, "is-hidden");
      try {
        out.focus();
        out.select();
      } catch (err) {}
    }
  }

  function bind(cbs) {
    callbacks = cbs || {};
    remote.onKeyLog(function (entry, all) {
      var screen = utils.byId("screen-diagnostics");
      if (screen && !utils.hasClass(screen, "is-hidden")) {
        renderRemoteLog(entry, all);
      }
    });
    if (utils.byId("diag-retest-btn")) {
      utils.byId("diag-retest-btn").onclick = runAll;
    }
    if (utils.byId("diag-clear-log-btn")) {
      utils.byId("diag-clear-log-btn").onclick = function () {
        remote.clearKeyLog();
        renderRemoteLog(null, []);
      };
    }
    if (utils.byId("diag-export-btn")) {
      utils.byId("diag-export-btn").onclick = generateReport;
    }
    if (utils.byId("diag-hud-btn")) {
      utils.byId("diag-hud-btn").onclick = function () {
        if (callbacks.toggleHud) {
          callbacks.toggleHud();
        }
      };
    }
  }

  window.HiBrowserDiagnostics = {
    bind: bind,
    runAll: runAll,
    renderChecklist: renderChecklist,
    renderRemoteLog: renderRemoteLog
  };
}(window, document));
