(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var storage = window.HiBrowserStorage;
  var i18n = window.HiBrowserI18n;
  var remote = window.HiBrowserRemote;
  var keyboard = window.HiBrowserKeyboard;
  var browser = window.HiBrowserEngine;

  var MAX_HISTORY = 100;
  var MAX_BOOKMARKS = 200;

  var state = null;
  var editingBookmarkId = "";
  var confirmCallback = null;
  var toastTimer = null;
  var exitHintArmed = false;
  var exitHintTimer = null;

  var STARTER_BOOKMARKS = [
    { id: "bm-google", title: "Google", url: "https://www.google.com/", createdAt: 1 },
    { id: "bm-youtube", title: "YouTube", url: "https://www.youtube.com/", createdAt: 2 },
    { id: "bm-wiki", title: "Wikipedia", url: "https://www.wikipedia.org/", createdAt: 3 },
    { id: "bm-wiki-ar", title: "ويكيبيديا", url: "https://ar.wikipedia.org/", createdAt: 4 },
    { id: "bm-bbc-ar", title: "BBC Arabic", url: "https://www.bbc.com/arabic", createdAt: 5 },
    { id: "bm-archive", title: "Internet Archive", url: "https://archive.org/", createdAt: 6 },
    { id: "bm-duck", title: "DuckDuckGo", url: "https://duckduckgo.com/", createdAt: 7 },
    { id: "bm-github", title: "GitHub", url: "https://github.com/", createdAt: 8 }
  ];

  function showToast(msg) {
    var el = utils.byId("toast");
    if (!el || !msg) {
      return;
    }
    utils.setText(el, msg);
    utils.removeClass(el, "is-hidden");
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      utils.addClass(el, "is-hidden");
    }, 2800);
  }

  function updateConnection() {
    var pill = utils.byId("conn-pill");
    var txt = utils.byId("conn-text");
    if (!pill || !txt) {
      return;
    }
    var online = !(window.navigator && window.navigator.onLine === false);
    utils.toggleClass(pill, "is-offline", !online);
    utils.setText(txt, online ? i18n.t("statusOnline") : i18n.t("statusOffline"));
  }

  function updateClock() {
    var el = utils.byId("newtab-clock");
    if (el) {
      utils.setText(el, utils.formatClock(new Date()));
    }
  }

  function saveState(toastMsg) {
    storage.save(state, function (saved) {
      if (!saved) {
        showToast(i18n.t("msgStorageError"));
      } else if (toastMsg) {
        showToast(toastMsg);
      }
    });
  }

  function saveStateSync() {
    if (storage.saveSync) {
      storage.saveSync(state);
    }
  }

  function applyPerf() {
    utils.toggleClass(document.body, "perf-ultra", state.settings.perfMode === "ultra");
  }

  function isBookmarked(url) {
    if (!url) { return false; }
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].url === url) { return true; }
    }
    return false;
  }

  function addHistory(url, title) {
    var safeUrl = utils.normalizeHttpUrl(url);
    if (!safeUrl) { return; }
    var next = [];
    var i;
    for (i = 0; i < state.history.length; i += 1) {
      if (state.history[i].url !== safeUrl) {
        next.push(state.history[i]);
      }
    }
    next.unshift({
      title: utils.trim(title).substring(0, 80) || utils.getDisplayTitle(safeUrl),
      url: safeUrl,
      visitedAt: new Date().getTime()
    });
    state.history = next.slice(0, MAX_HISTORY);
    saveState();
    renderNewTab();
  }

  function toggleBookmarkQuick(url, title) {
    var safeUrl = utils.normalizeHttpUrl(url);
    if (!safeUrl) {
      showToast(i18n.t("browserInvalidTitle"));
      return;
    }
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].url === safeUrl) {
        state.bookmarks.splice(i, 1);
        saveState(i18n.t("msgBookmarkRemoved"));
        renderNewTab();
        return;
      }
    }
    if (state.bookmarks.length >= MAX_BOOKMARKS) {
      showToast("Bookmark limit reached.");
      return;
    }
    state.bookmarks.unshift({
      id: utils.createId("bm"),
      title: utils.trim(title).substring(0, 80) || utils.getDisplayTitle(safeUrl),
      url: safeUrl,
      createdAt: new Date().getTime()
    });
    saveState(i18n.t("msgBookmarkAdded"));
    renderNewTab();
  }

  function renderModeLabels() {
    var m = state.settings.navMode;
    var label = m === "direct" ? i18n.t("modeDirect") : (m === "frame" ? i18n.t("modeFrame") : i18n.t("modeSmart"));
    var full = i18n.t("modeLabel") + ": " + label;
    utils.setText(utils.byId("newtab-mode-btn"), full);
    utils.setText(utils.byId("menu-mode"), full);
  }

  function renderNewTab() {
    var grid = utils.byId("speed-bookmarks");
    if (grid) {
      utils.clearElement(grid);
      var i;
      for (i = 0; i < state.bookmarks.length && i < 8; i += 1) {
        (function (bm) {
          var tile = utils.makeEl("button", "speed-tile");
          tile.type = "button";
          tile.appendChild(utils.makeEl("span", "tile-badge", utils.trim(bm.title).charAt(0).toUpperCase() || "W"));
          tile.appendChild(utils.makeEl("span", "tile-name", bm.title));
          tile.appendChild(utils.makeEl("span", "tile-host", utils.getDisplayTitle(bm.url)));
          tile.onclick = function () { browser.navigate(bm.url); };
          grid.appendChild(tile);
        }(state.bookmarks[i]));
      }
    }

    var recSection = utils.byId("speed-recent-section");
    var recList = utils.byId("speed-recent");
    if (recSection && recList) {
      utils.clearElement(recList);
      var hasRec = state.history.length > 0;
      utils.toggleClass(recSection, "is-hidden", !hasRec);
      var j;
      for (j = 0; j < state.history.length && j < 6; j += 1) {
        (function (visit) {
          var pill = utils.makeEl("button", "recent-pill", visit.title);
          pill.type = "button";
          pill.onclick = function () { browser.navigate(visit.url); };
          recList.appendChild(pill);
        }(state.history[j]));
      }
    }

    renderModeLabels();
    updateClock();
    updateConnection();
  }

  function openModal(id, focusEl) {
    var modal = utils.byId(id);
    if (!modal) { return; }
    utils.removeClass(modal, "is-hidden");
    remote.pushModal(id, focusEl || modal.querySelector("button, input, select"));
  }

  function closeModal(id) {
    var modal = utils.byId(id);
    if (!modal || utils.hasClass(modal, "is-hidden")) { return; }
    utils.addClass(modal, "is-hidden");
    remote.popModal(id);
  }

  function renderTabsDrawer() {
    var list = utils.byId("tabs-list");
    if (!list) { return; }
    utils.clearElement(list);
    var tabs = browser.getTabs();
    var activeId = browser.getActiveTabId();
    var i;
    for (i = 0; i < tabs.length; i += 1) {
      (function (tab, idx) {
        var row = utils.makeEl("div", "list-item" + (tab.id === activeId ? " is-active" : ""));
        var info = utils.makeEl("div", "list-info");
        info.appendChild(utils.makeEl("span", "list-title", (idx + 1) + ". " + (tab.title || i18n.t("tabNewTitle"))));
        info.appendChild(utils.makeEl("span", "list-sub", tab.url || i18n.t("tabNewTitle")));
        row.appendChild(info);

        var actions = utils.makeEl("div", "list-actions");
        var sw = utils.makeEl("button", "btn btn-primary btn-sm", i18n.t("btnOpen"));
        sw.type = "button";
        sw.onclick = function () {
          closeModal("modal-tabs");
          browser.switchTab(tab.id);
        };
        actions.appendChild(sw);

        if (tabs.length > 1) {
          var cl = utils.makeEl("button", "btn btn-danger btn-sm", i18n.t("btnClose"));
          cl.type = "button";
          cl.onclick = function () {
            browser.closeTab(tab.id);
            renderTabsDrawer();
          };
          actions.appendChild(cl);
        }
        row.appendChild(actions);
        list.appendChild(row);
      }(tabs[i], i));
    }
  }

  function renderBookmarksDrawer() {
    var list = utils.byId("bms-list");
    var empty = utils.byId("bms-empty");
    var filter = utils.trim(utils.byId("bms-filter") ? utils.byId("bms-filter").value : "").toLowerCase();
    if (!list) { return; }
    utils.clearElement(list);
    var shown = 0;
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      (function (bm) {
        if (filter && (bm.title + " " + bm.url).toLowerCase().indexOf(filter) < 0) {
          return;
        }
        var row = utils.makeEl("div", "list-item");
        var info = utils.makeEl("div", "list-info");
        info.appendChild(utils.makeEl("span", "list-title", bm.title));
        info.appendChild(utils.makeEl("span", "list-sub", bm.url));
        row.appendChild(info);

        var actions = utils.makeEl("div", "list-actions");
        var openBtn = utils.makeEl("button", "btn btn-primary btn-sm", i18n.t("btnOpen"));
        openBtn.type = "button";
        openBtn.onclick = function () {
          closeModal("modal-bookmarks");
          browser.navigate(bm.url);
        };
        actions.appendChild(openBtn);

        var directBtn = utils.makeEl("button", "btn btn-secondary btn-sm", i18n.t("btnOpenDirect"));
        directBtn.type = "button";
        directBtn.onclick = function () {
          closeModal("modal-bookmarks");
          browser.openDirect(bm.url, bm.title);
        };
        actions.appendChild(directBtn);

        var editBtn = utils.makeEl("button", "btn btn-secondary btn-sm", i18n.t("btnEdit"));
        editBtn.type = "button";
        editBtn.onclick = function () { openBookmarkEdit(bm); };
        actions.appendChild(editBtn);

        var delBtn = utils.makeEl("button", "btn btn-danger btn-sm", i18n.t("btnRemove"));
        delBtn.type = "button";
        delBtn.onclick = function () {
          openConfirm(i18n.t("modalConfirmDeleteBookmark"), bm.title, function () {
            var next = [];
            var k;
            for (k = 0; k < state.bookmarks.length; k += 1) {
              if (state.bookmarks[k].id !== bm.id) { next.push(state.bookmarks[k]); }
            }
            state.bookmarks = next;
            saveState(i18n.t("msgBookmarkRemoved"));
            renderBookmarksDrawer();
            renderNewTab();
            browser.syncToolbar();
          });
        };
        actions.appendChild(delBtn);

        row.appendChild(actions);
        list.appendChild(row);
        shown += 1;
      }(state.bookmarks[i]));
    }
    if (empty) { utils.toggleClass(empty, "is-hidden", shown > 0); }
  }

  function renderHistoryDrawer() {
    var list = utils.byId("hist-list");
    var empty = utils.byId("hist-empty");
    var filter = utils.trim(utils.byId("hist-filter") ? utils.byId("hist-filter").value : "").toLowerCase();
    if (!list) { return; }
    utils.clearElement(list);
    var shown = 0;
    var i;
    for (i = 0; i < state.history.length; i += 1) {
      (function (visit, idx) {
        if (filter && (visit.title + " " + visit.url).toLowerCase().indexOf(filter) < 0) {
          return;
        }
        var row = utils.makeEl("div", "list-item");
        var info = utils.makeEl("div", "list-info");
        info.appendChild(utils.makeEl("span", "list-title", visit.title));
        info.appendChild(utils.makeEl("span", "list-sub", visit.url + (visit.visitedAt ? " · " + utils.formatTimestamp(visit.visitedAt) : "")));
        row.appendChild(info);

        var actions = utils.makeEl("div", "list-actions");
        var openBtn = utils.makeEl("button", "btn btn-primary btn-sm", i18n.t("btnOpen"));
        openBtn.type = "button";
        openBtn.onclick = function () {
          closeModal("modal-history");
          browser.navigate(visit.url);
        };
        actions.appendChild(openBtn);

        var directBtn = utils.makeEl("button", "btn btn-secondary btn-sm", i18n.t("btnOpenDirect"));
        directBtn.type = "button";
        directBtn.onclick = function () {
          closeModal("modal-history");
          browser.openDirect(visit.url, visit.title);
        };
        actions.appendChild(directBtn);

        var rmBtn = utils.makeEl("button", "btn btn-secondary btn-sm", i18n.t("btnRemove"));
        rmBtn.type = "button";
        rmBtn.onclick = function () {
          state.history.splice(idx, 1);
          saveState();
          renderHistoryDrawer();
          renderNewTab();
        };
        actions.appendChild(rmBtn);

        row.appendChild(actions);
        list.appendChild(row);
        shown += 1;
      }(state.history[i], i));
    }
    if (empty) { utils.toggleClass(empty, "is-hidden", shown > 0); }
  }

  var liteXhr = null;

  function setLiteStatus(msg) {
    utils.setText(utils.byId("lite-status"), msg || "");
  }

  function stopLiteVideo() {
    var v = utils.byId("lite-video");
    if (v) {
      try {
        v.pause();
        v.removeAttribute("src");
        v.load();
      } catch (err) {}
    }
    var wrap = utils.byId("lite-player-wrap");
    if (wrap) {
      utils.addClass(wrap, "is-hidden");
    }
  }

  function playLiteVideo(rawUrl) {
    var url = utils.normalizeHttpUrl(rawUrl);
    var v = utils.byId("lite-video");
    var wrap = utils.byId("lite-player-wrap");
    if (!url || !v || !wrap) {
      setLiteStatus(i18n.t("browserInvalidTitle"));
      return;
    }
    utils.byId("lite-url-input").value = url;
    utils.removeClass(wrap, "is-hidden");
    v.src = url;
    try { v.load(); } catch (err) {}
    setLiteStatus("Loading native HTML5 video: " + utils.getDisplayTitle(url));
    try {
      var res = v.play();
      if (res && typeof res.catch === "function") {
        res.catch(function () {
          setLiteStatus("Ready. Press Play / Pause on your TV remote.");
        });
      }
    } catch (err2) {}
    addHistory(url, utils.getDisplayTitle(url));
  }

  function renderLiteResults(data, sourceUrl) {
    var vSec = utils.byId("lite-videos-section");
    var vList = utils.byId("lite-videos-list");
    var rSec = utils.byId("lite-reader-section");
    var rHeading = utils.byId("lite-reader-heading");
    var rBody = utils.byId("lite-reader-content");
    var i;

    utils.clearElement(vList);
    if (data.videos && data.videos.length > 0) {
      utils.removeClass(vSec, "is-hidden");
      for (i = 0; i < data.videos.length; i += 1) {
        (function (vid) {
          var row = utils.makeEl("div", "list-item");
          var info = utils.makeEl("div", "list-info");
          info.appendChild(utils.makeEl("span", "list-title", vid.label));
          info.appendChild(utils.makeEl("span", "list-sub", vid.url));
          row.appendChild(info);
          var actions = utils.makeEl("div", "list-actions");
          var pBtn = utils.makeEl("button", "btn btn-primary btn-sm", i18n.t("litePlayBtn"));
          pBtn.type = "button";
          pBtn.onclick = function () { playLiteVideo(vid.url); };
          actions.appendChild(pBtn);
          row.appendChild(actions);
          vList.appendChild(row);
        }(data.videos[i]));
      }
    } else {
      utils.addClass(vSec, "is-hidden");
    }

    utils.clearElement(rBody);
    if (data.textBlocks && data.textBlocks.length > 0) {
      utils.removeClass(rSec, "is-hidden");
      utils.setText(rHeading, data.title || utils.getDisplayTitle(sourceUrl));
      for (i = 0; i < data.textBlocks.length; i += 1) {
        var blk = data.textBlocks[i];
        var cls = (blk.tag === "h1" || blk.tag === "h2" || blk.tag === "h3") ? "lite-reader-h" : "lite-reader-p";
        var node = utils.makeEl("div", cls, blk.text);
        if (utils.isArabicText(blk.text)) {
          node.setAttribute("dir", "rtl");
        }
        rBody.appendChild(node);
      }
    } else {
      utils.addClass(rSec, "is-hidden");
    }
  }

  function extractLitePage(rawUrl) {
    var url = utils.normalizeHttpUrl(rawUrl);
    if (!url) {
      setLiteStatus(i18n.t("browserInvalidTitle"));
      return;
    }
    if (utils.isDirectMediaUrl(url)) {
      playLiteVideo(url);
      return;
    }
    if (liteXhr && liteXhr.readyState !== 4) {
      try { liteXhr.abort(); } catch (err) {}
    }
    if (typeof XMLHttpRequest !== "function") {
      setLiteStatus(i18n.t("liteCorsError"));
      return;
    }
    setLiteStatus("Extracting lightweight text & video links…");
    var xhr = new XMLHttpRequest();
    liteXhr = xhr;
    try {
      xhr.open("GET", url, true);
      xhr.timeout = 12000;
      xhr.onreadystatechange = function () {
        if (xhr !== liteXhr || xhr.readyState !== 4) {
          return;
        }
        if (xhr.status < 200 || xhr.status >= 300 || !xhr.responseText) {
          setLiteStatus(i18n.t("liteCorsError"));
          return;
        }
        var extracted = utils.extractLiteContent(xhr.responseText, url);
        renderLiteResults(extracted, url);
        setLiteStatus("Extracted " + extracted.videos.length + " video(s), " + extracted.textBlocks.length + " text block(s).");
      };
      xhr.onerror = function () {
        if (xhr === liteXhr) {
          setLiteStatus(i18n.t("liteCorsError"));
        }
      };
      xhr.ontimeout = function () {
        if (xhr === liteXhr) {
          setLiteStatus(i18n.t("liteCorsError"));
        }
      };
      xhr.send(null);
    } catch (err2) {
      setLiteStatus(i18n.t("liteCorsError"));
    }
  }

  function openLiteModal(initialUrl, autoPlay) {
    var input = utils.byId("lite-url-input");
    var url = initialUrl || browser.getCurrentUrl() || "";
    if (input) {
      input.value = url;
    }
    openModal("modal-lite", input);
    if (url && autoPlay && utils.isDirectMediaUrl(url)) {
      playLiteVideo(url);
    } else if (!url) {
      setLiteStatus(i18n.t("liteReady"));
    }
  }

  function closeLiteModal() {
    if (liteXhr && liteXhr.readyState !== 4) {
      try { liteXhr.abort(); } catch (err) {}
    }
    stopLiteVideo();
    closeModal("modal-lite");
  }

  function handleLiteMediaKey(action) {
    if (remote.getActiveModalId() !== "modal-lite") {
      return false;
    }
    var v = utils.byId("lite-video");
    if (!v || !v.getAttribute("src")) {
      return false;
    }
    if (action === "PLAY_PAUSE") {
      if (v.paused) { try { v.play(); } catch (e) {} } else { v.pause(); }
      return true;
    }
    if (action === "PLAY") { try { v.play(); } catch (e) {} return true; }
    if (action === "PAUSE") { v.pause(); return true; }
    if (action === "STOP") { stopLiteVideo(); return true; }
    if (action === "REWIND") {
      try { v.currentTime = Math.max(0, (v.currentTime || 0) - 10); } catch (e) {}
      return true;
    }
    if (action === "FAST_FORWARD") {
      try { v.currentTime = (v.currentTime || 0) + 10; } catch (e) {}
      return true;
    }
    return false;
  }

  function openBookmarkEdit(bm) {
    editingBookmarkId = bm ? bm.id : "";
    utils.setText(utils.byId("bm-edit-title"), bm ? i18n.t("modalEditBookmark") : i18n.t("modalAddBookmark"));
    utils.byId("bm-edit-name").value = bm ? bm.title : "";
    utils.byId("bm-edit-url").value = bm ? bm.url : (browser.getCurrentUrl() || "");
    utils.setText(utils.byId("bm-edit-error"), "");
    openModal("modal-bookmark-edit", utils.byId("bm-edit-name"));
  }

  function openConfirm(title, body, fn) {
    confirmCallback = fn;
    utils.setText(utils.byId("confirm-title"), title || i18n.t("btnConfirm"));
    utils.setText(utils.byId("confirm-body"), body || "");
    openModal("modal-confirm", utils.byId("confirm-cancel-btn"));
  }

  function syncSettingsUI() {
    if (utils.byId("set-language")) { utils.byId("set-language").value = state.settings.language; }
    if (utils.byId("set-nav-mode")) { utils.byId("set-nav-mode").value = state.settings.navMode; }
    if (utils.byId("set-search-engine")) { utils.byId("set-search-engine").value = state.settings.searchEngine; }
    if (utils.byId("set-kb-mode")) { utils.byId("set-kb-mode").value = state.settings.keyboardMode; }
    if (utils.byId("set-perf-mode")) { utils.byId("set-perf-mode").value = state.settings.perfMode; }
    if (utils.byId("set-remote-hud")) { utils.byId("set-remote-hud").value = state.settings.remoteHud ? "on" : "off"; }
  }

  function cycleNavMode() {
    var order = ["smart", "direct", "frame"];
    var idx = utils.arrayIndexOf(order, state.settings.navMode);
    state.settings.navMode = order[(idx + 1) % order.length];
    saveState(i18n.t("modeLabel") + ": " + state.settings.navMode);
    renderModeLabels();
    syncSettingsUI();
  }

  function toggleLanguage() {
    var next = i18n.getLanguage() === "ar" ? "en" : "ar";
    state.settings.language = next;
    i18n.setLanguage(next);
    saveState(i18n.t("msgSaved"));
    renderNewTab();
    browser.syncToolbar();
    syncSettingsUI();
  }

  function handleBack() {
    var activeModal = remote.getActiveModalId();
    if (activeModal === "modal-keyboard") { keyboard.close(); return; }
    if (activeModal === "modal-lite") { closeLiteModal(); return; }
    if (activeModal) { closeModal(activeModal); return; }

    if (browser.isChromeHidden()) {
      browser.setChromeHidden(false);
      return;
    }

    if (browser.canGoBack()) {
      browser.goBack();
      return;
    }

    if (!exitHintArmed) {
      exitHintArmed = true;
      showToast(i18n.t("msgExitHint"));
      if (exitHintTimer) { window.clearTimeout(exitHintTimer); }
      exitHintTimer = window.setTimeout(function () { exitHintArmed = false; }, 4000);
    }
  }

  function handleMenu() {
    var activeModal = remote.getActiveModalId();
    if (activeModal === "modal-menu") {
      closeModal("modal-menu");
      return;
    }
    if (browser.isChromeHidden()) {
      browser.setChromeHidden(false);
    }
    renderModeLabels();
    openModal("modal-menu");
  }

  function bindAutoDir(inputEl) {
    if (!inputEl) { return; }
    var syncDir = function () {
      var val = String(inputEl.value || "");
      if (!val) {
        inputEl.setAttribute("dir", i18n.getLanguage() === "ar" ? "rtl" : "ltr");
      } else {
        inputEl.setAttribute("dir", utils.isArabicText(val) ? "rtl" : "ltr");
      }
    };
    utils.addListener(inputEl, "input", syncDir, false);
    utils.addListener(inputEl, "keyup", syncDir, false);
    syncDir();
  }

  function bindAutoKb(inputEl, isUrl, onSubmit) {
    if (!inputEl) { return; }
    utils.addListener(inputEl, "click", function () {
      if (state.settings.keyboardMode === "auto") {
        keyboard.open(inputEl, { isUrl: isUrl, onSubmit: onSubmit });
      }
    }, false);
  }

  function exportJson() {
    var out = utils.byId("set-export-out");
    var json = JSON.stringify(state, null, 2);
    if (out) {
      out.value = json;
      utils.removeClass(out, "is-hidden");
    }
    try {
      if (window.Blob && window.URL && window.URL.createObjectURL) {
        var blob = new Blob([json], { type: "application/json" });
        var a = document.createElement("a");
        a.href = window.URL.createObjectURL(blob);
        a.download = "hibrowser-backup.json";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () { window.URL.revokeObjectURL(a.href); }, 1000);
      }
    } catch (err) {}
    showToast("Backup JSON ready.");
  }

  function bindEvents() {
    // New tab search
    var ntForm = utils.byId("newtab-form");
    var ntInput = utils.byId("newtab-input");
    if (ntForm && ntInput) {
      ntForm.onsubmit = function (event) {
        utils.preventDefault(event);
        browser.navigate(ntInput.value);
        return false;
      };
      bindAutoKb(ntInput, false, function (val) { browser.navigate(val); });
      bindAutoDir(ntInput);
    }
    bindAutoDir(utils.byId("bms-filter"));
    bindAutoDir(utils.byId("hist-filter"));
    bindAutoDir(utils.byId("bm-edit-name"));
    bindAutoKb(utils.byId("address-input"), true, function (val) { browser.navigate(val); });

    if (utils.byId("newtab-google-btn")) {
      utils.byId("newtab-google-btn").onclick = function () {
        var q = ntInput ? utils.trim(ntInput.value) : "";
        if (q) {
          browser.openDirect("https://www.google.com/search?q=" + encodeURIComponent(q), "Google: " + q);
        } else {
          browser.openDirect("https://www.google.com/", "Google");
        }
      };
    }
    if (utils.byId("newtab-kb-btn")) {
      utils.byId("newtab-kb-btn").onclick = function () {
        keyboard.open(ntInput, { isUrl: false, onSubmit: function (val) { browser.navigate(val); } });
      };
    }
    if (utils.byId("newtab-mode-btn")) { utils.byId("newtab-mode-btn").onclick = cycleNavMode; }
    if (utils.byId("newtab-add-bm")) { utils.byId("newtab-add-bm").onclick = function () { openBookmarkEdit(null); }; }
    if (utils.byId("newtab-open-bms")) {
      utils.byId("newtab-open-bms").onclick = function () { renderBookmarksDrawer(); openModal("modal-bookmarks"); };
    }
    if (utils.byId("newtab-open-history")) {
      utils.byId("newtab-open-history").onclick = function () { renderHistoryDrawer(); openModal("modal-history"); };
    }

    // Toolbar buttons opening drawers
    if (utils.byId("btn-lite")) {
      utils.byId("btn-lite").onclick = function () { openLiteModal("", false); };
    }
    if (utils.byId("btn-tabs")) {
      utils.byId("btn-tabs").onclick = function () { renderTabsDrawer(); openModal("modal-tabs"); };
    }
    if (utils.byId("btn-menu")) { utils.byId("btn-menu").onclick = handleMenu; }

    // Lite Video & Reader modal controls
    if (utils.byId("lite-close-btn")) { utils.byId("lite-close-btn").onclick = closeLiteModal; }
    if (utils.byId("lite-form")) {
      utils.byId("lite-form").onsubmit = function (event) {
        utils.preventDefault(event);
        extractLitePage(utils.byId("lite-url-input").value);
        return false;
      };
    }
    if (utils.byId("lite-play-btn")) {
      utils.byId("lite-play-btn").onclick = function () {
        playLiteVideo(utils.byId("lite-url-input").value);
      };
    }
    if (utils.byId("lite-kb-btn")) {
      utils.byId("lite-kb-btn").onclick = function () {
        keyboard.open(utils.byId("lite-url-input"), { isUrl: true });
      };
    }
    if (utils.byId("lite-direct-btn")) {
      utils.byId("lite-direct-btn").onclick = function () {
        var u = utils.byId("lite-url-input").value || browser.getCurrentUrl();
        var parsed = utils.parseAddressInput(u, state.settings.searchEngine);
        if (parsed.url) {
          closeLiteModal();
          browser.openDirect(parsed.url, parsed.title);
        }
      };
    }
    if (utils.byId("lite-rw-btn")) {
      utils.byId("lite-rw-btn").onclick = function () { handleLiteMediaKey("REWIND"); };
    }
    if (utils.byId("lite-pp-btn")) {
      utils.byId("lite-pp-btn").onclick = function () { handleLiteMediaKey("PLAY_PAUSE"); };
    }
    if (utils.byId("lite-ff-btn")) {
      utils.byId("lite-ff-btn").onclick = function () { handleLiteMediaKey("FAST_FORWARD"); };
    }
    if (utils.byId("lite-stop-btn")) {
      utils.byId("lite-stop-btn").onclick = stopLiteVideo;
    }
    if (utils.byId("lite-fs-btn")) {
      utils.byId("lite-fs-btn").onclick = function () {
        var v = utils.byId("lite-video");
        var req = v && (v.requestFullscreen || v.webkitRequestFullscreen || v.webkitEnterFullscreen);
        if (req) {
          try { req.call(v); } catch (e) {}
        } else {
          showToast("Fullscreen unavailable on this video element.");
        }
      };
    }
    var liteVid = utils.byId("lite-video");
    if (liteVid) {
      liteVid.onerror = function () {
        setLiteStatus("Playback error: unsupported codec, network failure, or CORS restriction on this TV.");
      };
      liteVid.onloadedmetadata = function () {
        setLiteStatus("Video ready (" + Math.round(liteVid.videoWidth || 0) + "x" + Math.round(liteVid.videoHeight || 0) + ").");
      };
    }
    if (utils.byId("menu-lite")) {
      utils.byId("menu-lite").onclick = function () {
        closeModal("modal-menu");
        openLiteModal("", false);
      };
    }

    // Menu actions
    if (utils.byId("menu-close-btn")) { utils.byId("menu-close-btn").onclick = function () { closeModal("modal-menu"); }; }
    if (utils.byId("menu-newtab")) {
      utils.byId("menu-newtab").onclick = function () { closeModal("modal-menu"); browser.createTab("", i18n.t("tabNewTitle")); };
    }
    if (utils.byId("menu-tabs")) {
      utils.byId("menu-tabs").onclick = function () { closeModal("modal-menu"); renderTabsDrawer(); openModal("modal-tabs"); };
    }
    if (utils.byId("menu-bookmarks")) {
      utils.byId("menu-bookmarks").onclick = function () { closeModal("modal-menu"); renderBookmarksDrawer(); openModal("modal-bookmarks"); };
    }
    if (utils.byId("menu-history")) {
      utils.byId("menu-history").onclick = function () { closeModal("modal-menu"); renderHistoryDrawer(); openModal("modal-history"); };
    }
    if (utils.byId("menu-fullscreen")) {
      utils.byId("menu-fullscreen").onclick = function () { closeModal("modal-menu"); browser.setChromeHidden(true); };
    }
    if (utils.byId("menu-direct")) {
      utils.byId("menu-direct").onclick = function () {
        closeModal("modal-menu");
        var u = browser.getCurrentUrl() || utils.byId("address-input").value;
        var parsed = utils.parseAddressInput(u, state.settings.searchEngine);
        if (parsed.url) { browser.openDirect(parsed.url, parsed.title); }
        else { showToast(i18n.t("browserInvalidTitle")); }
      };
    }
    if (utils.byId("menu-mode")) { utils.byId("menu-mode").onclick = cycleNavMode; }
    if (utils.byId("menu-settings")) {
      utils.byId("menu-settings").onclick = function () {
        closeModal("modal-menu");
        syncSettingsUI();
        openModal("modal-settings");
      };
    }
    if (utils.byId("menu-lang")) { utils.byId("menu-lang").onclick = function () { toggleLanguage(); closeModal("modal-menu"); }; }

    // Tabs modal
    if (utils.byId("tabs-close-btn")) { utils.byId("tabs-close-btn").onclick = function () { closeModal("modal-tabs"); }; }
    if (utils.byId("tabs-add-btn")) {
      utils.byId("tabs-add-btn").onclick = function () { closeModal("modal-tabs"); browser.createTab("", i18n.t("tabNewTitle")); };
    }

    // Bookmarks modal
    if (utils.byId("bms-close-btn")) { utils.byId("bms-close-btn").onclick = function () { closeModal("modal-bookmarks"); }; }
    if (utils.byId("bms-add-btn")) { utils.byId("bms-add-btn").onclick = function () { openBookmarkEdit(null); }; }
    if (utils.byId("bms-filter")) {
      utils.addListener(utils.byId("bms-filter"), "input", renderBookmarksDrawer, false);
      utils.addListener(utils.byId("bms-filter"), "keyup", renderBookmarksDrawer, false);
    }

    // Bookmark edit modal
    var bmForm = utils.byId("bm-edit-form");
    if (bmForm) {
      bmForm.onsubmit = function (event) {
        utils.preventDefault(event);
        var name = utils.trim(utils.byId("bm-edit-name").value);
        var url = utils.normalizeHttpUrl(utils.byId("bm-edit-url").value);
        if (!url) {
          utils.setText(utils.byId("bm-edit-error"), i18n.t("browserInvalidTitle"));
          return false;
        }
        var label = name || utils.getDisplayTitle(url);
        if (editingBookmarkId) {
          var i;
          for (i = 0; i < state.bookmarks.length; i += 1) {
            if (state.bookmarks[i].id === editingBookmarkId) {
              state.bookmarks[i].title = label;
              state.bookmarks[i].url = url;
              break;
            }
          }
          saveState(i18n.t("msgBookmarkUpdated"));
        } else {
          state.bookmarks.unshift({ id: utils.createId("bm"), title: label, url: url, createdAt: new Date().getTime() });
          state.bookmarks = state.bookmarks.slice(0, MAX_BOOKMARKS);
          saveState(i18n.t("msgBookmarkAdded"));
        }
        editingBookmarkId = "";
        closeModal("modal-bookmark-edit");
        renderBookmarksDrawer();
        renderNewTab();
        browser.syncToolbar();
        return false;
      };
    }
    if (utils.byId("bm-edit-cancel")) { utils.byId("bm-edit-cancel").onclick = function () { closeModal("modal-bookmark-edit"); }; }
    if (utils.byId("bm-kb-name")) { utils.byId("bm-kb-name").onclick = function () { keyboard.open(utils.byId("bm-edit-name"), { isUrl: false }); }; }
    if (utils.byId("bm-kb-url")) { utils.byId("bm-kb-url").onclick = function () { keyboard.open(utils.byId("bm-edit-url"), { isUrl: true }); }; }

    // History modal
    if (utils.byId("hist-close-btn")) { utils.byId("hist-close-btn").onclick = function () { closeModal("modal-history"); }; }
    if (utils.byId("hist-filter")) {
      utils.addListener(utils.byId("hist-filter"), "input", renderHistoryDrawer, false);
      utils.addListener(utils.byId("hist-filter"), "keyup", renderHistoryDrawer, false);
    }
    if (utils.byId("hist-clear-btn")) {
      utils.byId("hist-clear-btn").onclick = function () {
        openConfirm(i18n.t("modalConfirmClearHistory"), i18n.t("modalConfirmClearHistoryBody"), function () {
          state.history = [];
          saveState(i18n.t("msgHistoryCleared"));
          renderHistoryDrawer();
          renderNewTab();
        });
      };
    }

    // Settings modal
    if (utils.byId("set-close-btn")) { utils.byId("set-close-btn").onclick = function () { closeModal("modal-settings"); }; }
    if (utils.byId("set-language")) {
      utils.byId("set-language").onchange = function () {
        state.settings.language = this.value;
        i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
        renderNewTab();
        browser.syncToolbar();
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-nav-mode")) {
      utils.byId("set-nav-mode").onchange = function () {
        state.settings.navMode = this.value;
        renderModeLabels();
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-search-engine")) {
      utils.byId("set-search-engine").onchange = function () {
        state.settings.searchEngine = this.value;
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-kb-mode")) {
      utils.byId("set-kb-mode").onchange = function () {
        state.settings.keyboardMode = this.value;
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-perf-mode")) {
      utils.byId("set-perf-mode").onchange = function () {
        state.settings.perfMode = this.value;
        applyPerf();
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-remote-hud")) {
      utils.byId("set-remote-hud").onchange = function () {
        state.settings.remoteHud = this.value === "on";
        remote.setHudEnabled(state.settings.remoteHud);
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-export-btn")) { utils.byId("set-export-btn").onclick = exportJson; }
    if (utils.byId("set-import-btn")) {
      utils.byId("set-import-btn").onclick = function () {
        var f = utils.byId("set-import-file");
        if (f && f.click) { f.click(); }
      };
    }
    if (utils.byId("set-import-file")) {
      utils.byId("set-import-file").onchange = function () {
        if (!this.files || !this.files.length || typeof FileReader !== "function") { return; }
        var reader = new FileReader();
        reader.onload = function () {
          try {
            state = storage.normalize(JSON.parse(String(reader.result || "")));
            i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
            applyPerf();
            remote.setHudEnabled(state.settings.remoteHud);
            saveState("Imported.");
            renderNewTab();
            syncSettingsUI();
          } catch (err) {
            showToast("Invalid JSON file.");
          }
        };
        reader.readAsText(this.files[0]);
        this.value = "";
      };
    }
    if (utils.byId("set-reset-btn")) {
      utils.byId("set-reset-btn").onclick = function () {
        openConfirm(i18n.t("modalConfirmReset"), i18n.t("modalConfirmResetBody"), function () {
          storage.clear(function () {
            state = storage.defaults();
            state.bookmarks = STARTER_BOOKMARKS.slice(0);
            i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
            applyPerf();
            remote.setHudEnabled(false);
            browser.init([], "", browserCallbacks);
            saveState(i18n.t("msgResetDone"));
            closeModal("modal-settings");
            renderNewTab();
          });
        });
      };
    }

    // Confirm modal
    if (utils.byId("confirm-cancel-btn")) { utils.byId("confirm-cancel-btn").onclick = function () { closeModal("modal-confirm"); }; }
    if (utils.byId("confirm-ok-btn")) {
      utils.byId("confirm-ok-btn").onclick = function () {
        var fn = confirmCallback;
        confirmCallback = null;
        closeModal("modal-confirm");
        if (typeof fn === "function") { fn(); }
      };
    }

    utils.addListener(window, "online", updateConnection, false);
    utils.addListener(window, "offline", updateConnection, false);
  }

  var browserCallbacks = {
    getNavMode: function () { return state.settings.navMode; },
    getSearchEngine: function () { return state.settings.searchEngine; },
    isBookmarked: isBookmarked,
    onToggleBookmark: toggleBookmarkQuick,
    onVisit: addHistory,
    onRenderNewTab: renderNewTab,
    onOpenMedia: openLiteModal,
    onTabsChange: function (tabState) {
      state.tabs = tabState.tabs;
      state.activeTabId = tabState.activeTabId;
      saveState();
    },
    onBeforeLeave: function (tabState) {
      state.tabs = tabState.tabs;
      state.activeTabId = tabState.activeTabId;
      saveStateSync();
    },
    onToast: showToast
  };

  function start(loadedState) {
    state = storage.normalize(loadedState);
    if (!state.bookmarks.length) {
      state.bookmarks = STARTER_BOOKMARKS.slice(0);
      saveState();
    }

    i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
    applyPerf();
    remote.setHudEnabled(state.settings.remoteHud);

    browser.init(state.tabs, state.activeTabId, browserCallbacks);
    browser.bind();
    keyboard.bind();
    bindEvents();

    remote.setHandlers({
      onBack: handleBack,
      onMenu: handleMenu,
      onMediaKey: handleLiteMediaKey,
      onColorKey: function (color) {
        if (color === "COLOR_RED") { browser.goHome(); }
        else if (color === "COLOR_GREEN") { browser.toggleChrome(); }
        else if (color === "COLOR_YELLOW") { renderBookmarksDrawer(); openModal("modal-bookmarks"); }
        else if (color === "COLOR_BLUE") { syncSettingsUI(); openModal("modal-settings"); }
      }
    });
    remote.bindGlobalEvents();

    renderNewTab();
    window.setInterval(updateClock, 30000);

    var initialFocus = utils.byId("newtab-input");
    if (browser.getCurrentUrl()) {
      initialFocus = utils.byId("address-input");
    }
    if (initialFocus) {
      remote.applyFocus(initialFocus, true);
    }
  }

  if (storage && storage.load) {
    storage.load(start);
  } else {
    start({});
  }
}(window, document));
