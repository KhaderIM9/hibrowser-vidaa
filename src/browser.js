(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var i18n = window.HiBrowserI18n;
  var remote = window.HiBrowserRemote;

  var MAX_TABS = 6;
  var FRAME_TIMEOUT_MS = 15000;
  var PROGRESS_TICK_MS = 350;

  var tabs = [];
  var activeTabId = "";
  var loadTimer = null;
  var progressTimer = null;
  var progressValue = 0;
  var callbacks = {};
  var chromeHidden = false;

  function getActiveTab() {
    var i;
    for (i = 0; i < tabs.length; i += 1) {
      if (tabs[i].id === activeTabId) {
        return tabs[i];
      }
    }
    return tabs.length ? tabs[0] : null;
  }

  function makeTab(url, title) {
    return {
      id: utils.createId("tab"),
      url: url || "",
      title: title || i18n.t("tabNewTitle"),
      history: url ? [url] : [],
      historyIndex: url ? 0 : -1,
      status: "idle",
      mode: "frame"
    };
  }

  function init(savedTabs, savedActiveId, cbs) {
    callbacks = cbs || {};
    tabs = [];
    var i;
    if (utils.isArray(savedTabs) && savedTabs.length > 0) {
      for (i = 0; i < savedTabs.length && tabs.length < MAX_TABS; i += 1) {
        var t = savedTabs[i];
        if (t && typeof t === "object") {
          var safeUrl = utils.normalizeHttpUrl(t.url);
          var hist = [];
          if (utils.isArray(t.history)) {
            for (var h = 0; h < t.history.length && h < 30; h += 1) {
              var hu = utils.normalizeHttpUrl(t.history[h]);
              if (hu) { hist.push(hu); }
            }
          }
          if (!hist.length && safeUrl) {
            hist.push(safeUrl);
          }
          tabs.push({
            id: utils.trim(t.id) || utils.createId("tab"),
            url: safeUrl,
            title: utils.trim(t.title).substring(0, 80) || (safeUrl ? utils.getDisplayTitle(safeUrl) : i18n.t("tabNewTitle")),
            history: hist,
            historyIndex: hist.length ? Math.min(Math.max(0, Number(t.historyIndex) || 0), hist.length - 1) : -1,
            status: "idle",
            mode: t.mode === "direct" ? "direct" : "frame"
          });
        }
      }
    }
    if (!tabs.length) {
      tabs.push(makeTab("", i18n.t("tabNewTitle")));
    }
    activeTabId = savedActiveId || tabs[0].id;
    if (!getActiveTab()) {
      activeTabId = tabs[0].id;
    }
    showActiveSurface();
    syncToolbar();
  }

  function exportTabs() {
    var out = [];
    var i;
    for (i = 0; i < tabs.length && i < MAX_TABS; i += 1) {
      var trimmedHist = tabs[i].history.slice(-20);
      out.push({
        id: tabs[i].id,
        url: tabs[i].url,
        title: tabs[i].title,
        history: trimmedHist,
        historyIndex: Math.min(tabs[i].historyIndex, Math.max(0, trimmedHist.length - 1)),
        mode: tabs[i].mode
      });
    }
    return { tabs: out, activeTabId: activeTabId };
  }

  function getTabs() {
    return tabs.slice(0);
  }

  function getActiveTabId() {
    return activeTabId;
  }

  function notifyPersist() {
    if (callbacks.onTabsChange) {
      callbacks.onTabsChange(exportTabs());
    }
  }

  function getEffectiveMode(requestedMode, parsed) {
    var pref = requestedMode || (callbacks.getNavMode ? callbacks.getNavMode() : "smart");
    if (pref === "direct") { return "direct"; }
    if (pref === "frame") { return "frame"; }
    if (parsed && (parsed.type === "search" || parsed.likelyBlocked)) {
      return "direct";
    }
    return "frame";
  }

  function clearTimers() {
    if (loadTimer) {
      window.clearTimeout(loadTimer);
      loadTimer = null;
    }
    if (progressTimer) {
      window.clearInterval(progressTimer);
      progressTimer = null;
    }
  }

  function setProgress(pct, visible) {
    var track = utils.byId("progress-track");
    var fill = utils.byId("progress-fill");
    if (!track || !fill) {
      return;
    }
    progressValue = Math.max(0, Math.min(100, pct));
    fill.style.width = progressValue + "%";
    utils.toggleClass(track, "is-hidden", !visible);
  }

  function startProgress() {
    clearTimers();
    progressValue = 14;
    setProgress(progressValue, true);
    progressTimer = window.setInterval(function () {
      if (progressValue < 86) {
        progressValue += Math.max(1, (86 - progressValue) * 0.14);
        setProgress(progressValue, true);
      }
    }, PROGRESS_TICK_MS);
  }

  function setHint(visible, text, targetUrl) {
    var strip = utils.byId("hint-strip");
    if (!strip) {
      return;
    }
    if (!visible) {
      utils.addClass(strip, "is-hidden");
      return;
    }
    utils.setText(utils.byId("hint-text"), text || "");
    var btn = utils.byId("hint-direct-btn");
    if (btn) {
      btn.setAttribute("data-url", targetUrl || "");
    }
    utils.removeClass(strip, "is-hidden");
  }

  function showNewTab() {
    var frame = utils.byId("web-frame");
    var newtab = utils.byId("newtab-stage");
    var overlay = utils.byId("status-overlay");
    if (frame) {
      utils.addClass(frame, "is-hidden");
      try { frame.src = "about:blank"; } catch (e) {}
    }
    if (overlay) {
      utils.addClass(overlay, "is-hidden");
    }
    if (newtab) {
      utils.removeClass(newtab, "is-hidden");
    }
    setHint(false);
    if (callbacks.onRenderNewTab) {
      callbacks.onRenderNewTab();
    }
  }

  function showStatusOverlay(kind, title, body, targetUrl, showDirect, showRetry) {
    var frame = utils.byId("web-frame");
    var newtab = utils.byId("newtab-stage");
    var overlay = utils.byId("status-overlay");
    var badge = utils.byId("overlay-badge");
    var urlEl = utils.byId("overlay-url");
    var directBtn = utils.byId("overlay-direct-btn");
    var retryBtn = utils.byId("overlay-retry-btn");
    if (!overlay) {
      return;
    }
    if (frame) { utils.addClass(frame, "is-hidden"); }
    if (newtab) { utils.addClass(newtab, "is-hidden"); }
    utils.setText(badge, kind || "INFO");
    badge.className = "status-badge badge-" + String(kind || "info").toLowerCase();
    utils.setText(utils.byId("overlay-title"), title || "");
    utils.setText(utils.byId("overlay-body"), body || "");
    utils.setText(urlEl, targetUrl || "");
    utils.toggleClass(urlEl, "is-hidden", !targetUrl);
    utils.toggleClass(directBtn, "is-hidden", !showDirect);
    utils.toggleClass(retryBtn, "is-hidden", !showRetry);
    if (directBtn) { directBtn.setAttribute("data-url", targetUrl || ""); }
    if (retryBtn) { retryBtn.setAttribute("data-url", targetUrl || ""); }
    utils.removeClass(overlay, "is-hidden");
  }

  function showFrame() {
    var frame = utils.byId("web-frame");
    var newtab = utils.byId("newtab-stage");
    var overlay = utils.byId("status-overlay");
    if (newtab) { utils.addClass(newtab, "is-hidden"); }
    if (overlay) { utils.addClass(overlay, "is-hidden"); }
    if (frame) { utils.removeClass(frame, "is-hidden"); }
  }

  function showActiveSurface() {
    var tab = getActiveTab();
    if (!tab || !tab.url) {
      showNewTab();
    } else if (tab.mode === "frame") {
      loadInFrame(tab, tab.url, false);
    } else {
      showNewTab();
    }
  }

  function syncToolbar() {
    var tab = getActiveTab();
    var addr = utils.byId("address-input");
    var backBtn = utils.byId("btn-back");
    var fwdBtn = utils.byId("btn-forward");
    var reloadBtn = utils.byId("btn-reload");
    var stopBtn = utils.byId("btn-stop");
    var bmBtn = utils.byId("btn-bookmark");
    var tabsCount = utils.byId("tabs-count");

    if (tabsCount) {
      utils.setText(tabsCount, String(tabs.length));
    }
    if (!tab) {
      return;
    }
    if (addr && document.activeElement !== addr) {
      addr.value = tab.url || "";
    }
    if (backBtn) {
      backBtn.disabled = tab.historyIndex <= 0;
    }
    if (fwdBtn) {
      fwdBtn.disabled = tab.historyIndex < 0 || tab.historyIndex >= tab.history.length - 1;
    }
    var isLoading = tab.status === "loading";
    if (reloadBtn) { utils.toggleClass(reloadBtn, "is-hidden", isLoading); }
    if (stopBtn) { utils.toggleClass(stopBtn, "is-hidden", !isLoading); }
    if (bmBtn) {
      var saved = !!(tab.url && callbacks.isBookmarked && callbacks.isBookmarked(tab.url));
      utils.setText(bmBtn, saved ? "★" : "☆");
      utils.toggleClass(bmBtn, "is-bookmarked", saved);
    }
  }

  function recordTabHistory(tab, url) {
    if (!tab || !url || tab.history[tab.historyIndex] === url) {
      return;
    }
    tab.history = tab.history.slice(0, tab.historyIndex + 1);
    tab.history.push(url);
    if (tab.history.length > 30) {
      tab.history.shift();
    }
    tab.historyIndex = tab.history.length - 1;
  }

  function openDirect(url, title) {
    var safeUrl = utils.normalizeHttpUrl(url);
    if (!safeUrl) {
      showStatusOverlay("INVALID", i18n.t("browserInvalidTitle"), i18n.t("browserInvalidBody"), "", false, false);
      return;
    }
    var tab = getActiveTab();
    if (tab) {
      tab.url = safeUrl;
      tab.title = title || utils.getDisplayTitle(safeUrl);
      tab.mode = "direct";
      tab.status = "loaded";
      recordTabHistory(tab, safeUrl);
    }
    if (callbacks.onVisit) {
      callbacks.onVisit(safeUrl, title || utils.getDisplayTitle(safeUrl));
    }
    if (callbacks.onBeforeLeave) {
      callbacks.onBeforeLeave(exportTabs());
    }
    showStatusOverlay("DIRECT", i18n.t("browserDirectLeaving"), safeUrl, safeUrl, false, false);
    window.setTimeout(function () {
      try {
        window.location.href = safeUrl;
      } catch (err) {
        showStatusOverlay("ERROR", i18n.t("browserFrameError"), String(err && err.message ? err.message : err), safeUrl, false, true);
      }
    }, 160);
  }

  function loadInFrame(tab, url, shouldRecord) {
    var frame = utils.byId("web-frame");
    if (!frame || !tab) {
      return;
    }
    if (window.navigator && window.navigator.onLine === false) {
      tab.status = "error";
      setProgress(0, false);
      showStatusOverlay("OFFLINE", i18n.t("browserOfflineTitle"), i18n.t("browserOfflineBody"), url, true, true);
      syncToolbar();
      return;
    }

    tab.url = url;
    tab.mode = "frame";
    tab.status = "loading";
    if (shouldRecord) {
      tab.title = utils.getDisplayTitle(url);
      recordTabHistory(tab, url);
      if (callbacks.onVisit) {
        callbacks.onVisit(url, tab.title);
      }
    }

    if (utils.isLikelyFrameBlocked(url)) {
      setHint(true, i18n.t("browserBlockedHintBody"), url);
    } else {
      setHint(false);
    }

    showFrame();
    startProgress();
    syncToolbar();
    notifyPersist();

    try {
      frame.src = url;
    } catch (err) {
      clearTimers();
      setProgress(0, false);
      tab.status = "error";
      showStatusOverlay("ERROR", i18n.t("browserFrameError"), String(err && err.message ? err.message : err), url, true, true);
      syncToolbar();
      return;
    }

    loadTimer = window.setTimeout(function () {
      if (tab.id === activeTabId && tab.status === "loading") {
        clearTimers();
        setProgress(0, false);
        tab.status = "error";
        showStatusOverlay("TIMEOUT", i18n.t("browserTimeoutTitle"), i18n.t("browserTimeoutBody"), url, true, true);
        syncToolbar();
      }
    }, FRAME_TIMEOUT_MS);
  }

  function navigate(rawInput, options) {
    var opts = options || {};
    var engineId = callbacks.getSearchEngine ? callbacks.getSearchEngine() : "google";
    var parsed = utils.parseAddressInput(rawInput, engineId);

    if (parsed.type === "empty") {
      return false;
    }
    if (parsed.type === "invalid") {
      showStatusOverlay("INVALID", i18n.t("browserInvalidTitle"),
        i18n.t("browserInvalidBody") + (parsed.scheme ? " (" + parsed.scheme + ":)" : ""),
        "", false, false);
      return false;
    }

    if (parsed.type === "url" && utils.isDirectMediaUrl(parsed.url) && callbacks.onOpenMedia) {
      if (callbacks.onVisit) {
        callbacks.onVisit(parsed.url, parsed.title);
      }
      callbacks.onOpenMedia(parsed.url, true);
      return true;
    }

    var mode = getEffectiveMode(opts.forceMode, parsed);
    if (mode === "direct") {
      openDirect(parsed.url, parsed.title);
      return true;
    }

    var tab = getActiveTab();
    if (!tab) {
      tab = createTab(parsed.url, parsed.title);
    }
    if (parsed.title) {
      tab.title = parsed.title;
    }
    loadInFrame(tab, parsed.url, opts.record !== false);
    return true;
  }

  function goHome() {
    clearTimers();
    setProgress(0, false);
    var tab = getActiveTab();
    if (tab) {
      tab.url = "";
      tab.title = i18n.t("tabNewTitle");
      tab.status = "idle";
    }
    var addr = utils.byId("address-input");
    if (addr) { addr.value = ""; }
    showNewTab();
    syncToolbar();
    notifyPersist();
    var ni = utils.byId("newtab-input");
    if (ni) {
      remote.applyFocus(ni, true);
    }
  }

  function stopLoading() {
    var tab = getActiveTab();
    var frame = utils.byId("web-frame");
    clearTimers();
    setProgress(0, false);
    if (tab && tab.status === "loading") {
      tab.status = "stopped";
    }
    if (frame && frame.contentWindow) {
      try {
        if (frame.contentWindow.stop) { frame.contentWindow.stop(); }
      } catch (err) {
        try { frame.src = "about:blank"; } catch (err2) {}
      }
    }
    if (callbacks.onToast) { callbacks.onToast(i18n.t("browserStopped")); }
    syncToolbar();
  }

  function reload() {
    var tab = getActiveTab();
    if (!tab || !tab.url) {
      showNewTab();
      return;
    }
    if (tab.mode === "direct") {
      openDirect(tab.url, tab.title);
    } else {
      loadInFrame(tab, tab.url, false);
    }
  }

  function goBack() {
    var tab = getActiveTab();
    if (!tab) { return false; }
    if (tab.historyIndex > 0) {
      tab.historyIndex -= 1;
      loadInFrame(tab, tab.history[tab.historyIndex], false);
      return true;
    }
    if (tab.url) {
      goHome();
      return true;
    }
    return false;
  }

  function goForward() {
    var tab = getActiveTab();
    if (!tab) { return false; }
    if (tab.historyIndex < tab.history.length - 1) {
      tab.historyIndex += 1;
      loadInFrame(tab, tab.history[tab.historyIndex], false);
      return true;
    }
    return false;
  }

  function canGoBack() {
    var tab = getActiveTab();
    return !!(tab && (tab.historyIndex > 0 || tab.url));
  }

  function createTab(url, title) {
    if (tabs.length >= MAX_TABS) {
      if (callbacks.onToast) { callbacks.onToast("Tab limit reached (" + MAX_TABS + ")."); }
      return null;
    }
    var tab = makeTab(url || "", title || i18n.t("tabNewTitle"));
    tabs.push(tab);
    switchTab(tab.id);
    return tab;
  }

  function switchTab(tabId) {
    var i;
    var found = null;
    for (i = 0; i < tabs.length; i += 1) {
      if (tabs[i].id === tabId) { found = tabs[i]; break; }
    }
    if (!found) { return; }
    clearTimers();
    setProgress(0, false);
    activeTabId = found.id;
    showActiveSurface();
    syncToolbar();
    notifyPersist();
  }

  function closeTab(tabId) {
    if (tabs.length <= 1) {
      goHome();
      return;
    }
    var idx = -1;
    var i;
    for (i = 0; i < tabs.length; i += 1) {
      if (tabs[i].id === tabId) { idx = i; break; }
    }
    if (idx < 0) { return; }
    tabs.splice(idx, 1);
    if (activeTabId === tabId) {
      activeTabId = tabs[Math.max(0, idx - 1)].id;
    }
    switchTab(activeTabId);
  }

  function setChromeHidden(hidden) {
    chromeHidden = !!hidden;
    var bar = utils.byId("chrome-bar");
    var restore = utils.byId("fs-restore-btn");
    if (bar) { utils.toggleClass(bar, "is-collapsed", chromeHidden); }
    if (restore) { utils.toggleClass(restore, "is-hidden", !chromeHidden); }
    utils.toggleClass(document.body, "is-chrome-hidden", chromeHidden);
    if (chromeHidden) {
      setHint(false);
      var app = utils.byId("browser-app");
      var req = app && (app.requestFullscreen || app.webkitRequestFullscreen);
      if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
        try { req.call(app); } catch (err) {}
      }
      if (restore) { remote.applyFocus(restore, true); }
    } else {
      var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn && (document.fullscreenElement || document.webkitFullscreenElement)) {
        try { exitFn.call(document); } catch (err) {}
      }
      var addr = utils.byId("address-input");
      if (addr) { remote.applyFocus(addr, true); }
    }
  }

  function toggleChrome() {
    setChromeHidden(!chromeHidden);
  }

  function isChromeHidden() {
    return chromeHidden;
  }

  function getCurrentUrl() {
    var tab = getActiveTab();
    return tab ? tab.url : "";
  }

  function getCurrentTitle() {
    var tab = getActiveTab();
    return tab ? tab.title : "";
  }

  function bind() {
    var frame = utils.byId("web-frame");
    if (frame) {
      frame.onload = function () {
        var tab = getActiveTab();
        if (!tab || !tab.url || frame.src === "about:blank") {
          return;
        }
        clearTimers();
        setProgress(100, true);
        window.setTimeout(function () { setProgress(0, false); }, 400);
        tab.status = "loaded";
        try {
          if (frame.contentDocument && frame.contentDocument.title) {
            tab.title = utils.trim(frame.contentDocument.title).substring(0, 80);
          }
        } catch (err) {}
        syncToolbar();
        notifyPersist();
      };
      frame.onerror = function () {
        var tab = getActiveTab();
        clearTimers();
        setProgress(0, false);
        if (tab) { tab.status = "error"; }
        showStatusOverlay("ERROR", i18n.t("browserFrameError"), i18n.t("browserTimeoutBody"), tab ? tab.url : "", true, true);
        syncToolbar();
      };
    }

    var addrForm = utils.byId("address-form");
    if (addrForm) {
      addrForm.onsubmit = function (event) {
        utils.preventDefault(event);
        navigate(utils.byId("address-input").value);
        return false;
      };
    }
    if (utils.byId("btn-back")) { utils.byId("btn-back").onclick = goBack; }
    if (utils.byId("btn-forward")) { utils.byId("btn-forward").onclick = goForward; }
    if (utils.byId("btn-reload")) { utils.byId("btn-reload").onclick = reload; }
    if (utils.byId("btn-stop")) { utils.byId("btn-stop").onclick = stopLoading; }
    if (utils.byId("btn-home")) { utils.byId("btn-home").onclick = goHome; }
    if (utils.byId("btn-fullscreen")) { utils.byId("btn-fullscreen").onclick = toggleChrome; }
    if (utils.byId("fs-restore-btn")) { utils.byId("fs-restore-btn").onclick = function () { setChromeHidden(false); }; }
    if (utils.byId("hint-dismiss-btn")) { utils.byId("hint-dismiss-btn").onclick = function () { setHint(false); }; }
    if (utils.byId("hint-direct-btn")) {
      utils.byId("hint-direct-btn").onclick = function () {
        var u = this.getAttribute("data-url") || getCurrentUrl();
        if (u) { openDirect(u, utils.getDisplayTitle(u)); }
      };
    }
    if (utils.byId("overlay-direct-btn")) {
      utils.byId("overlay-direct-btn").onclick = function () {
        var u = this.getAttribute("data-url") || getCurrentUrl();
        if (u) { openDirect(u, utils.getDisplayTitle(u)); }
      };
    }
    if (utils.byId("overlay-retry-btn")) { utils.byId("overlay-retry-btn").onclick = reload; }
    if (utils.byId("overlay-home-btn")) { utils.byId("overlay-home-btn").onclick = goHome; }
    if (utils.byId("btn-bookmark")) {
      utils.byId("btn-bookmark").onclick = function () {
        if (callbacks.onToggleBookmark) {
          callbacks.onToggleBookmark(getCurrentUrl(), getCurrentTitle());
          syncToolbar();
        }
      };
    }
    if (utils.byId("btn-kb")) {
      utils.byId("btn-kb").onclick = function () {
        if (window.HiBrowserKeyboard) {
          window.HiBrowserKeyboard.open(utils.byId("address-input"), {
            isUrl: true,
            onSubmit: function (val) { navigate(val); }
          });
        }
      };
    }
  }

  window.HiBrowserEngine = {
    MAX_TABS: MAX_TABS,
    init: init,
    bind: bind,
    exportTabs: exportTabs,
    getTabs: getTabs,
    getActiveTabId: getActiveTabId,
    navigate: navigate,
    openDirect: openDirect,
    goHome: goHome,
    goBack: goBack,
    goForward: goForward,
    reload: reload,
    stopLoading: stopLoading,
    canGoBack: canGoBack,
    createTab: createTab,
    switchTab: switchTab,
    closeTab: closeTab,
    setChromeHidden: setChromeHidden,
    toggleChrome: toggleChrome,
    isChromeHidden: isChromeHidden,
    getCurrentUrl: getCurrentUrl,
    getCurrentTitle: getCurrentTitle,
    syncToolbar: syncToolbar
  };
}(window, document));
