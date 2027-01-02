(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;

  var STRINGS = {
    en: {
      appName: "HiBrowser",
      navTabs: "Tabs",
      navBookmarks: "Bookmarks",
      navHistory: "History",
      navSettings: "Settings",
      langToggle: "عربي",
      statusOnline: "Online",
      statusOffline: "Offline",
      addressPlaceholder: "Enter URL (example.com) or search Google…",
      btnGo: "Go",
      btnGoogle: "Google Search",
      btnClear: "Clear",
      btnKeyboard: "Keyboard",
      btnOpenDirect: "Open Directly",
      btnRetry: "Retry",
      btnCancel: "Cancel",
      btnSave: "Save",
      btnClose: "Close",
      btnEdit: "Edit",
      btnRemove: "Remove",
      btnOpen: "Open",
      btnConfirm: "Confirm",
      btnBack: "Back",
      btnForward: "Forward",
      btnReload: "Reload",
      btnStop: "Stop",
      btnHome: "Home",
      btnMenu: "Menu",
      btnNewTab: "+ Tab",
      btnBookmark: "Bookmark",
      btnBookmarked: "Saved",
      btnFullscreen: "Full Screen",
      btnHideBar: "Hide Bar",
      btnShowBar: "Show Bar",
      sectionBookmarks: "Bookmarks",
      sectionRecent: "Recent",
      sectionManage: "Manage",
      sectionViewAll: "View All",
      emptyBookmarks: "No bookmarks yet.",
      emptyHistory: "No browsing history yet.",
      btnAddBookmark: "+ Add Bookmark",
      btnClearHistory: "Clear History",
      filterPlaceholder: "Filter by title or URL…",
      modeLabel: "Mode",
      modeSmart: "Smart",
      modeDirect: "Direct",
      modeFrame: "Frame",
      browserDirectLeaving: "Opening in TV browser engine. Press Back to return to HiBrowser.",
      browserFrameError: "Could not load this website inside the embedded frame.",
      browserTimeoutTitle: "Page did not confirm loading",
      browserTimeoutBody: "This site may be slow, unreachable, or blocking embedded frames (X-Frame-Options / CSP). Press Open Directly to view it in the TV browser engine.",
      browserBlockedHintBody: "This site usually blocks embedded frames. Press Open Directly to open it properly.",
      browserOfflineTitle: "No network connection",
      browserOfflineBody: "Your TV appears to be offline. Check Wi-Fi or Ethernet, then retry.",
      browserInvalidTitle: "Invalid website address",
      browserInvalidBody: "Enter a valid domain (e.g. wikipedia.org) or search text.",
      browserStopped: "Loading stopped.",
      tabNewTitle: "New Tab",
      modalAddBookmark: "Add Bookmark",
      modalEditBookmark: "Edit Bookmark",
      labelTitle: "Title",
      labelUrl: "URL",
      modalConfirmClearHistory: "Clear all browsing history?",
      modalConfirmClearHistoryBody: "This removes all saved recent sites from this device.",
      modalConfirmReset: "Reset all browser data?",
      modalConfirmResetBody: "This clears bookmarks, history, tabs, and settings.",
      modalConfirmDeleteBookmark: "Remove this bookmark?",
      modalQuickMenu: "Menu",
      labelLanguage: "Language",
      labelNavMode: "Navigation Mode",
      labelSearchEngine: "Search Engine",
      labelKeyboardMode: "On-Screen Keyboard",
      labelPerfMode: "Performance",
      labelRemoteHud: "Remote Key HUD",
      btnExport: "Export JSON",
      btnImport: "Import JSON",
      btnReset: "Reset Data",
      msgSaved: "Saved.",
      msgBookmarkAdded: "Bookmark saved.",
      msgBookmarkUpdated: "Bookmark updated.",
      msgBookmarkRemoved: "Bookmark removed.",
      msgHistoryCleared: "History cleared.",
      msgStorageError: "Storage unavailable. Changes kept in memory only.",
      msgResetDone: "Browser data reset.",
      msgExitHint: "Press Exit on your TV remote to close HiBrowser.",
      kbTitle: "TV Keyboard",
      kbSpace: "Space",
      kbBackspace: "Del",
      kbLangEn: "ABC",
      kbLangAr: "عربي",
      kbLangSym: "123/#",
      kbDone: "Done / Go",
      btnLite: "Lite / Video",
      liteTitle: "Lite Video & Reader",
      litePlaceholder: "Paste video URL (.mp4/.webm/.m3u8) or webpage URL…",
      litePlayBtn: "Play Video",
      liteExtractBtn: "Extract Lite",
      litePlayPause: "Play / Pause",
      liteVideosFound: "Videos Found",
      liteReaderTitle: "Lite Page Text",
      liteReady: "Paste a direct video link (.mp4, .webm, .m3u8, .mp3) for smooth native TV playback, or extract a CORS-enabled webpage without heavy scripts/ads.",
      liteCorsError: "This website blocks browser extraction (CORS policy). Use Open Directly to give it 100% of the TV's RAM without an iframe, or paste a direct video link (.mp4/.webm/.m3u8) above."
    },
    ar: {
      appName: "HiBrowser",
      navTabs: "التبويبات",
      navBookmarks: "المفضلة",
      navHistory: "السجل",
      navSettings: "الإعدادات",
      langToggle: "EN",
      statusOnline: "متصل",
      statusOffline: "غير متصل",
      addressPlaceholder: "أدخل رابط موقع (example.com) أو ابحث في Google…",
      btnGo: "انتقال",
      btnGoogle: "بحث Google",
      btnClear: "مسح",
      btnKeyboard: "لوحة المفاتيح",
      btnOpenDirect: "فتح مباشر",
      btnRetry: "إعادة المحاولة",
      btnCancel: "إلغاء",
      btnSave: "حفظ",
      btnClose: "إغلاق",
      btnEdit: "تعديل",
      btnRemove: "إزالة",
      btnOpen: "فتح",
      btnConfirm: "تأكيد",
      btnBack: "رجوع",
      btnForward: "تقدم",
      btnReload: "تحديث",
      btnStop: "إيقاف",
      btnHome: "الرئيسية",
      btnMenu: "القائمة",
      btnNewTab: "+ تبويب",
      btnBookmark: "حفظ",
      btnBookmarked: "محفوظ",
      btnFullscreen: "ملء الشاشة",
      btnHideBar: "إخفاء الشريط",
      btnShowBar: "إظهار الشريط",
      sectionBookmarks: "المفضلة",
      sectionRecent: "المزارة مؤخراً",
      sectionManage: "إدارة",
      sectionViewAll: "عرض الكل",
      emptyBookmarks: "لا توجد مواقع مفضلة بعد.",
      emptyHistory: "لا يوجد سجل تصفح بعد.",
      btnAddBookmark: "+ إضافة موقع",
      btnClearHistory: "مسح السجل",
      filterPlaceholder: "تصفية حسب الاسم أو الرابط…",
      modeLabel: "الوضع",
      modeSmart: "ذكي",
      modeDirect: "مباشر",
      modeFrame: "إطار",
      browserDirectLeaving: "جارٍ الفتح بمحرك متصفح التلفاز. اضغط رجوع للعودة إلى HiBrowser.",
      browserFrameError: "تعذّر تحميل هذا الموقع داخل الإطار المدمج.",
      browserTimeoutTitle: "لم يؤكد الموقع التحميل",
      browserTimeoutBody: "قد يكون الموقع بطيئاً أو يمنع التضمين (X-Frame-Options / CSP). اضغط فتح مباشر لتصفحه في محرك التلفاز.",
      browserBlockedHintBody: "هذا الموقع يمنع الإطارات المدمجة عادةً. اضغط فتح مباشر لفتحه بشكل صحيح.",
      browserOfflineTitle: "لا يوجد اتصال بالإنترنت",
      browserOfflineBody: "يبدو أن التلفاز غير متصل بالشبكة. تحقق من Wi-Fi أو الكابل ثم أعد المحاولة.",
      browserInvalidTitle: "عنوان موقع غير صالح",
      browserInvalidBody: "أدخل نطاقاً صحيحاً (مثل wikipedia.org) أو نص بحث.",
      browserStopped: "تم إيقاف التحميل.",
      tabNewTitle: "تبويب جديد",
      modalAddBookmark: "إضافة إلى المفضلة",
      modalEditBookmark: "تعديل المفضلة",
      labelTitle: "الاسم",
      labelUrl: "الرابط",
      modalConfirmClearHistory: "مسح جميع سجلات التصفح؟",
      modalConfirmClearHistoryBody: "سيتم حذف جميع المواقع المزارة مؤخراً من هذا الجهاز.",
      modalConfirmReset: "إعادة ضبط بيانات المتصفح؟",
      modalConfirmResetBody: "سيتم حذف المفضلة والسجل والتبويبات والإعدادات.",
      modalConfirmDeleteBookmark: "إزالة هذا الموقع من المفضلة؟",
      modalQuickMenu: "القائمة",
      labelLanguage: "اللغة",
      labelNavMode: "وضع التصفح",
      labelSearchEngine: "محرك البحث",
      labelKeyboardMode: "لوحة المفاتيح على الشاشة",
      labelPerfMode: "الأداء",
      labelRemoteHud: "شريط رموز الريموت",
      btnExport: "تصدير JSON",
      btnImport: "استيراد JSON",
      btnReset: "مسح البيانات",
      msgSaved: "تم الحفظ.",
      msgBookmarkAdded: "تم حفظ الموقع في المفضلة.",
      msgBookmarkUpdated: "تم تحديث المفضلة.",
      msgBookmarkRemoved: "تمت إزالة الموقع من المفضلة.",
      msgHistoryCleared: "تم مسح السجل.",
      msgStorageError: "التخزين غير متاح. التغييرات مؤقتة في الذاكرة.",
      msgResetDone: "تمت إعادة ضبط بيانات المتصفح.",
      msgExitHint: "اضغط زر الخروج في الريموت لإغلاق HiBrowser.",
      kbTitle: "لوحة مفاتيح التلفاز",
      kbSpace: "مسافة",
      kbBackspace: "حذف",
      kbLangEn: "ABC",
      kbLangAr: "عربي",
      kbLangSym: "123/#",
      kbDone: "تم / انتقال",
      btnLite: "فيديو / خفيف",
      liteTitle: "مشغّل الفيديو والوضع الخفيف",
      litePlaceholder: "ألصق رابط فيديو (.mp4/.webm/.m3u8) أو رابط صفحة…",
      litePlayBtn: "تشغيل الفيديو",
      liteExtractBtn: "استخراج خفيف",
      litePlayPause: "تشغيل / إيقاف",
      liteVideosFound: "الفيديوهات المكتشفة",
      liteReaderTitle: "نص الصفحة الخفيف",
      liteReady: "ألصق رابط فيديو مباشر (.mp4, .webm, .m3u8, .mp3) لتشغيل سلس عبر مشغل التلفاز الأصلي بدون إعلانات أو ثقل، أو استخرج صفحة تدعم CORS بدون سكربتات.",
      liteCorsError: "هذا الموقع يمنع الاستخراج المباشر من المتصفح (سياسة CORS). اضغط فتح مباشر ليحصل الموقع على كامل ذاكرة التلفاز بدون إطار، أو ألصق رابط الفيديو المباشر أعلاه."
    }
  };

  var currentLang = "en";

  function detectBrowserLanguage() {
    var nav = window.navigator || {};
    var lang = String(nav.language || nav.userLanguage || nav.browserLanguage || "en").toLowerCase();
    return utils.startsWith(lang, "ar") ? "ar" : "en";
  }

  function resolveLanguage(pref) {
    if (pref === "ar" || pref === "en") {
      return pref;
    }
    return detectBrowserLanguage();
  }

  function setLanguage(lang) {
    currentLang = lang === "ar" ? "ar" : "en";
    var html = document.documentElement;
    if (html) {
      html.setAttribute("lang", currentLang);
      html.setAttribute("dir", currentLang === "ar" ? "rtl" : "ltr");
    }
    if (document.body) {
      utils.toggleClass(document.body, "is-rtl", currentLang === "ar");
      utils.toggleClass(document.body, "is-ltr", currentLang !== "ar");
    }
    applyDomTranslations();
  }

  function getLanguage() {
    return currentLang;
  }

  function t(key) {
    var dict = STRINGS[currentLang] || STRINGS.en;
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return dict[key];
    }
    if (Object.prototype.hasOwnProperty.call(STRINGS.en, key)) {
      return STRINGS.en[key];
    }
    return key;
  }

  function applyDomTranslations() {
    var nodes = document.querySelectorAll("[data-i18n]");
    var i;
    var el;
    var key;
    for (i = 0; i < nodes.length; i += 1) {
      el = nodes[i];
      key = el.getAttribute("data-i18n");
      if (key) {
        utils.setText(el, t(key));
      }
    }
    var placeholders = document.querySelectorAll("[data-i18n-placeholder]");
    for (i = 0; i < placeholders.length; i += 1) {
      el = placeholders[i];
      key = el.getAttribute("data-i18n-placeholder");
      if (key) {
        el.setAttribute("placeholder", t(key));
      }
    }
    var labels = document.querySelectorAll("[data-i18n-aria]");
    for (i = 0; i < labels.length; i += 1) {
      el = labels[i];
      key = el.getAttribute("data-i18n-aria");
      if (key) {
        el.setAttribute("aria-label", t(key));
      }
    }
  }

  window.HiBrowserI18n = {
    detectBrowserLanguage: detectBrowserLanguage,
    resolveLanguage: resolveLanguage,
    setLanguage: setLanguage,
    getLanguage: getLanguage,
    t: t,
    applyDomTranslations: applyDomTranslations
  };
}(window, document));
