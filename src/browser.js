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
      status: "idle", // idle | loading | loaded | stopped | error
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
    renderTabs();
    syncToolbar();
    var initialTab = getActiveTab();
    var initialFrame = utils.byId("browser-frame");
    if (initialTab && !initialTab.url) {
      if (initialFrame) {
        initialFrame.src = "about:blank";
      }
      showOverlay("INFO", i18n.t("browserNoticeTitle"), i18n.t("browserNoticeBody"), "", false, false);
    }
  }

  function exportTabs() {
    var out = [];
    var i;
    for (i = 0; i < tabs.length && i < MAX_TABS; i += 1) {
      out.push({
        id: tabs[i].id,
        url: tabs[i].url,
        title: tabs[i].title,
        history: tabs[i].history.slice(-20),
        historyIndex: Math.min(tabs[i].historyIndex, Math.max(0, tabs[i].history.slice(-20).length - 1)),
        mode: tabs[i].mode
      });
    }
    return { tabs: out, activeTabId: activeTabId };
  }

  function notifyPersist() {
    if (callbacks.onTabsChange) {
      callbacks.onTabsChange(exportTabs());
    }
  }

  function getEffectiveMode(requestedMode, parsed) {
    var pref = requestedMode || (callbacks.getNavMode ? callbacks.getNavMode() : "smart");
    if (pref === "direct") {
      return "direct";
    }
    if (pref === "frame") {
      return "frame";
    }
    // Smart mode: use Direct engine for searches and known X-Frame-Options sites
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
    var bar = utils.byId("browser-progress-bar");
    var wrap = utils.byId("browser-progress-wrap");
    if (!bar || !wrap) {
      return;
    }
    progressValue = Math.max(0, Math.min(100, pct));
    bar.style.width = progressValue + "%";
    utils.toggleClass(wrap, "is-hidden", !visible);
  }

  function startProgressAnimation() {
    clearTimers();
    progressValue = 12;
    setProgress(progressValue, true);
    progressTimer = window.setInterval(function () {
      if (progressValue < 85) {
        progressValue += Math.max(1, (85 - progressValue) * 0.14);
        setProgress(progressValue, true);
      }
    }, PROGRESS_TICK_MS);
  }

  function showOverlay(kind, title, body, targetUrl, showDirectBtn, showRetryBtn) {
    var overlay = utils.byId("browser-overlay");
    var frame = utils.byId("browser-frame");
    var badge = utils.byId("browser-overlay-badge");
    var titleEl = utils.byId("browser-overlay-title");
    var bodyEl = utils.byId("browser-overlay-body");
    var urlEl = utils.byId("browser-overlay-url");
    var directBtn = utils.byId("browser-overlay-direct");
    var retryBtn = utils.byId("browser-overlay-retry");
    if (!overlay) {
      return;
    }
    utils.setText(badge, kind || "INFO");
    badge.className = "overlay-badge badge-" + String(kind || "info").toLowerCase();
    utils.setText(titleEl, title || "");
    utils.setText(bodyEl, body || "");
    utils.setText(urlEl, targetUrl || "");
    utils.toggleClass(urlEl, "is-hidden", !targetUrl);
    utils.toggleClass(directBtn, "is-hidden", !showDirectBtn);
    utils.toggleClass(retryBtn, "is-hidden", !showRetryBtn);
    if (directBtn) {
      directBtn.setAttribute("data-url", targetUrl || "");
    }
    if (retryBtn) {
      retryBtn.setAttribute("data-url", targetUrl || "");
    }
    utils.removeClass(overlay, "is-hidden");
    if (frame) {
      utils.addClass(frame, "is-hidden");
    }
  }

  function hideOverlay() {
    var overlay = utils.byId("browser-overlay");
    var frame = utils.byId("browser-frame");
    if (overlay) {
      utils.addClass(overlay, "is-hidden");
    }
    if (frame) {
      utils.removeClass(frame, "is-hidden");
    }
  }

  function setBanner(visible, text, targetUrl) {
    var banner = utils.byId("browser-hint-banner");
    var msg = utils.byId("browser-hint-text");
    var btn = utils.byId("browser-hint-direct");
    if (!banner) {
      return;
    }
    if (!visible) {
      utils.addClass(banner, "is-hidden");
      return;
    }
    utils.setText(msg, text || "");
    if (btn) {
      btn.setAttribute("data-url", targetUrl || "");
    }
    utils.removeClass(banner, "is-hidden");
  }

  function setBrowserStatus(text) {
    utils.setText(utils.byId("browser-status"), text || "");
  }

  function syncToolbar() {
    var tab = getActiveTab();
    var input = utils.byId("browser-url");
    var titleEl = utils.byId("browser-page-title");
    var backBtn = utils.byId("browser-back");
    var fwdBtn = utils.byId("browser-forward");
    var stopBtn = utils.byId("browser-stop");
    var bmBtn = utils.byId("browser-bookmark-btn");
    var modeBtn = utils.byId("browser-mode-btn");
    var navMode = callbacks.getNavMode ? callbacks.getNavMode() : "smart";

    if (tab) {
      if (input) {
        input.value = tab.url || "";
      }
      if (titleEl) {
        utils.setText(titleEl, tab.title || i18n.t("tabNewTitle"));
      }
      if (backBtn) {
        backBtn.disabled = tab.historyIndex <= 0;
      }
      if (fwdBtn) {
        fwdBtn.disabled = tab.historyIndex < 0 || tab.historyIndex >= tab.history.length - 1;
      }
      if (stopBtn) {
        stopBtn.disabled = tab.status !== "loading";
      }
      if (bmBtn) {
        var saved = !!(tab.url && callbacks.isBookmarked && callbacks.isBookmarked(tab.url));
        utils.setText(bmBtn, saved ? "★" : "☆");
        bmBtn.setAttribute("aria-label", saved ? i18n.t("btnBookmarked") : i18n.t("btnBookmark"));
        utils.toggleClass(bmBtn, "is-bookmarked", saved);
      }
    }
    if (modeBtn) {
      var modeLabel = navMode === "direct" ? i18n.t("modeDirect") :
        (navMode === "frame" ? i18n.t("modeFrame") : i18n.t("modeSmart"));
      utils.setText(modeBtn, i18n.t("modeLabel") + ": " + modeLabel);
    }
  }

  function renderTabs() {
    var list = utils.byId("browser-tabs-list");
    if (!list) {
      return;
    }
    utils.clearElement(list);
    var i;
    for (i = 0; i < tabs.length; i += 1) {
      (function (tab, index) {
        var wrap = utils.makeEl("div", "tab-item" + (tab.id === activeTabId ? " is-active" : ""));
        var label = tab.title || (tab.url ? utils.getDisplayTitle(tab.url) : i18n.t("tabNewTitle"));
        if (label.length > 22) {
          label = label.substring(0, 21) + "…";
        }
        var btn = utils.makeEl("button", "tab-switch-btn", (index + 1) + ". " + label);
        btn.type = "button";
        btn.onclick = function () {
          switchTab(tab.id);
        };
        wrap.appendChild(btn);

        if (tabs.length > 1) {
          var closeBtn = utils.makeEl("button", "tab-close-btn", "×");
          closeBtn.type = "button";
          closeBtn.setAttribute("aria-label", "Close tab");
          closeBtn.onclick = function () {
            closeTab(tab.id);
          };
          wrap.appendChild(closeBtn);
        }
        list.appendChild(wrap);
      }(tabs[i], i));
    }

    var addBtn = utils.byId("browser-new-tab");
    if (addBtn) {
      addBtn.disabled = tabs.length >= MAX_TABS;
    }
  }

  function createTab(url, title) {
    if (tabs.length >= MAX_TABS) {
      if (callbacks.onStatus) {
        callbacks.onStatus("Tab limit reached (" + MAX_TABS + ") to protect TV RAM.");
      }
      return null;
    }
    var tab = makeTab(url || "", title || i18n.t("tabNewTitle"));
    tabs.push(tab);
    switchTab(tab.id);
    notifyPersist();
    return tab;
  }

  function switchTab(tabId) {
    var i;
    var found = null;
    for (i = 0; i < tabs.length; i += 1) {
      if (tabs[i].id === tabId) {
        found = tabs[i];
        break;
      }
    }
    if (!found) {
      return;
    }
    clearTimers();
    setProgress(0, false);
    activeTabId = found.id;
    renderTabs();
    syncToolbar();
    notifyPersist();

    var frame = utils.byId("browser-frame");
    if (found.url) {
      loadInFrame(found, found.url, false);
    } else {
      if (frame) {
        frame.src = "about:blank";
      }
      setBanner(false);
      showOverlay("INFO", i18n.t("browserNoticeTitle"), i18n.t("browserNoticeBody"), "", false, false);
      setBrowserStatus(i18n.t("browserReady"));
    }

    // Keep focus stable on active tab switch
    var activeTabBtn = utils.byId("browser-tabs-list").querySelector(".tab-item.is-active .tab-switch-btn");
    if (activeTabBtn) {
      remote.applyFocus(activeTabBtn, true);
    }
  }

  function closeTab(tabId) {
    if (tabs.length <= 1) {
      var only = tabs[0];
      only.url = "";
      only.title = i18n.t("tabNewTitle");
      only.history = [];
      only.historyIndex = -1;
      only.status = "idle";
      switchTab(only.id);
      return;
    }
    var idx = -1;
    var i;
    for (i = 0; i < tabs.length; i += 1) {
      if (tabs[i].id === tabId) {
        idx = i;
        break;
      }
    }
    if (idx < 0) {
      return;
    }
    tabs.splice(idx, 1);
    if (activeTabId === tabId) {
      var nextIdx = Math.max(0, idx - 1);
      activeTabId = tabs[nextIdx].id;
    }
    switchTab(activeTabId);
  }

  function recordTabHistory(tab, url) {
    if (!tab || !url) {
      return;
    }
    if (tab.history[tab.historyIndex] === url) {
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
      showOverlay("ERROR", i18n.t("browserInvalidTitle"), i18n.t("browserInvalidBody"), "", false, false);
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
    setBrowserStatus(i18n.t("browserDirectLeaving"));
    showOverlay("DIRECT", i18n.t("browserDirectLeaving"), safeUrl, safeUrl, false, false);
    window.setTimeout(function () {
      try {
        window.location.href = safeUrl;
      } catch (err) {
        showOverlay("ERROR", i18n.t("browserFrameError"), String(err && err.message ? err.message : err), safeUrl, false, true);
      }
    }, 180);
  }

  function loadInFrame(tab, url, shouldRecordHistory) {
    var frame = utils.byId("browser-frame");
    if (!frame || !tab) {
      return;
    }

    if (window.navigator && window.navigator.onLine === false) {
      tab.status = "error";
      setProgress(0, false);
      showOverlay("OFFLINE", i18n.t("browserOfflineTitle"), i18n.t("browserOfflineBody"), url, true, true);
      setBrowserStatus(i18n.t("browserOfflineTitle"));
      syncToolbar();
      return;
    }

    tab.url = url;
    tab.mode = "frame";
    tab.status = "loading";
    if (shouldRecordHistory) {
      tab.title = utils.getDisplayTitle(url);
      recordTabHistory(tab, url);
      if (callbacks.onVisit) {
        callbacks.onVisit(url, tab.title);
      }
    }

    var showBanner = callbacks.shouldShowFrameBanner ? callbacks.shouldShowFrameBanner() : true;
    if (showBanner && utils.isLikelyFrameBlocked(url)) {
      setBanner(true, i18n.t("browserBlockedHintBody"), url);
    } else {
      setBanner(false);
    }

    hideOverlay();
    startProgressAnimation();
    setBrowserStatus(i18n.t("browserLoading"));
    renderTabs();
    syncToolbar();
    notifyPersist();

    try {
      frame.src = url;
    } catch (err) {
      clearTimers();
      setProgress(0, false);
      tab.status = "error";
      showOverlay("ERROR", i18n.t("browserFrameError"), String(err && err.message ? err.message : err), url, true, true);
      syncToolbar();
      return;
    }

    loadTimer = window.setTimeout(function () {
      if (tab.id === activeTabId && tab.status === "loading") {
        clearTimers();
        setProgress(0, false);
        tab.status = "error";
        setBrowserStatus(i18n.t("browserTimeoutTitle"));
        showOverlay(
          "TIMEOUT",
          i18n.t("browserTimeoutTitle"),
          i18n.t("browserTimeoutBody"),
          url,
          true,
          true
        );
        syncToolbar();
      }
    }, FRAME_TIMEOUT_MS);
  }

  function navigate(rawInput, options) {
    var opts = options || {};
    var engineId = callbacks.getSearchEngine ? callbacks.getSearchEngine() : "google";
    var parsed = utils.parseAddressInput(rawInput, engineId);

    if (parsed.type === "empty") {
      setBrowserStatus(i18n.t("browserReady"));
      return false;
    }

    if (parsed.type === "invalid") {
      showOverlay("INVALID", i18n.t("browserInvalidTitle"),
        i18n.t("browserInvalidBody") + (parsed.scheme ? " (" + parsed.scheme + ":)" : ""),
        "", false, false);
      setBrowserStatus(i18n.t("browserInvalidTitle"));
      if (callbacks.showBrowserView) {
        callbacks.showBrowserView();
      }
      return false;
    }

    if (callbacks.showBrowserView) {
      callbacks.showBrowserView();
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

  function stopLoading() {
    var tab = getActiveTab();
    var frame = utils.byId("browser-frame");
    clearTimers();
    setProgress(0, false);
    if (tab && tab.status === "loading") {
      tab.status = "stopped";
    }
    if (frame && frame.contentWindow) {
      try {
        if (frame.contentWindow.stop) {
          frame.contentWindow.stop();
        }
      } catch (err) {
        // Cross-origin stop blocked; resetting src to blank stops network fetch safely
        try {
          frame.src = "about:blank";
        } catch (err2) {}
      }
    }
    setBrowserStatus(i18n.t("browserStopped"));
    syncToolbar();
  }

  function reload() {
    var tab = getActiveTab();
    if (!tab || !tab.url) {
      setBrowserStatus(i18n.t("browserReady"));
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
    if (!tab) {
      return false;
    }
    if (tab.historyIndex > 0) {
      tab.historyIndex -= 1;
      var prevUrl = tab.history[tab.historyIndex];
      loadInFrame(tab, prevUrl, false);
      return true;
    }
    return false;
  }

  function goForward() {
    var tab = getActiveTab();
    if (!tab) {
      return false;
    }
    if (tab.historyIndex < tab.history.length - 1) {
      tab.historyIndex += 1;
      var nextUrl = tab.history[tab.historyIndex];
      loadInFrame(tab, nextUrl, false);
      return true;
    }
    return false;
  }

  function canGoBack() {
    var tab = getActiveTab();
    return !!(tab && tab.historyIndex > 0);
  }

  function getCurrentUrl() {
    var tab = getActiveTab();
    return tab ? tab.url : "";
  }

  function getCurrentTitle() {
    var tab = getActiveTab();
    return tab ? tab.title : "";
  }

  function resizeFrame() {
    var frame = utils.byId("browser-frame");
    var overlay = utils.byId("browser-overlay");
    var vh = window.innerHeight || document.documentElement.clientHeight || 1080;
    var targetH = Math.max(360, vh - 270);
    if (frame) {
      frame.style.height = targetH + "px";
    }
    if (overlay) {
      overlay.style.minHeight = targetH + "px";
    }
  }

  function bind() {
    var frame = utils.byId("browser-frame");
    if (frame) {
      frame.onload = function () {
        var tab = getActiveTab();
        if (!tab || !tab.url || frame.src === "about:blank") {
          return;
        }
        clearTimers();
        setProgress(100, true);
        window.setTimeout(function () {
          setProgress(0, false);
        }, 450);
        tab.status = "loaded";
        try {
          if (frame.contentDocument && frame.contentDocument.title) {
            tab.title = utils.trim(frame.contentDocument.title).substring(0, 80);
          }
        } catch (err) {
          // Cross-origin title read blocked by Same-Origin Policy (expected)
        }
        setBrowserStatus(i18n.t("browserFrameLoaded"));
        renderTabs();
        syncToolbar();
        notifyPersist();
      };
      frame.onerror = function () {
        var tab = getActiveTab();
        clearTimers();
        setProgress(0, false);
        if (tab) {
          tab.status = "error";
        }
        setBrowserStatus(i18n.t("browserFrameError"));
        showOverlay("ERROR", i18n.t("browserFrameError"), i18n.t("browserTimeoutBody"), tab ? tab.url : "", true, true);
        syncToolbar();
      };
    }

    var form = utils.byId("browser-form");
    if (form) {
      form.onsubmit = function (event) {
        utils.preventDefault(event);
        navigate(utils.byId("browser-url").value);
        return false;
      };
    }

    if (utils.byId("browser-back")) {
      utils.byId("browser-back").onclick = goBack;
    }
    if (utils.byId("browser-forward")) {
      utils.byId("browser-forward").onclick = goForward;
    }
    if (utils.byId("browser-reload")) {
      utils.byId("browser-reload").onclick = reload;
    }
    if (utils.byId("browser-stop")) {
      utils.byId("browser-stop").onclick = stopLoading;
    }
    if (utils.byId("browser-clear-url")) {
      utils.byId("browser-clear-url").onclick = function () {
        var input = utils.byId("browser-url");
        if (input) {
          input.value = "";
          remote.applyFocus(input);
        }
      };
    }
    if (utils.byId("browser-kb-btn")) {
      utils.byId("browser-kb-btn").onclick = function () {
        if (window.HiBrowserKeyboard) {
          window.HiBrowserKeyboard.open(utils.byId("browser-url"), {
            isUrl: true,
            onSubmit: function (val) {
              navigate(val);
            }
          });
        }
      };
    }
    if (utils.byId("browser-new-tab")) {
      utils.byId("browser-new-tab").onclick = function () {
        createTab("", i18n.t("tabNewTitle"));
        var input = utils.byId("browser-url");
        if (input) {
          remote.applyFocus(input);
        }
      };
    }
    if (utils.byId("browser-direct-btn")) {
      utils.byId("browser-direct-btn").onclick = function () {
        var url = utils.byId("browser-url").value || getCurrentUrl();
        var engineId = callbacks.getSearchEngine ? callbacks.getSearchEngine() : "google";
        var parsed = utils.parseAddressInput(url, engineId);
        if (parsed.url) {
          openDirect(parsed.url, parsed.title);
        }
      };
    }
    if (utils.byId("browser-overlay-direct")) {
      utils.byId("browser-overlay-direct").onclick = function () {
        var url = this.getAttribute("data-url") || getCurrentUrl();
        if (url) {
          openDirect(url, utils.getDisplayTitle(url));
        }
      };
    }
    if (utils.byId("browser-overlay-retry")) {
      utils.byId("browser-overlay-retry").onclick = reload;
    }
    if (utils.byId("browser-hint-direct")) {
      utils.byId("browser-hint-direct").onclick = function () {
        var url = this.getAttribute("data-url") || getCurrentUrl();
        if (url) {
          openDirect(url, utils.getDisplayTitle(url));
        }
      };
    }
    if (utils.byId("browser-fullscreen-btn")) {
      utils.byId("browser-fullscreen-btn").onclick = function () {
        var target = utils.byId("screen-browser");
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
          if (exitFn) { exitFn.call(document); }
          return;
        }
        var reqFn = target.requestFullscreen || target.webkitRequestFullscreen;
        if (reqFn) {
          try { reqFn.call(target); } catch (err) {}
        } else if (callbacks.onStatus) {
          callbacks.onStatus("Fullscreen API is unavailable in this environment.");
        }
      };
    }
    if (utils.byId("browser-mode-btn")) {
      utils.byId("browser-mode-btn").onclick = function () {
        if (callbacks.cycleNavMode) {
          callbacks.cycleNavMode();
          syncToolbar();
        }
      };
    }
    if (utils.byId("browser-bookmark-btn")) {
      utils.byId("browser-bookmark-btn").onclick = function () {
        if (callbacks.onToggleBookmark) {
          callbacks.onToggleBookmark(getCurrentUrl(), getCurrentTitle());
          syncToolbar();
        }
      };
    }

    utils.addListener(window, "resize", resizeFrame, false);
    resizeFrame();
  }

  window.HiBrowserEngine = {
    MAX_TABS: MAX_TABS,
    init: init,
    bind: bind,
    exportTabs: exportTabs,
    navigate: navigate,
    openDirect: openDirect,
    createTab: createTab,
    switchTab: switchTab,
    closeTab: closeTab,
    goBack: goBack,
    goForward: goForward,
    reload: reload,
    stopLoading: stopLoading,
    canGoBack: canGoBack,
    getCurrentUrl: getCurrentUrl,
    getCurrentTitle: getCurrentTitle,
    syncToolbar: syncToolbar,
    renderTabs: renderTabs,
    resizeFrame: resizeFrame
  };
}(window, document));
