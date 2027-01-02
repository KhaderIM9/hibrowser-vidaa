(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;

  var STRINGS = {
    en: {
      appName: "HiBrowser",
      appSubtitle: "Smart TV Web Browser",
      navHome: "Home",
      navBrowser: "Browser",
      navTabs: "Tabs",
      navBookmarks: "Bookmarks",
      navHistory: "History",
      navMedia: "Media",
      navDiagnostics: "Diagnostics",
      navSettings: "Settings",
      btnHideBar: "Hide Bar",
      btnShowBar: "Show Bar",
      langToggle: "عربي",
      statusOnline: "Online",
      statusOffline: "Offline",
      statusChecking: "Checking…",
      homeGreeting: "Browse the web from your couch",
      homeSubtitle: "Enter any website URL or search term using your TV remote.",
      addressPlaceholder: "Enter website URL (example.com) or search Google…",
      btnGo: "Go",
      btnSearch: "Search",
      btnGoogle: "Google Search",
      btnClear: "Clear",
      btnKeyboard: "Keyboard",
      btnOpenDirect: "Open Directly",
      btnRetry: "Retry",
      btnCancel: "Cancel",
      btnSave: "Save",
      btnClose: "Close",
      btnEdit: "Edit",
      btnDelete: "Delete",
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
      btnFullscreen: "Fullscreen",
      btnPlayPause: "Play / Pause",
      btnMute: "Mute",
      btnUnmute: "Unmute",
      btnVolDown: "Vol −",
      btnVolUp: "Vol +",
      sectionQuickNav: "Quick Navigation",
      sectionBookmarks: "Bookmarks",
      sectionRecent: "Recently Visited",
      sectionManage: "Manage All",
      sectionViewAll: "View All",
      emptyBookmarks: "No bookmarks yet. Save your favorite sites from the browser toolbar or click Add Bookmark.",
      emptyHistory: "No browsing history yet. Websites you open will appear here.",
      btnAddBookmark: "+ Add Bookmark",
      btnClearHistory: "Clear History",
      filterPlaceholder: "Filter by title or URL…",
      modeLabel: "Mode",
      modeSmart: "Smart",
      modeDirect: "Direct",
      modeFrame: "Frame",
      modeSmartDesc: "Direct TV engine for search & frame-blocking sites; Frame preview otherwise.",
      modeDirectDesc: "Opens websites directly in VIDAA's full browser engine (Back returns here).",
      modeFrameDesc: "Keeps HiBrowser toolbar visible (sites with X-Frame-Options cannot render in frames).",
      browserNoticeTitle: "About Website Rendering on VIDAA OS",
      browserNoticeBody: "This app runs inside your TV's built-in WebKit engine. Embedded Frame mode keeps the toolbar visible, but sites like Google and YouTube block frames. Use Direct mode to open any site with the full TV browser engine (no proxy).",
      browserReady: "Enter a URL or search query to start browsing.",
      browserLoading: "Loading page in embedded frame…",
      browserDirectLeaving: "Opening in TV native browser engine. Press Remote Back to return to HiBrowser.",
      browserFrameLoaded: "Frame responded. If the screen stays blank, this site likely blocks embedding — press Open Directly.",
      browserFrameError: "Could not load this website inside the embedded frame.",
      browserTimeoutTitle: "Page did not confirm loading",
      browserTimeoutBody: "This website may be slow, unreachable, or blocking embedded frames (X-Frame-Options / CSP). You can open it directly using the TV's native browser engine.",
      browserBlockedHintTitle: "This site normally blocks embedded frames",
      browserBlockedHintBody: "Most major sites (Google, YouTube, GitHub, Facebook) forbid iframe embedding. Press Open Directly to browse it properly in the TV browser engine.",
      browserOfflineTitle: "No network connection detected",
      browserOfflineBody: "Your TV appears to be offline. Check Wi-Fi or Ethernet settings, then retry.",
      browserInvalidTitle: "Invalid website address",
      browserInvalidBody: "Enter a valid HTTP/HTTPS domain (e.g. wikipedia.org) or normal search text.",
      browserStopped: "Loading stopped.",
      browserTabsLabel: "Open Tabs",
      tabNewTitle: "New Tab",
      modalAddBookmark: "Add Bookmark",
      modalEditBookmark: "Edit Bookmark",
      labelTitle: "Title",
      labelUrl: "URL",
      modalConfirmClearHistory: "Clear all browsing history?",
      modalConfirmClearHistoryBody: "This removes saved recently visited websites from this device.",
      modalConfirmReset: "Reset all HiBrowser data?",
      modalConfirmResetBody: "This clears bookmarks, history, tabs, media playlists, and settings.",
      modalConfirmDeleteBookmark: "Remove this bookmark?",
      modalQuickMenu: "Quick Menu",
      remoteHint: "Arrows: Move · OK: Select · Back: Return · Menu: Quick Menu",
      mediaTitle: "HTML5 Video & Audio",
      mediaSubtitle: "Test native TV media codecs using canPlayType() or play direct MP4/WebM/audio streams.",
      mediaUrlPlaceholder: "https://example.com/video.mp4",
      mediaBtnLoad: "Load Stream",
      mediaCodecsTitle: "Detected Media Capabilities",
      mediaStatusReady: "Enter a direct media URL to test playback. HLS/DASH are only marked supported if verified on this TV.",
      mediaPlaylistTitle: "Optional Playlist Loader (M3U / JSON / XML)",
      mediaPlaylistToggle: "Show / Hide Playlist Tools",
      diagTitle: "Diagnostics & Compatibility",
      diagSubtitle: "Live hardware, engine, ES5/JS, CSS, media, and remote-control capability checks.",
      diagEnvTitle: "Device & Browser Environment",
      diagJsTitle: "JavaScript API Detection",
      diagCssTitle: "CSS Feature Detection",
      diagMediaTitle: "Media & Fullscreen Support",
      diagTvApiTitle: "Smart TV / Native APIs",
      diagRemoteTitle: "Live Remote-Control Event Monitor",
      diagRemoteEmpty: "Press any button on your TV remote or keyboard to inspect keyCode, which, and event.key.",
      diagChecklistTitle: "Real-Device 20-Test Verification Checklist",
      diagExportBtn: "Generate Report",
      diagClearLogBtn: "Clear Key Log",
      diagRetestBtn: "Re-run Tests",
      diagHudToggle: "Show Key HUD",
      settingsTitle: "Settings",
      settingsGeneral: "Language & Startup",
      settingsNav: "Navigation & Search",
      settingsUi: "Keyboard & Performance",
      settingsData: "Storage & Data Management",
      labelLanguage: "Interface Language",
      labelStartup: "Startup Screen",
      labelNavMode: "Default Navigation Mode",
      labelSearchEngine: "Search Engine",
      labelKeyboardMode: "On-Screen Keyboard",
      kbModeButton: "Keyboard button only",
      kbModeAuto: "Open on input click / OK",
      labelPerfMode: "Performance Mode",
      perfStandard: "Standard",
      perfUltra: "Ultra-Light (No animations)",
      labelFrameBanner: "Show Frame-Block Hints",
      labelRemoteHud: "Corner Remote Key HUD",
      btnExport: "Export JSON",
      btnImport: "Import JSON",
      btnReset: "Reset All Data",
      msgSaved: "Saved.",
      msgBookmarkAdded: "Bookmark saved.",
      msgBookmarkUpdated: "Bookmark updated.",
      msgBookmarkRemoved: "Bookmark removed.",
      msgBookmarkExists: "Already bookmarked.",
      msgHistoryCleared: "History cleared.",
      msgStorageError: "Storage unavailable or full. Changes kept in memory only.",
      msgResetDone: "All data reset.",
      msgExitHint: "Press Back again on the TV remote or use your TV Exit button to close HiBrowser.",
      kbTitle: "TV On-Screen Keyboard",
      kbSpace: "Space",
      kbBackspace: "Del",
      kbLangEn: "ABC",
      kbLangAr: "عربي",
      kbLangSym: "123/#",
      kbDone: "Done / Go"
    },
    ar: {
      appName: "HiBrowser",
      appSubtitle: "متصفح ويب للتلفاز الذكي",
      navHome: "الرئيسية",
      navBrowser: "المتصفح",
      navTabs: "التبويبات",
      navBookmarks: "المفضلة",
      navHistory: "السجل",
      navMedia: "الوسائط",
      navDiagnostics: "الفحص",
      navSettings: "الإعدادات",
      btnHideBar: "إخفاء الشريط",
      btnShowBar: "إظهار الشريط",
      langToggle: "EN",
      statusOnline: "متصل",
      statusOffline: "غير متصل",
      statusChecking: "جارٍ الفحص…",
      homeGreeting: "تصفّح الويب بسهولة من تلفازك",
      homeSubtitle: "أدخل رابط أي موقع أو كلمة بحث باستخدام ريموت التلفاز.",
      addressPlaceholder: "أدخل رابط موقع (example.com) أو ابحث في Google…",
      btnGo: "انتقال",
      btnSearch: "بحث",
      btnGoogle: "بحث Google",
      btnClear: "مسح",
      btnKeyboard: "لوحة المفاتيح",
      btnOpenDirect: "فتح مباشر",
      btnRetry: "إعادة المحاولة",
      btnCancel: "إلغاء",
      btnSave: "حفظ",
      btnClose: "إغلاق",
      btnEdit: "تعديل",
      btnDelete: "حذف",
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
      btnPlayPause: "تشغيل / إيقاف",
      btnMute: "كتم",
      btnUnmute: "إلغاء الكتم",
      btnVolDown: "صوت −",
      btnVolUp: "صوت +",
      sectionQuickNav: "تنقل سريع",
      sectionBookmarks: "المفضلة",
      sectionRecent: "المواقع المزارة مؤخراً",
      sectionManage: "إدارة الكل",
      sectionViewAll: "عرض الكل",
      emptyBookmarks: "لا توجد مواقع مفضلة بعد. احفظ مواقعك من شريط المتصفح أو اضغط إضافة موقع.",
      emptyHistory: "لا يوجد سجل تصفح بعد. المواقع التي تزورها ستظهر هنا.",
      btnAddBookmark: "+ إضافة موقع",
      btnClearHistory: "مسح السجل",
      filterPlaceholder: "تصفية حسب الاسم أو الرابط…",
      modeLabel: "الوضع",
      modeSmart: "ذكي",
      modeDirect: "مباشر",
      modeFrame: "إطار",
      modeSmartDesc: "فتح مباشر للبحث والمواقع التي تمنع الإطار؛ ومعاينة بإطار لباقي المواقع.",
      modeDirectDesc: "يفتح المواقع مباشرة بمحرك متصفح التلفاز الكامل (زر الرجوع يعيدك لهنا).",
      modeFrameDesc: "يُبقي شريط HiBrowser ظاهراً (المواقع التي تمنع التضمين لن تعمل داخل الإطار).",
      browserNoticeTitle: "حول عرض المواقع على نظام VIDAA OS",
      browserNoticeBody: "يعمل التطبيق داخل محرك WebKit المدمج في التلفاز. وضع الإطار يُبقي شريط الأدوات ظاهراً، لكن مواقع مثل Google و YouTube تمنع التضمين. استخدم الوضع المباشر لفتح أي موقع بكامل محرك التلفاز بدون بروكسي.",
      browserReady: "أدخل رابط موقع أو كلمة بحث لبدء التصفح.",
      browserLoading: "جارٍ تحميل الصفحة داخل الإطار المدمج…",
      browserDirectLeaving: "جارٍ الفتح في محرك متصفح التلفاز المباشر. اضغط رجوع في الريموت للعودة إلى HiBrowser.",
      browserFrameLoaded: "استجاب الإطار. إذا بقيت الشاشة فارغة فالموقع يمنع التضمين غالباً — اضغط فتح مباشر.",
      browserFrameError: "تعذّر تحميل هذا الموقع داخل الإطار المدمج.",
      browserTimeoutTitle: "لم يؤكد الموقع التحميل",
      browserTimeoutBody: "قد يكون الموقع بطيئاً أو غير متاح أو يمنع الإطارات المدمجة (X-Frame-Options / CSP). يمكنك فتحه مباشرة في محرك متصفح التلفاز.",
      browserBlockedHintTitle: "هذا الموقع يمنع الإطارات المدمجة عادةً",
      browserBlockedHintBody: "أغلب المواقع الكبرى (Google و YouTube و GitHub و Facebook) تمنع التضمين. اضغط فتح مباشر لتصفحه بشكل طبيعي.",
      browserOfflineTitle: "لا يوجد اتصال بالإنترنت",
      browserOfflineBody: "يبدو أن التلفاز غير متصل بالشبكة. تحقق من Wi-Fi أو الكابل ثم أعد المحاولة.",
      browserInvalidTitle: "عنوان موقع غير صالح",
      browserInvalidBody: "أدخل نطاق موقع صحيح (مثل wikipedia.org) أو نص بحث عادي.",
      browserStopped: "تم إيقاف التحميل.",
      browserTabsLabel: "التبويبات المفتوحة",
      tabNewTitle: "تبويب جديد",
      modalAddBookmark: "إضافة إلى المفضلة",
      modalEditBookmark: "تعديل المفضلة",
      labelTitle: "الاسم",
      labelUrl: "الرابط",
      modalConfirmClearHistory: "مسح جميع سجلات التصفح؟",
      modalConfirmClearHistoryBody: "سيتم حذف قائمة المواقع المزارة مؤخراً من هذا الجهاز.",
      modalConfirmReset: "إعادة ضبط جميع بيانات HiBrowser؟",
      modalConfirmResetBody: "سيتم حذف المفضلة والسجل والتبويبات وقوائم الوسائط والإعدادات.",
      modalConfirmDeleteBookmark: "إزالة هذا الموقع من المفضلة؟",
      modalQuickMenu: "القائمة السريعة",
      remoteHint: "الأسهم: تنقل · OK: اختيار · رجوع: عودة · Menu: القائمة",
      mediaTitle: "فيديو وصوت HTML5",
      mediaSubtitle: "اختبر صيغ التشغيل المدعومة عبر canPlayType() أو شغّل روابط MP4/WebM/صوت مباشرة.",
      mediaUrlPlaceholder: "https://example.com/video.mp4",
      mediaBtnLoad: "تحميل الرابط",
      mediaCodecsTitle: "قدرات الوسائط المكتشفة",
      mediaStatusReady: "أدخل رابط وسائط مباشر لاختبار التشغيل. صيغ HLS/DASH لا تُعدّ مؤكدة إلا بعد التجربة الفعلية.",
      mediaPlaylistTitle: "أداة قوائم التشغيل الاختيارية (M3U / JSON / XML)",
      mediaPlaylistToggle: "إظهار / إخفاء أداة القوائم",
      diagTitle: "الفحص والتشخيص والتوافق",
      diagSubtitle: "فحص مباشر للجهاز والمحرك و JavaScript و CSS والوسائط وأحداث الريموت.",
      diagEnvTitle: "بيئة الجهاز والمتصفح",
      diagJsTitle: "كشف ميزات JavaScript",
      diagCssTitle: "كشف ميزات CSS",
      diagMediaTitle: "دعم الوسائط وملء الشاشة",
      diagTvApiTitle: "واجهات التلفاز الذكي",
      diagRemoteTitle: "مراقب أزرار الريموت المباشر",
      diagRemoteEmpty: "اضغط أي زر في الريموت أو لوحة المفاتيح لعرض keyCode و which و event.key.",
      diagChecklistTitle: "قائمة الاختبارات الـ 20 على التلفاز الفعلي",
      diagExportBtn: "إنشاء تقرير",
      diagClearLogBtn: "مسح سجل الأزرار",
      diagRetestBtn: "إعادة الفحص",
      diagHudToggle: "إظهار شريط الأزرار",
      settingsTitle: "الإعدادات",
      settingsGeneral: "اللغة وبدء التشغيل",
      settingsNav: "التنقل والبحث",
      settingsUi: "لوحة المفاتيح والأداء",
      settingsData: "التخزين وإدارة البيانات",
      labelLanguage: "لغة الواجهة",
      labelStartup: "شاشة البداية",
      labelNavMode: "وضع فتح المواقع الافتراضي",
      labelSearchEngine: "محرك البحث",
      labelKeyboardMode: "لوحة المفاتيح على الشاشة",
      kbModeButton: "عند الضغط على زر اللوحة فقط",
      kbModeAuto: "تلقائياً عند الضغط على حقل الكتابة",
      labelPerfMode: "وضع الأداء",
      perfStandard: "قياسي",
      perfUltra: "خفيف جداً (بدون حركات)",
      labelFrameBanner: "إظهار تنبيه المواقع المانعة للإطار",
      labelRemoteHud: "إظهار شريط زر الريموت",
      btnExport: "تصدير JSON",
      btnImport: "استيراد JSON",
      btnReset: "مسح كل البيانات",
      msgSaved: "تم الحفظ.",
      msgBookmarkAdded: "تم حفظ الموقع في المفضلة.",
      msgBookmarkUpdated: "تم تحديث المفضلة.",
      msgBookmarkRemoved: "تمت إزالة الموقع من المفضلة.",
      msgBookmarkExists: "الموقع محفوظ مسبقاً.",
      msgHistoryCleared: "تم مسح السجل.",
      msgStorageError: "التخزين غير متاح أو ممتلئ. التغييرات مؤقتة في الذاكرة.",
      msgResetDone: "تمت إعادة ضبط جميع البيانات.",
      msgExitHint: "اضغط زر الخروج في ريموت التلفاز لإغلاق HiBrowser.",
      kbTitle: "لوحة مفاتيح التلفاز",
      kbSpace: "مسافة",
      kbBackspace: "حذف",
      kbLangEn: "ABC",
      kbLangAr: "عربي",
      kbLangSym: "123/#",
      kbDone: "تم / انتقال"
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
