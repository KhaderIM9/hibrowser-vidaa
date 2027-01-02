(function (root, factory) {
  var utils = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = utils;
  } else {
    root.HiBrowserUtils = utils;
  }
}(this, function () {
  "use strict";

  var KNOWN_FRAME_BLOCKERS = [
    "google.com",
    "youtube.com",
    "youtu.be",
    "facebook.com",
    "fb.com",
    "instagram.com",
    "twitter.com",
    "x.com",
    "github.com",
    "netflix.com",
    "amazon.com",
    "reddit.com",
    "linkedin.com",
    "microsoft.com",
    "apple.com",
    "whatsapp.com"
  ];

  var SEARCH_ENGINES = {
    google: {
      id: "google",
      label: "Google",
      url: "https://www.google.com/search?q=",
      home: "https://www.google.com/"
    },
    duckduckgo: {
      id: "duckduckgo",
      label: "DuckDuckGo",
      url: "https://duckduckgo.com/?q=",
      home: "https://duckduckgo.com/"
    },
    bing: {
      id: "bing",
      label: "Bing",
      url: "https://www.bing.com/search?q=",
      home: "https://www.bing.com/"
    }
  };

  function trim(value) {
    return String(value === undefined || value === null ? "" : value).replace(/^\s+|\s+$/g, "");
  }

  function startsWith(text, prefix) {
    var s = String(text || "");
    var p = String(prefix || "");
    return s.length >= p.length && s.substring(0, p.length) === p;
  }

  function endsWith(text, suffix) {
    var s = String(text || "");
    var f = String(suffix || "");
    return s.length >= f.length && s.substring(s.length - f.length) === f;
  }

  function contains(text, needle) {
    return String(text || "").indexOf(String(needle || "")) >= 0;
  }

  function arrayIndexOf(arr, value) {
    var i;
    if (!arr) {
      return -1;
    }
    for (i = 0; i < arr.length; i += 1) {
      if (arr[i] === value) {
        return i;
      }
    }
    return -1;
  }

  function isArray(value) {
    return Object.prototype.toString.call(value) === "[object Array]";
  }

  function createId(prefix) {
    return (prefix || "id") + "-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000000);
  }

  function padZero(num) {
    var n = Math.floor(Number(num) || 0);
    return n < 10 ? "0" + n : String(n);
  }

  function formatTime(seconds) {
    var value = Math.max(0, Math.floor(Number(seconds) || 0));
    var hours = Math.floor(value / 3600);
    var minutes = Math.floor((value % 3600) / 60);
    var remainder = value % 60;
    if (hours > 0) {
      return hours + ":" + padZero(minutes) + ":" + padZero(remainder);
    }
    return minutes + ":" + padZero(remainder);
  }

  function formatClock(dateObj) {
    var d = dateObj || new Date();
    return padZero(d.getHours()) + ":" + padZero(d.getMinutes());
  }

  function formatTimestamp(ms) {
    var num = Number(ms);
    if (!num || num <= 0) {
      return "";
    }
    var d = new Date(num);
    return d.getFullYear() + "-" + padZero(d.getMonth() + 1) + "-" + padZero(d.getDate()) +
      " " + padZero(d.getHours()) + ":" + padZero(d.getMinutes());
  }

  function hasClass(el, className) {
    if (!el || !className) {
      return false;
    }
    var cls = " " + String(el.className || "").replace(/\s+/g, " ") + " ";
    return cls.indexOf(" " + className + " ") >= 0;
  }

  function addClass(el, className) {
    if (!el || !className || hasClass(el, className)) {
      return;
    }
    var current = trim(el.className || "");
    el.className = current ? current + " " + className : className;
  }

  function removeClass(el, className) {
    if (!el || !className) {
      return;
    }
    var current = String(el.className || "");
    var parts = current.split(/\s+/);
    var next = [];
    var i;
    for (i = 0; i < parts.length; i += 1) {
      if (parts[i] && parts[i] !== className) {
        next.push(parts[i]);
      }
    }
    el.className = next.join(" ");
  }

  function toggleClass(el, className, force) {
    var shouldAdd = force === undefined ? !hasClass(el, className) : !!force;
    if (shouldAdd) {
      addClass(el, className);
    } else {
      removeClass(el, className);
    }
  }

  function byId(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function clearElement(el) {
    if (!el) {
      return;
    }
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function setText(el, text) {
    if (!el) {
      return;
    }
    var value = text === undefined || text === null ? "" : String(text);
    if (typeof el.textContent === "string") {
      el.textContent = value;
    } else {
      el.innerText = value;
    }
  }

  function appendText(el, text) {
    if (!el || typeof document === "undefined") {
      return;
    }
    el.appendChild(document.createTextNode(text === undefined || text === null ? "" : String(text)));
  }

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (text !== undefined && text !== null && text !== "") {
      appendText(el, text);
    }
    return el;
  }

  function addListener(target, type, handler, useCapture) {
    if (!target) {
      return;
    }
    if (target.addEventListener) {
      target.addEventListener(type, handler, !!useCapture);
    } else if (target.attachEvent) {
      target.attachEvent("on" + type, handler);
    }
  }

  function preventDefault(event) {
    if (!event) {
      return;
    }
    if (event.preventDefault) {
      event.preventDefault();
    } else {
      event.returnValue = false;
    }
  }

  function stopPropagation(event) {
    if (!event) {
      return;
    }
    if (event.stopPropagation) {
      event.stopPropagation();
    } else {
      event.cancelBubble = true;
    }
  }

  function isSafeHttpUrl(value) {
    var url = trim(value);
    if (!url || !/^https?:\/\//i.test(url)) {
      return false;
    }
    return /^https?:\/\/[^\/\s?#:]+(?::[0-9]{1,5})?(?:[\/?#]|$)/i.test(url);
  }

  function normalizeHttpUrl(value) {
    var url = trim(value);
    if (!url) {
      return "";
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:/i.test(url)) {
      return "";
    }
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }
    return isSafeHttpUrl(url) ? url : "";
  }

  function getHostname(url) {
    var match = String(url || "").match(/^https?:\/\/([^\/\s?#:]+)(?::[0-9]+)?/i);
    return match ? match[1].toLowerCase() : "";
  }

  function getDisplayTitle(url) {
    var host = getHostname(url);
    if (!host) {
      return trim(url);
    }
    return host.replace(/^www\./i, "");
  }

  function isIpv4(value) {
    var match = String(value || "").match(/^([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})(?::[0-9]{1,5})?(?:[\/?#].*)?$/);
    var i;
    var octet;
    if (!match) {
      return false;
    }
    for (i = 1; i <= 4; i += 1) {
      octet = parseInt(match[i], 10);
      if (isNaN(octet) || octet < 0 || octet > 255) {
        return false;
      }
    }
    return true;
  }

  function isLocalhost(value) {
    return /^localhost(?::[0-9]{1,5})?(?:[\/?#].*)?$/i.test(String(value || ""));
  }

  function getSearchEngine(engineId) {
    if (engineId && SEARCH_ENGINES[engineId]) {
      return SEARCH_ENGINES[engineId];
    }
    return SEARCH_ENGINES.google;
  }

  function isLikelyFrameBlocked(url) {
    var host = getHostname(url);
    var i;
    var domain;
    if (!host) {
      return false;
    }
    for (i = 0; i < KNOWN_FRAME_BLOCKERS.length; i += 1) {
      domain = KNOWN_FRAME_BLOCKERS[i];
      if (host === domain || endsWith(host, "." + domain)) {
        return true;
      }
    }
    return false;
  }

  function isSearchUrl(url) {
    var s = String(url || "").toLowerCase();
    return contains(s, "google.com/search?") ||
      contains(s, "duckduckgo.com/?q=") ||
      contains(s, "bing.com/search?");
  }

  function extractDangerousScheme(value) {
    var match = trim(value).match(/^([a-z][a-z0-9+.-]*):/i);
    if (!match) {
      return "";
    }
    var scheme = match[1].toLowerCase();
    if (scheme === "http" || scheme === "https") {
      return "";
    }
    if (scheme === "localhost" || /^[0-9]+$/.test(scheme)) {
      return "";
    }
    if (scheme === "javascript" || scheme === "data" || scheme === "vbscript" ||
        scheme === "file" || scheme === "ftp" || scheme === "blob") {
      return scheme;
    }
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(scheme)) {
      return "";
    }
    return "";
  }

  function parseAddressInput(rawInput, searchEngineId) {
    var raw = trim(rawInput);
    var engine = getSearchEngine(searchEngineId);
    var dangerous;
    var hasSpace;
    var hostPart;

    if (!raw) {
      return {
        type: "empty",
        url: "",
        query: "",
        title: "",
        error: "empty"
      };
    }

    dangerous = extractDangerousScheme(raw);
    if (dangerous) {
      return {
        type: "invalid",
        url: "",
        query: raw,
        title: "",
        error: "blocked_scheme",
        scheme: dangerous
      };
    }

    hasSpace = /\s/.test(raw);

    if (/^https?:\/\//i.test(raw)) {
      if (!hasSpace && isSafeHttpUrl(raw)) {
        return {
          type: "url",
          url: raw,
          query: "",
          title: getDisplayTitle(raw),
          likelyBlocked: isLikelyFrameBlocked(raw)
        };
      }
      return {
        type: "invalid",
        url: "",
        query: raw,
        title: "",
        error: "invalid_url"
      };
    }

    if (!hasSpace) {
      if (isLocalhost(raw) || isIpv4(raw)) {
        var localUrl = "http://" + raw;
        if (isSafeHttpUrl(localUrl)) {
          return {
            type: "url",
            url: localUrl,
            query: "",
            title: getDisplayTitle(localUrl),
            likelyBlocked: false
          };
        }
      }

      hostPart = raw.split(/[\/?#]/)[0].split(":")[0];
      if (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(hostPart)) {
        var tld = hostPart.substring(hostPart.lastIndexOf(".") + 1);
        if (/^[a-z]{2,24}$/i.test(tld) && !endsWith(raw, ".")) {
          var httpsUrl = "https://" + raw;
          if (isSafeHttpUrl(httpsUrl)) {
            return {
              type: "url",
              url: httpsUrl,
              query: "",
              title: getDisplayTitle(httpsUrl),
              likelyBlocked: isLikelyFrameBlocked(httpsUrl)
            };
          }
        }
      }
    }

    return {
      type: "search",
      url: engine.url + encodeURIComponent(raw),
      query: raw,
      engine: engine.id,
      engineLabel: engine.label,
      title: engine.label + ": " + raw.substring(0, 48),
      likelyBlocked: isLikelyFrameBlocked(engine.url)
    };
  }

  function isArabicText(text) {
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(String(text || ""));
  }

  function sanitizeBookmark(item) {
    if (!item || typeof item !== "object") {
      return null;
    }
    var url = normalizeHttpUrl(item.url);
    if (!url) {
      return null;
    }
    return {
      id: trim(item.id) || createId("bm"),
      title: trim(item.title).substring(0, 80) || getDisplayTitle(url),
      url: url,
      createdAt: Number(item.createdAt) || 0
    };
  }

  function isDirectMediaUrl(value) {
    var url = trim(value).split("#")[0].split("?")[0];
    if (!isSafeHttpUrl(url)) {
      return false;
    }
    return /\.(mp4|m4v|webm|ogv|ogg|mp3|m4a|wav|aac|m3u8)$/i.test(url);
  }

  function resolveRelativeUrl(raw, baseUrl) {
    var link = trim(raw).replace(/&amp;/gi, "&");
    if (!link) {
      return "";
    }
    if (/^https?:\/\//i.test(link)) {
      return isSafeHttpUrl(link) ? link : "";
    }
    if (/^\/\//.test(link)) {
      var proto = String(baseUrl || "").match(/^(https?:)/i);
      var full = (proto ? proto[1] : "https:") + link;
      return isSafeHttpUrl(full) ? full : "";
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) {
      return "";
    }
    var originMatch = String(baseUrl || "").match(/^(https?:\/\/[^\/?#]+)([^?#]*)/i);
    if (!originMatch) {
      return "";
    }
    var origin = originMatch[1];
    var basePath = originMatch[2] || "/";
    if (link.charAt(0) === "/") {
      return isSafeHttpUrl(origin + link) ? origin + link : "";
    }
    var dir = basePath.substring(0, basePath.lastIndexOf("/") + 1);
    var combined = origin + dir + link;
    return isSafeHttpUrl(combined) ? combined : "";
  }

  function decodeBasicEntities(text) {
    return String(text || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, "\"")
      .replace(/&#39;/gi, "'")
      .replace(/&#x27;/gi, "'");
  }

  function extractLiteContent(html, baseUrl) {
    var raw = String(html || "");
    var title = "";
    var videos = [];
    var seen = {};
    var textBlocks = [];

    // Extract title
    var titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch && titleMatch[1]) {
      title = trim(decodeBasicEntities(titleMatch[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " "))).substring(0, 100);
    }

    // Collect direct media URLs from src/href attributes and quoted strings BEFORE stripping tags
    function addVideo(rawUrl, labelHint) {
      var resolved = resolveRelativeUrl(rawUrl, baseUrl);
      if (!resolved || seen[resolved] || videos.length >= 25) {
        return;
      }
      seen[resolved] = true;
      var cleanName = labelHint || resolved.split("?")[0].split("/").pop() || getDisplayTitle(resolved);
      cleanName = trim(cleanName).substring(0, 60);
      videos.push({
        url: resolved,
        label: cleanName
      });
    }

    var attrRe = /(?:src|href|data-src|data-video)\s*=\s*["']([^"']+\.(?:mp4|m4v|webm|ogv|ogg|mp3|m4a|wav|m3u8)(?:\?[^"']*)?)["']/gi;
    var match;
    while ((match = attrRe.exec(raw)) !== null) {
      addVideo(match[1], "");
    }

    var quotedRe = /["'](https?:\/\/[^"'\s<>]+\.(?:mp4|m4v|webm|m3u8)(?:\?[^"'\s<>]*)?)["']/gi;
    while ((match = quotedRe.exec(raw)) !== null) {
      addVideo(match[1], "");
    }

    // Strip scripts, styles, comments, SVG, noscript, iframe, head for low-RAM Lite text mode
    var cleaned = raw
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, " ")
      .replace(/<head[\s\S]*?<\/head>/gi, " ")
      .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
      .replace(/<footer[\s\S]*?<\/footer>/gi, " ");

    // Extract clean headings & paragraphs (capped at 25 blocks to keep TV RAM ultra-low)
    var blockRe = /<(h1|h2|h3|p|li)[^>]*>([\s\S]*?)<\/\1>/gi;
    while ((match = blockRe.exec(cleaned)) !== null && textBlocks.length < 25) {
      var tag = match[1].toLowerCase();
      var txt = trim(decodeBasicEntities(match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")));
      if (txt.length >= (tag === "h1" || tag === "h2" ? 3 : 28)) {
        textBlocks.push({
          tag: tag,
          text: txt.substring(0, 420)
        });
      }
    }

    return {
      title: title || getDisplayTitle(baseUrl),
      videos: videos,
      textBlocks: textBlocks
    };
  }

  return {
    SEARCH_ENGINES: SEARCH_ENGINES,
    KNOWN_FRAME_BLOCKERS: KNOWN_FRAME_BLOCKERS,
    trim: trim,
    startsWith: startsWith,
    endsWith: endsWith,
    contains: contains,
    arrayIndexOf: arrayIndexOf,
    isArray: isArray,
    createId: createId,
    padZero: padZero,
    formatTime: formatTime,
    formatClock: formatClock,
    formatTimestamp: formatTimestamp,
    hasClass: hasClass,
    addClass: addClass,
    removeClass: removeClass,
    toggleClass: toggleClass,
    byId: byId,
    clearElement: clearElement,
    setText: setText,
    appendText: appendText,
    makeEl: makeEl,
    addListener: addListener,
    preventDefault: preventDefault,
    stopPropagation: stopPropagation,
    isSafeHttpUrl: isSafeHttpUrl,
    normalizeHttpUrl: normalizeHttpUrl,
    getHostname: getHostname,
    getDisplayTitle: getDisplayTitle,
    isIpv4: isIpv4,
    isLocalhost: isLocalhost,
    getSearchEngine: getSearchEngine,
    isLikelyFrameBlocked: isLikelyFrameBlocked,
    isSearchUrl: isSearchUrl,
    parseAddressInput: parseAddressInput,
    isArabicText: isArabicText,
    sanitizeBookmark: sanitizeBookmark,
    isDirectMediaUrl: isDirectMediaUrl,
    resolveRelativeUrl: resolveRelativeUrl,
    extractLiteContent: extractLiteContent
  };
}));
