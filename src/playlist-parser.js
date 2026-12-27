(function (root, factory) {
  var parser = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = parser;
  } else {
    root.HiBrowserPlaylistParser = parser;
  }
}(this, function () {
  "use strict";

  var MAX_ENTRIES = 200;

  function trim(value) {
    return String(value || "").replace(/^\s+|\s+$/g, "");
  }

  function normalizeHttpUrl(value) {
    var url = trim(value);
    if (!url || !/^https?:\/\//i.test(url) ||
        !/^https?:\/\/[^\/\s?#:]+(?::[0-9]+)?(?:[\/?#]|$)/i.test(url)) {
      return "";
    }
    return url;
  }

  function resolveUrl(value, baseUrl) {
    var path = trim(value);
    var parts;
    var basePath;
    var combined;
    if (!path) {
      return "";
    }
    if (/^https?:\/\//i.test(path)) {
      return normalizeHttpUrl(path);
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(path)) {
      return "";
    }
    if (/^\/\//.test(path)) {
      parts = baseUrl.match(/^(https?:)/i);
      return parts ? normalizeHttpUrl(parts[1] + path) : "";
    }
    parts = baseUrl.match(/^(https?:\/\/[^\/?#]+)([^?#]*)/i);
    if (!parts) {
      return "";
    }
    basePath = parts[2] || "/";
    if (path.charAt(0) === "/") {
      return normalizeHttpUrl(parts[1] + path);
    }
    if (path.charAt(0) === "?") {
      return normalizeHttpUrl(parts[1] + basePath + path);
    }
    combined = basePath.substring(0, basePath.lastIndexOf("/") + 1) + path;
    return normalizeHttpUrl(parts[1] + normalizePath(combined));
  }

  function normalizePath(path) {
    var suffixIndex = path.search(/[?#]/);
    var suffix = suffixIndex < 0 ? "" : path.substring(suffixIndex);
    var pathname = suffixIndex < 0 ? path : path.substring(0, suffixIndex);
    var parts = pathname.split("/");
    var normalized = [];
    for (var i = 0; i < parts.length; i += 1) {
      if (!parts[i] || parts[i] === ".") {
        continue;
      }
      if (parts[i] === "..") {
        if (normalized.length) {
          normalized.pop();
        }
      } else {
        normalized.push(parts[i]);
      }
    }
    return "/" + normalized.join("/") + suffix;
  }

  function entryLabel(title, url) {
    var label = trim(title);
    if (label) {
      return label;
    }
    return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  }

  function addEntry(entries, title, rawUrl, baseUrl, group, logo) {
    var url = resolveUrl(rawUrl, baseUrl);
    var i;
    if (!url || entries.length >= MAX_ENTRIES) {
      return;
    }
    for (i = 0; i < entries.length; i += 1) {
      if (entries[i].url === url) {
        return;
      }
    }
    entries.push({
      title: entryLabel(title, url),
      url: url,
      group: trim(group),
      logo: normalizeHttpUrl(logo)
    });
  }

  function m3uAttribute(line, name) {
    var pattern = new RegExp("(?:^|\\s)" + name + "=[\"']([^\"']*)[\"']", "i");
    var match = line.match(pattern);
    return match ? match[1] : "";
  }

  function parseM3U(text, baseUrl, entries) {
    var lines = text.split(/\r?\n/);
    var title = "";
    var group = "";
    var logo = "";
    var i;
    if (/#EXT-X-(?:TARGETDURATION|MEDIA-SEQUENCE|ENDLIST|STREAM-INF|VERSION)/i.test(text)) {
      addEntry(entries, entryLabel("", baseUrl), baseUrl, baseUrl, "", "");
      return;
    }
    for (i = 0; i < lines.length && entries.length < MAX_ENTRIES; i += 1) {
      var line = trim(lines[i]);
      if (!line) {
        continue;
      }
      if (/^#EXTINF:/i.test(line)) {
        var comma = line.lastIndexOf(",");
        title = comma >= 0 ? trim(line.substring(comma + 1)) : "";
        group = m3uAttribute(line, "group-title");
        logo = m3uAttribute(line, "tvg-logo");
      } else if (line.charAt(0) !== "#") {
        addEntry(entries, title, line, baseUrl, group, logo);
        title = "";
        group = "";
        logo = "";
      }
    }
  }

  function parseJson(text, baseUrl, entries) {
    var root = JSON.parse(text);
    var visited = 0;

    function visit(value, depth, inheritedGroup) {
      var key;
      var url;
      var title;
      var group;
      if (!value || depth > 20 || visited > 10000 || entries.length >= MAX_ENTRIES ||
          typeof value !== "object") {
        return;
      }
      visited += 1;
      if (Object.prototype.toString.call(value) === "[object Array]") {
        for (var i = 0; i < value.length && i < 2000; i += 1) {
          visit(value[i], depth + 1, inheritedGroup);
        }
        return;
      }
      url = value.url || value.src || value.stream || value.href || value.link || "";
      title = value.title || value.name || value.label || "";
      group = typeof value.group === "string" ? value.group :
        (typeof value.category === "string" ? value.category :
          (inheritedGroup || (value.items || value.channels || value.children ?
            (typeof title === "string" ? title : "") : "")));
      if (typeof url === "string") {
        addEntry(entries, typeof title === "string" ? title : "", url, baseUrl, group,
          typeof value.logo === "string" ? value.logo : "");
      }
      for (key in value) {
        if (Object.prototype.hasOwnProperty.call(value, key) &&
            value[key] && typeof value[key] === "object") {
          visit(value[key], depth + 1, group);
        }
      }
    }

    visit(root, 0);
  }

  function childText(node, names) {
    var i;
    for (i = 0; i < names.length; i += 1) {
      var children = node.getElementsByTagName(names[i]);
      if (children.length && (children[0].textContent || children[0].text)) {
        return children[0].textContent || children[0].text;
      }
    }
    return "";
  }

  function parseXml(text, baseUrl, entries, Parser) {
    if (typeof Parser !== "function") {
      throw new Error("XML parsing is not supported by this browser.");
    }
    var xml = new Parser().parseFromString(text, "text/xml");
    var nodes = xml.getElementsByTagName("*");
    var i;
    if (xml.getElementsByTagName("parsererror").length) {
      throw new Error("The XML catalog could not be parsed.");
    }
    for (i = 0; i < nodes.length && entries.length < MAX_ENTRIES; i += 1) {
      var node = nodes[i];
      var url = node.getAttribute("url") || node.getAttribute("href") ||
        node.getAttribute("src") || node.getAttribute("stream") || "";
      var title = node.getAttribute("title") || node.getAttribute("name") ||
        node.getAttribute("label") || "";
      var group = node.getAttribute("group") || node.getAttribute("category") || "";
      var logo = node.getAttribute("logo") || node.getAttribute("image") || "";
      var tag = String(node.nodeName || "").toLowerCase();
      if (!url) {
        url = childText(node, ["url", "href", "src", "stream", "link"]);
      }
      if (!url && /^(url|href|src|stream|link)$/.test(tag)) {
        url = node.textContent || node.text || "";
      }
      if (url) {
        if (!title) {
          title = childText(node, ["title", "name", "label"]);
        }
        if (!group) {
          group = childText(node, ["group", "category"]);
        }
        addEntry(entries, title, url, baseUrl, group, logo);
      }
    }
  }

  function parse(text, baseUrl, Parser) {
    var content = String(text || "").replace(/^\uFEFF/, "").replace(/^\s+/, "");
    var entries = [];
    if (!content) {
      return entries;
    }
    if (/^#EXTM3U/i.test(content)) {
      parseM3U(content, baseUrl, entries);
    } else if (/^[\[{]/.test(content)) {
      parseJson(content, baseUrl, entries);
    } else if (/^</.test(content)) {
      parseXml(content, baseUrl, entries, Parser);
    } else {
      throw new Error("Use an M3U, JSON, or XML/FXML catalog.");
    }
    return entries;
  }

  return {
    MAX_ENTRIES: MAX_ENTRIES,
    parse: parse,
    resolveUrl: resolveUrl,
    normalizeHttpUrl: normalizeHttpUrl
  };
}));
