(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var storage = window.HiBrowserStorage;
  var i18n = window.HiBrowserI18n;
  var remote = window.HiBrowserRemote;
  var keyboard = window.HiBrowserKeyboard;
  var browser = window.HiBrowserEngine;
  var media = window.HiBrowserMedia;
  var diag = window.HiBrowserDiagnostics;

  var MAX_HISTORY = 100;
  var MAX_BOOKMARKS = 200;

  var state = null;
  var currentView = "home";
  var viewHistory = [];
  var editingBookmarkId = "";
  var confirmCallback = null;
  var exitHintArmed = false;
  var exitHintTimer = null;
  var clockTimer = null;

  var STARTER_BOOKMARKS = [
    { id: "bm-seed-google", title: "Google", url: "https://www.google.com/", createdAt: 1 },
    { id: "bm-seed-youtube", title: "YouTube", url: "https://www.youtube.com/", createdAt: 2 },
    { id: "bm-seed-wiki", title: "Wikipedia", url: "https://www.wikipedia.org/", createdAt: 3 },
    { id: "bm-seed-wiki-ar", title: "ويكيبيديا", url: "https://ar.wikipedia.org/", createdAt: 4 },
    { id: "bm-seed-bbc-ar", title: "BBC Arabic", url: "https://www.bbc.com/arabic", createdAt: 5 },
    { id: "bm-seed-archive", title: "Internet Archive", url: "https://archive.org/", createdAt: 6 }
  ];

  function setStatus(message) {
    utils.setText(utils.byId("app-status"), message || "");
  }

  function updateConnectionStatus() {
    var badge = utils.byId("connection-badge");
    var label = utils.byId("connection-text");
    if (!badge || !label) {
      return;
    }
    var online = !(window.navigator && window.navigator.onLine === false);
    utils.toggleClass(badge, "is-offline", !online);
    utils.toggleClass(badge, "is-online", online);
    utils.setText(label, online ? i18n.t("statusOnline") : i18n.t("statusOffline"));
  }

  function updateClock() {
    var el = utils.byId("header-clock");
    if (el) {
      utils.setText(el, utils.formatClock(new Date()));
    }
  }

  function applyPerformanceMode() {
    if (document.body) {
      utils.toggleClass(document.body, "perf-ultra", state.settings.perfMode === "ultra");
    }
  }

  function saveState(message) {
    storage.save(state, function (saved) {
      if (!saved) {
        setStatus(i18n.t("msgStorageError"));
      } else if (message) {
        setStatus(message);
      }
    });
  }

  function saveStateSync() {
    if (storage.saveSync) {
      storage.saveSync(state);
    }
  }

  function isBookmarked(url) {
    if (!url) {
      return false;
    }
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].url === url) {
        return true;
      }
    }
    return false;
  }

  function addVisitHistory(url, title) {
    var safeUrl = utils.normalizeHttpUrl(url);
    if (!safeUrl) {
      return;
    }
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
    if (currentView === "home") {
      renderHome();
    } else if (currentView === "history") {
      renderHistory();
    }
  }

  function toggleBookmarkQuick(url, title) {
    var safeUrl = utils.normalizeHttpUrl(url);
    if (!safeUrl) {
      setStatus(i18n.t("browserInvalidTitle"));
      return;
    }
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].url === safeUrl) {
        state.bookmarks.splice(i, 1);
        saveState(i18n.t("msgBookmarkRemoved"));
        renderHome();
        renderBookmarks();
        return;
      }
    }
    if (state.bookmarks.length >= MAX_BOOKMARKS) {
      setStatus("Bookmark limit reached (" + MAX_BOOKMARKS + ").");
      return;
    }
    state.bookmarks.unshift({
      id: utils.createId("bm"),
      title: utils.trim(title).substring(0, 80) || utils.getDisplayTitle(safeUrl),
      url: safeUrl,
      createdAt: new Date().getTime()
    });
    saveState(i18n.t("msgBookmarkAdded"));
    renderHome();
    renderBookmarks();
  }

  function showView(name, pushStack) {
    var nextScreen = utils.byId("screen-" + name);
    if (!nextScreen) {
      return;
    }
    if (name !== currentView) {
      remote.rememberFocus("view-" + currentView);
      if (pushStack !== false) {
        viewHistory.push(currentView);
        if (viewHistory.length > 20) {
          viewHistory.shift();
        }
      }
    }
    currentView = name;

    var screens = document.querySelectorAll(".screen");
    var i;
    for (i = 0; i < screens.length; i += 1) {
      utils.toggleClass(screens[i], "is-hidden", screens[i].id !== "screen-" + name);
    }

    var navBtns = document.querySelectorAll("[data-nav-view]");
    for (i = 0; i < navBtns.length; i += 1) {
      var target = navBtns[i].getAttribute("data-nav-view");
      utils.toggleClass(navBtns[i], "is-active", target === name);
    }

    if (name === "home") {
      renderHome();
    } else if (name === "browser") {
      browser.resizeFrame();
      browser.renderTabs();
      browser.syncToolbar();
    } else if (name === "bookmarks") {
      renderBookmarks();
    } else if (name === "history") {
      renderHistory();
    } else if (name === "media") {
      media.renderCodecMatrix();
    } else if (name === "diagnostics") {
      diag.runAll();
    } else if (name === "settings") {
      syncSettingsUI();
    }

    if (name === "home") {
      var homeInput = utils.byId("home-search-input");
      if (homeInput) {
        remote.applyFocus(homeInput, true);
        return;
      }
    }
    remote.restoreFocus("view-" + name, nextScreen);
  }

  function renderHome() {
    var bmContainer = utils.byId("home-bookmarks-list");
    var bmEmpty = utils.byId("home-bookmarks-empty");
    if (bmContainer) {
      utils.clearElement(bmContainer);
      var count = Math.min(state.bookmarks.length, 8);
      if (bmEmpty) {
        utils.toggleClass(bmEmpty, "is-hidden", count > 0);
      }
      var i;
      for (i = 0; i < count; i += 1) {
        (function (bm) {
          var card = utils.makeEl("button", "tile-card");
          card.type = "button";
          var initial = utils.trim(bm.title).charAt(0).toUpperCase() || "W";
          card.appendChild(utils.makeEl("span", "tile-icon", initial));
          card.appendChild(utils.makeEl("span", "tile-title", bm.title));
          card.appendChild(utils.makeEl("span", "tile-url", utils.getDisplayTitle(bm.url)));
          card.onclick = function () {
            browser.navigate(bm.url);
          };
          bmContainer.appendChild(card);
        }(state.bookmarks[i]));
      }
    }

    var recContainer = utils.byId("home-recent-list");
    var recEmpty = utils.byId("home-recent-empty");
    if (recContainer) {
      utils.clearElement(recContainer);
      var rCount = Math.min(state.history.length, 6);
      if (recEmpty) {
        utils.toggleClass(recEmpty, "is-hidden", rCount > 0);
      }
      var j;
      for (j = 0; j < rCount; j += 1) {
        (function (visit) {
          var item = utils.makeEl("button", "recent-card");
          item.type = "button";
          item.appendChild(utils.makeEl("span", "recent-title", visit.title));
          item.appendChild(utils.makeEl("span", "recent-url", utils.getDisplayTitle(visit.url)));
          item.onclick = function () {
            browser.navigate(visit.url);
          };
          recContainer.appendChild(item);
        }(state.history[j]));
      }
    }

    var modeEl = utils.byId("home-mode-btn");
    if (modeEl) {
      var m = state.settings.navMode;
      var label = m === "direct" ? i18n.t("modeDirect") : (m === "frame" ? i18n.t("modeFrame") : i18n.t("modeSmart"));
      utils.setText(modeEl, i18n.t("modeLabel") + ": " + label);
    }
  }

  function renderBookmarks() {
    var container = utils.byId("bookmarks-list");
    var empty = utils.byId("bookmarks-empty");
    var filterInput = utils.byId("bookmarks-filter");
    var filter = filterInput ? utils.trim(filterInput.value).toLowerCase() : "";
    if (!container) {
      return;
    }
    utils.clearElement(container);
    var shown = 0;
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      (function (bm) {
        if (filter && (bm.title + " " + bm.url).toLowerCase().indexOf(filter) < 0) {
          return;
        }
        var row = utils.makeEl("div", "manage-card");
        var info = utils.makeEl("div", "manage-info");
        info.appendChild(utils.makeEl("span", "manage-title", bm.title));
        info.appendChild(utils.makeEl("span", "manage-url", bm.url));
        row.appendChild(info);

        var actions = utils.makeEl("div", "manage-actions");
        var openBtn = utils.makeEl("button", "button button-primary button-sm", i18n.t("btnOpen"));
        openBtn.type = "button";
        openBtn.onclick = function () {
          browser.navigate(bm.url);
        };
        actions.appendChild(openBtn);

        var directBtn = utils.makeEl("button", "button button-secondary button-sm", i18n.t("btnOpenDirect"));
        directBtn.type = "button";
        directBtn.onclick = function () {
          browser.openDirect(bm.url, bm.title);
        };
        actions.appendChild(directBtn);

        var editBtn = utils.makeEl("button", "button button-secondary button-sm", i18n.t("btnEdit"));
        editBtn.type = "button";
        editBtn.onclick = function () {
          openBookmarkModal(bm);
        };
        actions.appendChild(editBtn);

        var delBtn = utils.makeEl("button", "button button-danger button-sm", i18n.t("btnRemove"));
        delBtn.type = "button";
        delBtn.onclick = function () {
          openConfirm(i18n.t("modalConfirmDeleteBookmark"), bm.title + " — " + bm.url, function () {
            removeBookmarkById(bm.id);
          });
        };
        actions.appendChild(delBtn);

        row.appendChild(actions);
        container.appendChild(row);
        shown += 1;
      }(state.bookmarks[i]));
    }
    if (empty) {
      utils.toggleClass(empty, "is-hidden", shown > 0);
    }
  }

  function removeBookmarkById(id) {
    var next = [];
    var i;
    for (i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].id !== id) {
        next.push(state.bookmarks[i]);
      }
    }
    state.bookmarks = next;
    saveState(i18n.t("msgBookmarkRemoved"));
    renderBookmarks();
    renderHome();
    browser.syncToolbar();
  }

  function renderHistory() {
    var container = utils.byId("history-list");
    var empty = utils.byId("history-empty");
    var filterInput = utils.byId("history-filter");
    var filter = filterInput ? utils.trim(filterInput.value).toLowerCase() : "";
    if (!container) {
      return;
    }
    utils.clearElement(container);
    var shown = 0;
    var i;
    for (i = 0; i < state.history.length; i += 1) {
      (function (visit, idx) {
        if (filter && (visit.title + " " + visit.url).toLowerCase().indexOf(filter) < 0) {
          return;
        }
        var row = utils.makeEl("div", "manage-card");
        var info = utils.makeEl("div", "manage-info");
        info.appendChild(utils.makeEl("span", "manage-title", visit.title));
        info.appendChild(utils.makeEl("span", "manage-url", visit.url + (visit.visitedAt ? "  ·  " + utils.formatTimestamp(visit.visitedAt) : "")));
        row.appendChild(info);

        var actions = utils.makeEl("div", "manage-actions");
        var openBtn = utils.makeEl("button", "button button-primary button-sm", i18n.t("btnOpen"));
        openBtn.type = "button";
        openBtn.onclick = function () { browser.navigate(visit.url); };
        actions.appendChild(openBtn);

        var directBtn = utils.makeEl("button", "button button-secondary button-sm", i18n.t("btnOpenDirect"));
        directBtn.type = "button";
        directBtn.onclick = function () { browser.openDirect(visit.url, visit.title); };
        actions.appendChild(directBtn);

        var rmBtn = utils.makeEl("button", "button button-secondary button-sm", i18n.t("btnRemove"));
        rmBtn.type = "button";
        rmBtn.onclick = function () {
          state.history.splice(idx, 1);
          saveState();
          renderHistory();
          renderHome();
        };
        actions.appendChild(rmBtn);

        row.appendChild(actions);
        container.appendChild(row);
        shown += 1;
      }(state.history[i], i));
    }
    if (empty) {
      utils.toggleClass(empty, "is-hidden", shown > 0);
    }
  }

  function openBookmarkModal(bm) {
    var modal = utils.byId("modal-bookmark");
    var titleEl = utils.byId("bm-modal-title");
    var nameInput = utils.byId("bm-input-title");
    var urlInput = utils.byId("bm-input-url");
    var errEl = utils.byId("bm-modal-error");
    if (!modal || !nameInput || !urlInput) {
      return;
    }
    editingBookmarkId = bm ? bm.id : "";
    utils.setText(titleEl, bm ? i18n.t("modalEditBookmark") : i18n.t("modalAddBookmark"));
    nameInput.value = bm ? bm.title : "";
    urlInput.value = bm ? bm.url : (browser.getCurrentUrl() || "");
    utils.setText(errEl, "");
    utils.removeClass(modal, "is-hidden");
    remote.pushModal("modal-bookmark", nameInput);
  }

  function closeBookmarkModal() {
    var modal = utils.byId("modal-bookmark");
    if (!modal || utils.hasClass(modal, "is-hidden")) {
      return;
    }
    utils.addClass(modal, "is-hidden");
    editingBookmarkId = "";
    remote.popModal("modal-bookmark");
  }

  function openConfirm(title, body, onConfirm) {
    var modal = utils.byId("modal-confirm");
    if (!modal) {
      return;
    }
    confirmCallback = onConfirm;
    utils.setText(utils.byId("confirm-modal-title"), title || i18n.t("btnConfirm"));
    utils.setText(utils.byId("confirm-modal-body"), body || "");
    utils.removeClass(modal, "is-hidden");
    remote.pushModal("modal-confirm", utils.byId("confirm-cancel-btn"));
  }

  function closeConfirm() {
    var modal = utils.byId("modal-confirm");
    if (!modal || utils.hasClass(modal, "is-hidden")) {
      return;
    }
    utils.addClass(modal, "is-hidden");
    confirmCallback = null;
    remote.popModal("modal-confirm");
  }

  function openQuickMenu() {
    var modal = utils.byId("modal-menu");
    if (!modal) {
      return;
    }
    utils.removeClass(modal, "is-hidden");
    remote.pushModal("modal-menu", modal.querySelector("button"));
  }

  function closeQuickMenu() {
    var modal = utils.byId("modal-menu");
    if (!modal || utils.hasClass(modal, "is-hidden")) {
      return;
    }
    utils.addClass(modal, "is-hidden");
    remote.popModal("modal-menu");
  }

  function toggleQuickMenu() {
    var modal = utils.byId("modal-menu");
    if (modal && !utils.hasClass(modal, "is-hidden")) {
      closeQuickMenu();
    } else {
      openQuickMenu();
    }
  }

  function cycleNavMode() {
    var order = ["smart", "direct", "frame"];
    var idx = utils.arrayIndexOf(order, state.settings.navMode);
    state.settings.navMode = order[(idx + 1) % order.length];
    saveState(i18n.t("modeLabel") + ": " + state.settings.navMode);
    renderHome();
    browser.syncToolbar();
    syncSettingsUI();
  }

  function toggleLanguage() {
    var cur = i18n.getLanguage();
    var next = cur === "ar" ? "en" : "ar";
    state.settings.language = next;
    i18n.setLanguage(next);
    saveState(i18n.t("msgSaved"));
    updateConnectionStatus();
    renderHome();
    renderBookmarks();
    renderHistory();
    browser.renderTabs();
    browser.syncToolbar();
    syncSettingsUI();
  }

  function syncSettingsUI() {
    if (utils.byId("set-language")) { utils.byId("set-language").value = state.settings.language; }
    if (utils.byId("set-startup")) { utils.byId("set-startup").value = state.settings.startup; }
    if (utils.byId("set-nav-mode")) { utils.byId("set-nav-mode").value = state.settings.navMode; }
    if (utils.byId("set-search-engine")) { utils.byId("set-search-engine").value = state.settings.searchEngine; }
    if (utils.byId("set-kb-mode")) { utils.byId("set-kb-mode").value = state.settings.keyboardMode; }
    if (utils.byId("set-perf-mode")) { utils.byId("set-perf-mode").value = state.settings.perfMode; }
    if (utils.byId("set-frame-banner")) { utils.byId("set-frame-banner").value = state.settings.frameBanner ? "on" : "off"; }
    if (utils.byId("set-remote-hud")) { utils.byId("set-remote-hud").value = state.settings.remoteHud ? "on" : "off"; }
  }

  function exportJson() {
    var out = utils.byId("settings-export-output");
    var json = JSON.stringify(state, null, 2);
    if (out) {
      out.value = json;
      utils.removeClass(out, "is-hidden");
    }
    try {
      if (window.Blob && window.URL && window.URL.createObjectURL) {
        var blob = new Blob([json], { type: "application/json" });
        var link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.download = "hibrowser-backup.json";
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () { window.URL.revokeObjectURL(link.href); }, 1000);
        setStatus("Backup JSON exported.");
        return;
      }
    } catch (err) {}
    setStatus("Backup JSON is displayed below.");
  }

  function importJson(file) {
    if (!file || typeof FileReader !== "function") {
      setStatus("File import is not supported in this TV browser.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        state = storage.normalize(parsed);
        applyPerformanceMode();
        i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
        remote.setHudEnabled(state.settings.remoteHud);
        saveState("Backup imported.");
        renderHome();
        renderBookmarks();
        renderHistory();
        syncSettingsUI();
      } catch (err) {
        setStatus("Invalid HiBrowser JSON file.");
      }
    };
    reader.readAsText(file);
  }

  function handleBack() {
    var activeModal = remote.getActiveModalId();
    if (activeModal === "modal-keyboard") { keyboard.close(); return; }
    if (activeModal === "modal-bookmark") { closeBookmarkModal(); return; }
    if (activeModal === "modal-confirm") { closeConfirm(); return; }
    if (activeModal === "modal-menu") { closeQuickMenu(); return; }

    if (currentView === "browser" && browser.canGoBack()) {
      browser.goBack();
      return;
    }

    if (currentView !== "home") {
      if (viewHistory.length > 0) {
        showView(viewHistory.pop(), false);
      } else {
        showView("home", false);
      }
      return;
    }

    if (!exitHintArmed) {
      exitHintArmed = true;
      setStatus(i18n.t("msgExitHint"));
      if (exitHintTimer) {
        window.clearTimeout(exitHintTimer);
      }
      exitHintTimer = window.setTimeout(function () {
        exitHintArmed = false;
      }, 4000);
    }
  }

  function bindAutoKeyboard(inputEl, isUrl, onSubmit) {
    if (!inputEl) {
      return;
    }
    utils.addListener(inputEl, "click", function () {
      if (state.settings.keyboardMode === "auto") {
        keyboard.open(inputEl, { isUrl: isUrl, onSubmit: onSubmit });
      }
    }, false);
  }

  function bindEvents() {
    var navBtns = document.querySelectorAll("[data-nav-view]");
    var i;
    for (i = 0; i < navBtns.length; i += 1) {
      navBtns[i].onclick = function () {
        var view = this.getAttribute("data-nav-view");
        closeQuickMenu();
        showView(view);
      };
    }

    // Header actions
    if (utils.byId("header-lang-btn")) {
      utils.byId("header-lang-btn").onclick = toggleLanguage;
    }
    if (utils.byId("header-menu-btn")) {
      utils.byId("header-menu-btn").onclick = toggleQuickMenu;
    }

    // Home screen controls
    var homeForm = utils.byId("home-search-form");
    var homeInput = utils.byId("home-search-input");
    if (homeForm && homeInput) {
      homeForm.onsubmit = function (event) {
        utils.preventDefault(event);
        browser.navigate(homeInput.value);
        return false;
      };
      bindAutoKeyboard(homeInput, false, function (val) {
        browser.navigate(val);
      });
    }
    if (utils.byId("home-kb-btn")) {
      utils.byId("home-kb-btn").onclick = function () {
        keyboard.open(homeInput, {
          isUrl: false,
          onSubmit: function (val) { browser.navigate(val); }
        });
      };
    }
    if (utils.byId("home-clear-btn")) {
      utils.byId("home-clear-btn").onclick = function () {
        if (homeInput) {
          homeInput.value = "";
          remote.applyFocus(homeInput);
        }
      };
    }
    if (utils.byId("home-google-btn")) {
      utils.byId("home-google-btn").onclick = function () {
        var q = homeInput ? utils.trim(homeInput.value) : "";
        if (q) {
          browser.openDirect("https://www.google.com/search?q=" + encodeURIComponent(q), "Google: " + q);
        } else {
          browser.openDirect("https://www.google.com/", "Google");
        }
      };
    }
    if (utils.byId("home-mode-btn")) {
      utils.byId("home-mode-btn").onclick = cycleNavMode;
    }
    if (utils.byId("home-add-bm-btn")) {
      utils.byId("home-add-bm-btn").onclick = function () { openBookmarkModal(null); };
    }

    // Bookmarks screen
    if (utils.byId("bm-add-btn")) {
      utils.byId("bm-add-btn").onclick = function () { openBookmarkModal(null); };
    }
    if (utils.byId("bookmarks-filter")) {
      utils.addListener(utils.byId("bookmarks-filter"), "input", renderBookmarks, false);
      utils.addListener(utils.byId("bookmarks-filter"), "keyup", renderBookmarks, false);
    }

    // Bookmark modal
    var bmForm = utils.byId("bm-form");
    if (bmForm) {
      bmForm.onsubmit = function (event) {
        utils.preventDefault(event);
        var title = utils.trim(utils.byId("bm-input-title").value);
        var url = utils.normalizeHttpUrl(utils.byId("bm-input-url").value);
        var err = utils.byId("bm-modal-error");
        if (!url) {
          utils.setText(err, i18n.t("browserInvalidTitle"));
          return false;
        }
        var label = title || utils.getDisplayTitle(url);
        if (editingBookmarkId) {
          var k;
          for (k = 0; k < state.bookmarks.length; k += 1) {
            if (state.bookmarks[k].id === editingBookmarkId) {
              state.bookmarks[k].title = label;
              state.bookmarks[k].url = url;
              break;
            }
          }
          saveState(i18n.t("msgBookmarkUpdated"));
        } else {
          state.bookmarks.unshift({
            id: utils.createId("bm"),
            title: label,
            url: url,
            createdAt: new Date().getTime()
          });
          state.bookmarks = state.bookmarks.slice(0, MAX_BOOKMARKS);
          saveState(i18n.t("msgBookmarkAdded"));
        }
        closeBookmarkModal();
        renderBookmarks();
        renderHome();
        browser.syncToolbar();
        return false;
      };
    }
    if (utils.byId("bm-cancel-btn")) { utils.byId("bm-cancel-btn").onclick = closeBookmarkModal; }
    if (utils.byId("bm-kb-title")) {
      utils.byId("bm-kb-title").onclick = function () { keyboard.open(utils.byId("bm-input-title"), { isUrl: false }); };
    }
    if (utils.byId("bm-kb-url")) {
      utils.byId("bm-kb-url").onclick = function () { keyboard.open(utils.byId("bm-input-url"), { isUrl: true }); };
    }

    // Confirm modal
    if (utils.byId("confirm-cancel-btn")) { utils.byId("confirm-cancel-btn").onclick = closeConfirm; }
    if (utils.byId("confirm-ok-btn")) {
      utils.byId("confirm-ok-btn").onclick = function () {
        var fn = confirmCallback;
        closeConfirm();
        if (typeof fn === "function") {
          fn();
        }
      };
    }

    // Quick menu modal
    if (utils.byId("menu-close-btn")) { utils.byId("menu-close-btn").onclick = closeQuickMenu; }
    if (utils.byId("menu-lang-btn")) {
      utils.byId("menu-lang-btn").onclick = function () {
        toggleLanguage();
        closeQuickMenu();
      };
    }
    if (utils.byId("menu-mode-btn")) {
      utils.byId("menu-mode-btn").onclick = function () {
        cycleNavMode();
        closeQuickMenu();
      };
    }

    // History screen
    if (utils.byId("history-filter")) {
      utils.addListener(utils.byId("history-filter"), "input", renderHistory, false);
      utils.addListener(utils.byId("history-filter"), "keyup", renderHistory, false);
    }
    if (utils.byId("history-clear-btn")) {
      utils.byId("history-clear-btn").onclick = function () {
        openConfirm(i18n.t("modalConfirmClearHistory"), i18n.t("modalConfirmClearHistoryBody"), function () {
          state.history = [];
          saveState(i18n.t("msgHistoryCleared"));
          renderHistory();
          renderHome();
        });
      };
    }

    // Settings screen
    if (utils.byId("set-language")) {
      utils.byId("set-language").onchange = function () {
        state.settings.language = this.value;
        i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
        saveState(i18n.t("msgSaved"));
        updateConnectionStatus();
        renderHome();
      };
    }
    if (utils.byId("set-startup")) {
      utils.byId("set-startup").onchange = function () {
        state.settings.startup = this.value;
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-nav-mode")) {
      utils.byId("set-nav-mode").onchange = function () {
        state.settings.navMode = this.value;
        saveState(i18n.t("msgSaved"));
        renderHome();
        browser.syncToolbar();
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
        applyPerformanceMode();
        saveState(i18n.t("msgSaved"));
      };
    }
    if (utils.byId("set-frame-banner")) {
      utils.byId("set-frame-banner").onchange = function () {
        state.settings.frameBanner = this.value === "on";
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
    if (utils.byId("settings-export-btn")) { utils.byId("settings-export-btn").onclick = exportJson; }
    if (utils.byId("settings-import-btn")) {
      utils.byId("settings-import-btn").onclick = function () {
        var fileInput = utils.byId("settings-import-file");
        if (fileInput && fileInput.click) {
          fileInput.click();
        }
      };
    }
    if (utils.byId("settings-import-file")) {
      utils.byId("settings-import-file").onchange = function () {
        if (this.files && this.files.length) {
          importJson(this.files[0]);
        }
        this.value = "";
      };
    }
    if (utils.byId("settings-reset-btn")) {
      utils.byId("settings-reset-btn").onclick = function () {
        openConfirm(i18n.t("modalConfirmReset"), i18n.t("modalConfirmResetBody"), function () {
          storage.clear(function () {
            state = storage.defaults();
            state.bookmarks = STARTER_BOOKMARKS.slice(0);
            i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
            applyPerformanceMode();
            remote.setHudEnabled(false);
            browser.init([], "", browserCallbacks);
            saveState(i18n.t("msgResetDone"));
            showView("home", false);
          });
        });
      };
    }

    // Online / offline listeners
    utils.addListener(window, "online", updateConnectionStatus, false);
    utils.addListener(window, "offline", updateConnectionStatus, false);
  }

  var browserCallbacks = {
    getNavMode: function () { return state.settings.navMode; },
    getSearchEngine: function () { return state.settings.searchEngine; },
    shouldShowFrameBanner: function () { return state.settings.frameBanner !== false; },
    isBookmarked: isBookmarked,
    onToggleBookmark: toggleBookmarkQuick,
    onVisit: addVisitHistory,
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
    cycleNavMode: cycleNavMode,
    showBrowserView: function () {
      if (currentView !== "browser") {
        showView("browser");
      }
    },
    onStatus: setStatus
  };

  function seedBookmarksIfNeeded() {
    if (!state.bookmarks.length && !state.history.length && state.version < 2) {
      state.bookmarks = STARTER_BOOKMARKS.slice(0);
      state.version = 2;
      saveState();
    } else if (!state.bookmarks.length) {
      // Fresh install
      state.bookmarks = STARTER_BOOKMARKS.slice(0);
      saveState();
    }
  }

  function start(loadedState, indexedDbAvailable) {
    state = storage.normalize(loadedState);
    if (loadedState && loadedState.version === undefined) {
      state.version = 1;
    }
    seedBookmarksIfNeeded();

    i18n.setLanguage(i18n.resolveLanguage(state.settings.language));
    applyPerformanceMode();
    remote.setHudEnabled(state.settings.remoteHud);

    browser.init(state.tabs, state.activeTabId, browserCallbacks);
    browser.bind();
    keyboard.bind();
    media.bind();
    diag.bind({
      getTestResults: function () { return state.testResults || {}; },
      setTestResult: function (id, status) {
        state.testResults = state.testResults || {};
        state.testResults[id] = status;
        saveState();
      },
      toggleHud: function () {
        state.settings.remoteHud = !state.settings.remoteHud;
        remote.setHudEnabled(state.settings.remoteHud);
        syncSettingsUI();
        saveState();
      }
    });

    bindEvents();

    remote.setHandlers({
      onBack: handleBack,
      onMenu: toggleQuickMenu,
      onMediaKey: media.handleMediaKey,
      onColorKey: function (color) {
        if (color === "COLOR_RED") { showView("home"); }
        else if (color === "COLOR_GREEN") { showView("browser"); }
        else if (color === "COLOR_YELLOW") { showView("bookmarks"); }
        else if (color === "COLOR_BLUE") { showView("diagnostics"); }
      }
    });
    remote.bindGlobalEvents();

    updateClock();
    clockTimer = window.setInterval(updateClock, 30000);
    updateConnectionStatus();
    syncSettingsUI();

    var initialView = state.settings.startup === "browser" ? "browser" : "home";
    showView(initialView, false);
    setStatus(indexedDbAvailable ? "HiBrowser Ready · IndexedDB" : "HiBrowser Ready · LocalStorage");
  }

  if (storage && storage.load) {
    storage.load(start);
  } else {
    start({}, false);
  }
}(window, document));
