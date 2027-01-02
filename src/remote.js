(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;

  var MAX_LOG_ENTRIES = 25;
  var keyLog = [];
  var logListeners = [];
  var actionHandlers = {};
  var currentFocusEl = null;
  var focusMemoryByScope = {};
  var modalFocusStack = [];
  var activeModalId = "";
  var hudEnabled = false;
  var lastActionLabel = "";
  var lastDirTime = 0;
  var lastOkTime = 0;
  var DIR_REPEAT_MS = 85;
  var OK_DEBOUNCE_MS = 220;

  var KEY_ACTIONS = {
    // Directional arrows
    "38": "UP",
    "40": "DOWN",
    "37": "LEFT",
    "39": "RIGHT",
    // OK / Enter / Select
    "13": "OK",
    "29443": "OK",
    "65376": "OK",
    // Back / Return (VIDAA / LG / CE-HTML / Tizen / Android / Desktop)
    "461": "BACK",
    "10009": "BACK",
    "27": "BACK",
    "166": "BACK",
    "4": "BACK",
    // Menu / Info
    "462": "MENU",
    "93": "MENU",
    "10133": "MENU",
    "457": "MENU",
    // Home (when not editing text)
    "36": "HOME",
    // Media keys
    "179": "PLAY_PAUSE",
    "10252": "PLAY_PAUSE",
    "415": "PLAY",
    "19": "PAUSE",
    "413": "STOP",
    "412": "REWIND",
    "417": "FAST_FORWARD",
    // Color keys (common on Smart TV remotes)
    "403": "COLOR_RED",
    "404": "COLOR_GREEN",
    "405": "COLOR_YELLOW",
    "406": "COLOR_BLUE"
  };

  function setKeyMappings(customMap) {
    var k;
    if (!customMap || typeof customMap !== "object") {
      return;
    }
    for (k in customMap) {
      if (Object.prototype.hasOwnProperty.call(customMap, k)) {
        KEY_ACTIONS[String(k)] = String(customMap[k]);
      }
    }
  }

  function getKeyMappings() {
    var copy = {};
    var k;
    for (k in KEY_ACTIONS) {
      if (Object.prototype.hasOwnProperty.call(KEY_ACTIONS, k)) {
        copy[k] = KEY_ACTIONS[k];
      }
    }
    return copy;
  }

  function resolveAction(keyCode, keyName) {
    var codeStr = String(keyCode || 0);
    var name = String(keyName || "");
    if (name === "ArrowUp" || name === "Up") { return "UP"; }
    if (name === "ArrowDown" || name === "Down") { return "DOWN"; }
    if (name === "ArrowLeft" || name === "Left") { return "LEFT"; }
    if (name === "ArrowRight" || name === "Right") { return "RIGHT"; }
    if (name === "Enter" || name === "Accept" || name === "Select") { return "OK"; }
    if (name === "Escape" || name === "GoBack" || name === "BrowserBack" || name === "Back") { return "BACK"; }
    if (name === "ContextMenu" || name === "Menu") { return "MENU"; }
    if (name === "Home") { return "HOME"; }
    if (name === "MediaPlayPause") { return "PLAY_PAUSE"; }
    if (name === "MediaPlay") { return "PLAY"; }
    if (name === "MediaPause") { return "PAUSE"; }
    if (name === "MediaStop") { return "STOP"; }
    if (name === "MediaRewind") { return "REWIND"; }
    if (name === "MediaFastForward") { return "FAST_FORWARD"; }
    if (KEY_ACTIONS[codeStr]) { return KEY_ACTIONS[codeStr]; }
    if (keyCode === 8 || name === "Backspace") { return "BACKSPACE"; }
    if (keyCode === 32 || name === " ") { return "SPACE"; }
    return "";
  }

  function recordKeyEvent(event, action) {
    var code = event.keyCode || event.which || 0;
    var entry = {
      type: event.type || "key",
      keyCode: code,
      which: event.which || 0,
      charCode: event.charCode || 0,
      key: event.key || "",
      action: action || "OTHER",
      time: utils.formatClock(new Date())
    };
    keyLog.unshift(entry);
    if (keyLog.length > MAX_LOG_ENTRIES) {
      keyLog = keyLog.slice(0, MAX_LOG_ENTRIES);
    }
    lastActionLabel = entry.type + " · code=" + entry.keyCode +
      (entry.key ? " · key=" + entry.key : "") +
      (action ? " → " + action : "");
    updateHud(lastActionLabel);
    var i;
    for (i = 0; i < logListeners.length; i += 1) {
      try {
        logListeners[i](entry, keyLog);
      } catch (err) {
        // Ignore listener error to keep remote responsive
      }
    }
  }

  function updateHud(text) {
    var hud = utils.byId("remote-hud");
    if (!hud) {
      return;
    }
    if (!hudEnabled) {
      utils.addClass(hud, "is-hidden");
      return;
    }
    utils.removeClass(hud, "is-hidden");
    utils.setText(hud, text || "Remote Ready");
  }

  function setHudEnabled(enabled) {
    hudEnabled = !!enabled;
    updateHud(lastActionLabel || "Remote Ready");
  }

  function onKeyLog(fn) {
    if (typeof fn === "function") {
      logListeners.push(fn);
    }
  }

  function getKeyLog() {
    return keyLog.slice(0);
  }

  function clearKeyLog() {
    keyLog = [];
    lastActionLabel = "";
    updateHud("Remote Ready");
    var i;
    for (i = 0; i < logListeners.length; i += 1) {
      try {
        logListeners[i](null, keyLog);
      } catch (err) {}
    }
  }

  function setHandlers(handlers) {
    actionHandlers = handlers || {};
  }

  function isElementVisible(el) {
    if (!el || el.nodeType !== 1) {
      return false;
    }
    if (el.disabled) {
      return false;
    }
    if (el.getAttribute && el.getAttribute("type") === "hidden") {
      return false;
    }
    if (el.getAttribute && el.getAttribute("type") === "file") {
      return false;
    }
    if (!el.getBoundingClientRect) {
      return false;
    }
    var rect = el.getBoundingClientRect();
    if (!rect || (rect.width <= 0 && rect.height <= 0)) {
      return false;
    }
    var node = el;
    while (node && node.nodeType === 1) {
      if (utils.hasClass(node, "is-hidden")) {
        return false;
      }
      if (node.style && (node.style.display === "none" || node.style.visibility === "hidden")) {
        return false;
      }
      node = node.parentNode;
    }
    return true;
  }

  function getActiveContainer() {
    if (activeModalId) {
      var modal = utils.byId(activeModalId);
      if (modal && !utils.hasClass(modal, "is-hidden")) {
        return modal;
      }
    }
    return document.body;
  }

  function getFocusableElements(container) {
    var root = container || getActiveContainer();
    if (!root || !root.querySelectorAll) {
      return [];
    }
    var selector = "button, input, select, textarea, a[href], [data-focusable='true'], video[controls]";
    var nodes = root.querySelectorAll(selector);
    var result = [];
    var i;
    var el;
    for (i = 0; i < nodes.length; i += 1) {
      el = nodes[i];
      if (el.getAttribute && el.getAttribute("data-no-focus") === "true") {
        continue;
      }
      if (el.getAttribute && el.getAttribute("tabindex") === "-1") {
        continue;
      }
      if (isElementVisible(el)) {
        result.push(el);
      }
    }
    return result;
  }

  function ensureInView(el) {
    if (!el || !el.getBoundingClientRect) {
      return;
    }
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 1080;
    var vw = window.innerWidth || document.documentElement.clientWidth || 1920;
    var pad = 64;
    if (rect.top < pad || rect.bottom > vh - pad || rect.left < 0 || rect.right > vw) {
      try {
        el.scrollIntoView(false);
      } catch (err) {
        // Fallback manual scroll
        if (rect.bottom > vh - pad) {
          window.scrollBy(0, rect.bottom - vh + pad);
        } else if (rect.top < pad) {
          window.scrollBy(0, rect.top - pad);
        }
      }
    }
  }

  function applyFocus(el, skipScroll) {
    if (!el || !isElementVisible(el)) {
      return false;
    }
    if (currentFocusEl && currentFocusEl !== el) {
      utils.removeClass(currentFocusEl, "tv-focus");
    }
    currentFocusEl = el;
    utils.addClass(el, "tv-focus");
    try {
      if (el.focus) {
        el.focus();
      }
    } catch (err) {
      // Some legacy WebKits throw when focusing certain nodes
    }
    if (!skipScroll) {
      ensureInView(el);
    }
    return true;
  }

  function getFocusedElement() {
    var active = document.activeElement;
    if (currentFocusEl && isElementVisible(currentFocusEl)) {
      return currentFocusEl;
    }
    if (active && active !== document.body && active !== document.documentElement && isElementVisible(active)) {
      currentFocusEl = active;
      utils.addClass(active, "tv-focus");
      return active;
    }
    return null;
  }

  function rememberFocus(scopeName) {
    if (!scopeName) {
      return;
    }
    var el = getFocusedElement();
    if (el) {
      focusMemoryByScope[scopeName] = el;
    }
  }

  function restoreFocus(scopeName, containerEl) {
    var remembered = scopeName ? focusMemoryByScope[scopeName] : null;
    if (remembered && isElementVisible(remembered)) {
      if (!containerEl || isDescendant(containerEl, remembered)) {
        return applyFocus(remembered);
      }
    }
    return focusFirstIn(containerEl || getActiveContainer());
  }

  function isDescendant(parent, child) {
    var node = child;
    while (node) {
      if (node === parent) {
        return true;
      }
      node = node.parentNode;
    }
    return false;
  }

  function focusFirstIn(container) {
    var list = getFocusableElements(container);
    if (list.length > 0) {
      return applyFocus(list[0]);
    }
    return false;
  }

  function pushModal(modalId, initialFocusEl) {
    var prev = getFocusedElement();
    modalFocusStack.push({
      previousModalId: activeModalId,
      previousFocus: prev
    });
    activeModalId = modalId;
    var modal = utils.byId(modalId);
    if (modal) {
      if (initialFocusEl && isElementVisible(initialFocusEl)) {
        applyFocus(initialFocusEl, true);
      } else {
        focusFirstIn(modal);
      }
    }
  }

  function popModal(modalId) {
    if (modalId && activeModalId !== modalId) {
      return;
    }
    var popped = modalFocusStack.pop();
    activeModalId = popped ? popped.previousModalId : "";
    if (popped && popped.previousFocus && isElementVisible(popped.previousFocus)) {
      applyFocus(popped.previousFocus, true);
    } else {
      focusFirstIn(getActiveContainer());
    }
  }

  function getActiveModalId() {
    return activeModalId;
  }

  function moveSpatial(direction) {
    var container = getActiveContainer();
    var focusables = getFocusableElements(container);
    if (!focusables.length) {
      return false;
    }
    var current = getFocusedElement();
    if (!current || (activeModalId && !isDescendant(container, current))) {
      return applyFocus(focusables[0]);
    }

    var currentRect = current.getBoundingClientRect();
    var cx = currentRect.left + currentRect.width / 2;
    var cy = currentRect.top + currentRect.height / 2;
    var best = null;
    var bestScore = 1000000000;
    var i;
    var candidate;
    var rect;
    var tx;
    var ty;
    var dx;
    var dy;
    var primary;
    var secondary;
    var overlapPenalty;
    var score;

    for (i = 0; i < focusables.length; i += 1) {
      candidate = focusables[i];
      if (candidate === current) {
        continue;
      }
      rect = candidate.getBoundingClientRect();
      tx = rect.left + rect.width / 2;
      ty = rect.top + rect.height / 2;
      dx = tx - cx;
      dy = ty - cy;

      if (direction === "LEFT" && dx >= -4) { continue; }
      if (direction === "RIGHT" && dx <= 4) { continue; }
      if (direction === "UP" && dy >= -4) { continue; }
      if (direction === "DOWN" && dy <= 4) { continue; }

      if (direction === "LEFT" || direction === "RIGHT") {
        primary = Math.abs(dx);
        secondary = Math.abs(dy);
        overlapPenalty = (rect.bottom < currentRect.top || rect.top > currentRect.bottom) ? 2.8 : 0.8;
      } else {
        primary = Math.abs(dy);
        secondary = Math.abs(dx);
        overlapPenalty = (rect.right < currentRect.left || rect.left > currentRect.right) ? 2.4 : 0.8;
      }

      score = primary + secondary * overlapPenalty;
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    if (best) {
      return applyFocus(best);
    }
    return false;
  }

  function isEditableTextElement(el) {
    if (!el || !el.tagName) {
      return false;
    }
    var tag = el.tagName.toUpperCase();
    if (tag === "TEXTAREA") {
      return !el.readOnly;
    }
    if (tag === "INPUT") {
      var type = String(el.getAttribute("type") || "text").toLowerCase();
      return !el.readOnly && (type === "text" || type === "url" || type === "search" || type === "password");
    }
    return false;
  }

  function handleKeyDown(event) {
    event = event || window.event;
    var code = event.keyCode || event.which || 0;
    var keyName = event.key || "";
    var action = resolveAction(code, keyName);
    var active = getFocusedElement() || document.activeElement;
    var isEditing = isEditableTextElement(active);
    var isSelect = active && active.tagName && active.tagName.toUpperCase() === "SELECT";
    var isVideo = active && active.tagName && active.tagName.toUpperCase() === "VIDEO";

    recordKeyEvent(event, action);

    // Let Backspace delete text inside editable fields
    if (action === "BACKSPACE") {
      if (isEditing) {
        return;
      }
      // Outside text inputs, treat Backspace as TV Back
      action = "BACK";
    }

    if (action === "BACK") {
      utils.preventDefault(event);
      if (actionHandlers.onBack) {
        actionHandlers.onBack(event);
      }
      return;
    }

    if (action === "MENU") {
      utils.preventDefault(event);
      if (actionHandlers.onMenu) {
        actionHandlers.onMenu(event);
      }
      return;
    }

    if (action === "HOME" && !isEditing) {
      utils.preventDefault(event);
      if (actionHandlers.onHome) {
        actionHandlers.onHome(event);
      } else {
        focusFirstIn(getActiveContainer());
      }
      return;
    }

    if (action === "SPACE" && !isEditing && !isSelect) {
      if (active && active.getAttribute && active.getAttribute("data-focusable") === "true" && active.click) {
        utils.preventDefault(event);
        active.click();
        return;
      }
    }

    if (action === "PLAY_PAUSE" || action === "PLAY" || action === "PAUSE" ||
        action === "STOP" || action === "REWIND" || action === "FAST_FORWARD") {
      if (actionHandlers.onMediaKey && actionHandlers.onMediaKey(action, event)) {
        utils.preventDefault(event);
      }
      return;
    }

    if (action === "COLOR_RED" || action === "COLOR_GREEN" ||
        action === "COLOR_YELLOW" || action === "COLOR_BLUE") {
      utils.preventDefault(event);
      if (actionHandlers.onColorKey) {
        actionHandlers.onColorKey(action, event);
      }
      return;
    }

    if (action === "OK") {
      if (active && active.tagName) {
        var tag = active.tagName.toUpperCase();
        // Allow native Enter handling on buttons, links, inputs inside forms, selects
        if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
          if (tag === "INPUT" && actionHandlers.onInputEnter && !active.form) {
            utils.preventDefault(event);
            actionHandlers.onInputEnter(active);
          }
          // Non-standard TV OK keyCodes (29443 etc.) need synthetic click with double-activation guard
          if (code !== 13 && (tag === "BUTTON" || tag === "A") && active.click) {
            var nowOk = new Date().getTime();
            if (nowOk - lastOkTime < OK_DEBOUNCE_MS) {
              utils.preventDefault(event);
              return;
            }
            lastOkTime = nowOk;
            utils.preventDefault(event);
            active.click();
          }
          return;
        }
        if (active.getAttribute && active.getAttribute("data-focusable") === "true" && active.click) {
          var nowFocusOk = new Date().getTime();
          if (nowFocusOk - lastOkTime < OK_DEBOUNCE_MS) {
            utils.preventDefault(event);
            return;
          }
          lastOkTime = nowFocusOk;
          utils.preventDefault(event);
          active.click();
        }
      }
      return;
    }

    if (action === "UP" || action === "DOWN" || action === "LEFT" || action === "RIGHT") {
      // Allow native <select> option navigation with Up/Down
      if (isSelect && (action === "UP" || action === "DOWN")) {
        return;
      }
      // Allow native <video> controls seeking/volume if focused inside player
      if (isVideo && (action === "LEFT" || action === "RIGHT")) {
        return;
      }
      // Allow cursor movement inside text inputs when pressing Left/Right ONLY if text exists
      if (isEditing && (action === "LEFT" || action === "RIGHT") && active.value && active.value.length > 0) {
        try {
          var pos = active.selectionStart;
          var len = active.value.length;
          if (typeof pos === "number") {
            if (action === "LEFT" && pos > 0) { return; }
            if (action === "RIGHT" && pos < len) { return; }
          } else {
            return;
          }
        } catch (err) {
          return;
        }
      }

      var nowDir = new Date().getTime();
      if (nowDir - lastDirTime < DIR_REPEAT_MS) {
        utils.preventDefault(event);
        return;
      }
      lastDirTime = nowDir;

      utils.preventDefault(event);
      moveSpatial(action);
    }
  }

  function handleKeyUp(event) {
    event = event || window.event;
    var code = event.keyCode || event.which || 0;
    var action = resolveAction(code, event.key || "");
    recordKeyEvent(event, action);
  }

  function handleFocusIn(event) {
    event = event || window.event;
    var target = event.target || event.srcElement;
    if (!target || target === document.body || target === document.documentElement) {
      return;
    }
    if (isElementVisible(target)) {
      if (currentFocusEl && currentFocusEl !== target) {
        utils.removeClass(currentFocusEl, "tv-focus");
      }
      currentFocusEl = target;
      utils.addClass(target, "tv-focus");
    }
  }

  function bindGlobalEvents() {
    utils.addListener(document, "keydown", handleKeyDown, false);
    utils.addListener(document, "keyup", handleKeyUp, false);
    utils.addListener(document, "focus", handleFocusIn, true);
    utils.addListener(document, "click", function (event) {
      event = event || window.event;
      var target = event.target || event.srcElement;
      while (target && target !== document.body) {
        if (target.tagName && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(target.tagName.toUpperCase())) {
          if (currentFocusEl && currentFocusEl !== target) {
            utils.removeClass(currentFocusEl, "tv-focus");
          }
          currentFocusEl = target;
          utils.addClass(target, "tv-focus");
          break;
        }
        target = target.parentNode;
      }
    }, true);
  }

  window.HiBrowserRemote = {
    bindGlobalEvents: bindGlobalEvents,
    setHandlers: setHandlers,
    setKeyMappings: setKeyMappings,
    getKeyMappings: getKeyMappings,
    applyFocus: applyFocus,
    getFocusedElement: getFocusedElement,
    focusFirstIn: focusFirstIn,
    rememberFocus: rememberFocus,
    restoreFocus: restoreFocus,
    pushModal: pushModal,
    popModal: popModal,
    getActiveModalId: getActiveModalId,
    moveSpatial: moveSpatial,
    isElementVisible: isElementVisible,
    setHudEnabled: setHudEnabled,
    onKeyLog: onKeyLog,
    getKeyLog: getKeyLog,
    clearKeyLog: clearKeyLog
  };
}(window, document));
