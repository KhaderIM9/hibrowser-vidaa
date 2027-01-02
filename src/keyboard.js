(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var i18n = window.HiBrowserI18n;
  var remote = window.HiBrowserRemote;

  var targetInput = null;
  var onSubmitCallback = null;
  var layoutMode = "en";
  var shifted = false;

  var LAYOUTS = {
    en: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "."],
      ["z", "x", "c", "v", "b", "n", "m", "-", "_", "/"]
    ],
    ar: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج"],
      ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط"],
      ["ئ", "ء", "ؤ", "ر", "لا", "ى", "ة", "و", "ز", "ظ", "ذ"]
    ],
    sym: [
      ["!", "@", "#", "$", "%", "^", "&", "*", "(", ")"],
      ["https://", "http://", "www.", ".com", ".net", ".org", ".eg", ".io"],
      [":", "/", "?", "=", "&", ".", ",", ";", "+", "-"],
      ["'", "\"", "[", "]", "{", "}", "|", "\\", "~", "`"]
    ]
  };

  function getModal() {
    return utils.byId("modal-keyboard");
  }

  function getPreview() {
    return utils.byId("kb-preview-input");
  }

  function insertText(chunk) {
    var preview = getPreview();
    if (!preview) {
      return;
    }
    preview.value = String(preview.value || "") + chunk;
    if (utils.isArabicText(preview.value)) {
      preview.setAttribute("dir", "rtl");
    } else {
      preview.setAttribute("dir", "ltr");
    }
  }

  function deleteChar() {
    var preview = getPreview();
    if (!preview) {
      return;
    }
    var val = String(preview.value || "");
    preview.value = val.substring(0, Math.max(0, val.length - 1));
  }

  function clearText() {
    var preview = getPreview();
    if (preview) {
      preview.value = "";
    }
  }

  function makeKeyButton(label, cls, action) {
    var btn = utils.makeEl("button", cls || "kb-key", label);
    btn.type = "button";
    btn.onclick = action;
    return btn;
  }

  function renderKeys() {
    var grid = utils.byId("kb-keys");
    if (!grid) {
      return;
    }
    utils.clearElement(grid);
    var rows = LAYOUTS[layoutMode] || LAYOUTS.en;
    var r;
    var c;
    var rowEl;
    var ch;

    for (r = 0; r < rows.length; r += 1) {
      rowEl = utils.makeEl("div", "kb-row");
      for (c = 0; c < rows[r].length; c += 1) {
        ch = rows[r][c];
        if (layoutMode === "en" && shifted && /^[a-z]$/.test(ch)) {
          ch = ch.toUpperCase();
        }
        (function (text) {
          var extra = text.length > 2 ? " kb-key-wide" : "";
          rowEl.appendChild(makeKeyButton(text, "kb-key" + extra, function () {
            insertText(text);
          }));
        }(ch));
      }
      grid.appendChild(rowEl);
    }

    var actions = utils.makeEl("div", "kb-row kb-row-actions");
    if (layoutMode === "en") {
      actions.appendChild(makeKeyButton(shifted ? "SHIFT ON" : "Shift", "kb-key kb-key-fn" + (shifted ? " is-active" : ""), function () {
        shifted = !shifted;
        renderKeys();
        var first = grid.querySelector(".kb-key");
        if (first) {
          remote.applyFocus(first, true);
        }
      }));
    }
    actions.appendChild(makeKeyButton(i18n.t("kbLangEn"), "kb-key kb-key-fn" + (layoutMode === "en" ? " is-active" : ""), function () {
      layoutMode = "en";
      renderKeys();
      var first = grid.querySelector(".kb-key");
      if (first) { remote.applyFocus(first, true); }
    }));
    actions.appendChild(makeKeyButton(i18n.t("kbLangAr"), "kb-key kb-key-fn" + (layoutMode === "ar" ? " is-active" : ""), function () {
      layoutMode = "ar";
      renderKeys();
      var first = grid.querySelector(".kb-key");
      if (first) { remote.applyFocus(first, true); }
    }));
    actions.appendChild(makeKeyButton(i18n.t("kbLangSym"), "kb-key kb-key-fn" + (layoutMode === "sym" ? " is-active" : ""), function () {
      layoutMode = "sym";
      renderKeys();
      var first = grid.querySelector(".kb-key");
      if (first) { remote.applyFocus(first, true); }
    }));
    actions.appendChild(makeKeyButton(i18n.t("kbSpace"), "kb-key kb-key-space", function () {
      insertText(" ");
    }));
    actions.appendChild(makeKeyButton(i18n.t("kbBackspace"), "kb-key kb-key-fn", deleteChar));
    actions.appendChild(makeKeyButton(i18n.t("btnClear"), "kb-key kb-key-fn", clearText));
    actions.appendChild(makeKeyButton(i18n.t("kbDone"), "kb-key kb-key-done", submit));
    actions.appendChild(makeKeyButton(i18n.t("btnCancel"), "kb-key kb-key-cancel", close));
    grid.appendChild(actions);
  }

  function submit() {
    var preview = getPreview();
    var value = preview ? String(preview.value || "") : "";
    var input = targetInput;
    var cb = onSubmitCallback;
    close();
    if (input) {
      input.value = value;
      try {
        var evt;
        if (typeof document.createEvent === "function") {
          evt = document.createEvent("Event");
          evt.initEvent("input", true, true);
          input.dispatchEvent(evt);
        }
      } catch (err) {}
    }
    if (typeof cb === "function") {
      cb(value);
    }
  }

  function open(inputEl, options) {
    var opts = options || {};
    var modal = getModal();
    var preview = getPreview();
    if (!modal || !preview) {
      return;
    }
    targetInput = inputEl || null;
    onSubmitCallback = typeof opts.onSubmit === "function" ? opts.onSubmit : null;
    layoutMode = opts.layout || (i18n.getLanguage() === "ar" && !opts.isUrl ? "ar" : "en");
    shifted = false;

    utils.setText(utils.byId("kb-modal-title"), opts.title || i18n.t("kbTitle"));
    preview.value = inputEl ? String(inputEl.value || "") : "";
    preview.setAttribute("placeholder", inputEl ? String(inputEl.getAttribute("placeholder") || "") : "");
    preview.setAttribute("dir", utils.isArabicText(preview.value) ? "rtl" : "ltr");

    renderKeys();
    utils.removeClass(modal, "is-hidden");
    var firstKey = utils.byId("kb-keys").querySelector(".kb-key");
    remote.pushModal("modal-keyboard", firstKey || preview);
  }

  function close() {
    var modal = getModal();
    if (!modal || utils.hasClass(modal, "is-hidden")) {
      return;
    }
    utils.addClass(modal, "is-hidden");
    targetInput = null;
    onSubmitCallback = null;
    remote.popModal("modal-keyboard");
  }

  function isOpen() {
    var modal = getModal();
    return !!(modal && !utils.hasClass(modal, "is-hidden"));
  }

  function bind() {
    var closeBtn = utils.byId("kb-close-btn");
    if (closeBtn) {
      closeBtn.onclick = close;
    }
    var preview = getPreview();
    if (preview) {
      utils.addListener(preview, "keydown", function (event) {
        event = event || window.event;
        var code = event.keyCode || event.which || 0;
        if (code === 13) {
          utils.preventDefault(event);
          submit();
        }
      }, false);
    }
  }

  window.HiBrowserKeyboard = {
    bind: bind,
    open: open,
    close: close,
    isOpen: isOpen
  };
}(window, document));
