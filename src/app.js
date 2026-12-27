(function (window, document) {
  "use strict";

  var storage = window.HiBrowserStorage;
  var parser = window.HiBrowserPlaylistParser;
  var state;
  var currentView = "home";
  var viewStack = [];
  var focusByView = {};
  var playlistEntries = [];
  var playlistRequest = null;
  var currentEntry = null;
  var editingSourceId = "";
  var playbackFinished = false;
  var lastProgressSave = 0;
  var browserHistory = [];
  var browserHistoryIndex = -1;
  var browserFrameUrl = "";
  var browserLoadTimer = null;
  var maximumPlaylistCharacters = 1000000;
  var maximumSavedHistory = 100;
  var maximumSavedProgress = 100;

  function byId(id) {
    return document.getElementById(id);
  }

  function trim(value) {
    return String(value || "").replace(/^\s+|\s+$/g, "");
  }

  function normalizeInputUrl(value) {
    var url = trim(value);
    if (!url) {
      return "";
    }
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }
    return parser.normalizeHttpUrl(url);
  }

  function setStatus(message) {
    byId("app-status").textContent = message;
  }

  function setText(element, text) {
    element.textContent = text || "";
  }

  function clearElement(element) {
    element.innerHTML = "";
  }

  function appendText(element, text) {
    element.appendChild(document.createTextNode(text || ""));
  }

  function makeButton(label, className, action) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className || "button button-secondary";
    appendText(button, label);
    button.onclick = action;
    return button;
  }

  function createId(prefix) {
    return prefix + "-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000000);
  }

  function cleanState(value) {
    var data = storage.normalize(value);
    var clean = storage.defaults();
    var i;
    for (i = 0; i < data.sources.length; i += 1) {
      var source = data.sources[i];
      var sourceUrl = source && normalizeInputUrl(source.url);
      if (sourceUrl && trim(source.name)) {
        clean.sources.push({
          id: trim(source.id) || createId("source"),
          name: trim(source.name).substring(0, 80),
          url: sourceUrl,
          type: source.type === "website" ? "website" : "playlist",
          category: trim(source.category).substring(0, 60),
          description: trim(source.description).substring(0, 160)
        });
      }
    }
    for (i = 0; i < data.bookmarks.length; i += 1) {
      var bookmark = data.bookmarks[i];
      var bookmarkUrl = bookmark && normalizeInputUrl(bookmark.url);
      if (bookmarkUrl) {
        clean.bookmarks.push({
          title: trim(bookmark.title) || bookmarkUrl,
          url: bookmarkUrl
        });
      }
    }
    for (i = 0; i < data.history.length; i += 1) {
      var visit = data.history[i];
      var visitUrl = visit && normalizeInputUrl(visit.url);
      if (visitUrl) {
        clean.history.push({
          title: trim(visit.title) || visitUrl,
          url: visitUrl,
          visitedAt: Number(visit.visitedAt) || 0
        });
      }
    }
    clean.history = clean.history.slice(0, maximumSavedHistory);
    clean.favorites = cleanEntries(data.favorites);
    clean.watchHistory = cleanEntries(data.watchHistory);
    clean.progress = cleanProgress(data.progress);
    clean.settings.startup = data.settings.startup;
    clean.settings.subtitles = normalizeInputUrl(data.settings.subtitles) || "";
    if (data.playlists && data.playlists.last && data.playlists.last.entries) {
      var last = data.playlists.last;
      var lastUrl = normalizeInputUrl(last.url);
      if (lastUrl) {
        clean.playlists.last = {
          url: lastUrl,
          title: trim(last.title),
          entries: cleanEntries(last.entries).slice(0, parser.MAX_ENTRIES),
          loadedAt: Number(last.loadedAt) || 0
        };
      }
    }
    return clean;
  }

  function cleanEntries(entries) {
    var clean = [];
    var i;
    if (Object.prototype.toString.call(entries) !== "[object Array]") {
      return clean;
    }
    for (i = 0; i < entries.length && clean.length < 500; i += 1) {
      var entry = entries[i];
      var url = entry && normalizeInputUrl(entry.url);
      if (url) {
        clean.push({
          title: trim(entry.title).substring(0, 160) || url,
          url: url,
          group: trim(entry.group).substring(0, 80),
          logo: ""
        });
      }
    }
    return clean;
  }

  function cleanProgress(progress) {
    var clean = {};
    var key;
    var items = [];
    for (key in progress) {
      if (Object.prototype.hasOwnProperty.call(progress, key) && progress[key] &&
          normalizeInputUrl(progress[key].url || key)) {
        items.push(progress[key]);
      }
    }
    items.sort(function (a, b) { return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0); });
    for (var i = 0; i < items.length && i < maximumSavedProgress; i += 1) {
      var url = normalizeInputUrl(items[i].url);
      clean[url] = {
        url: url,
        title: trim(items[i].title) || url,
        time: Math.max(0, Number(items[i].time) || 0),
        duration: Math.max(0, Number(items[i].duration) || 0),
        updatedAt: Number(items[i].updatedAt) || 0
      };
    }
    return clean;
  }

  function saveState(message) {
    storage.save(state, function (saved) {
      if (!saved) {
        setStatus("Changes could not be saved in this browser.");
      } else if (message) {
        setStatus(message);
      }
    });
  }

  function isVisible(element) {
    return !!(element && element.getBoundingClientRect &&
      (element.getBoundingClientRect().width || element.getBoundingClientRect().height));
  }

  function focusFirstInView() {
    var view = byId("screen-" + currentView);
    if (!view) {
      return;
    }
    var remembered = focusByView[currentView];
    var ancestor = remembered;
    while (ancestor && ancestor !== view) {
      ancestor = ancestor.parentNode;
    }
    if (ancestor === view && isVisible(remembered)) {
      remembered.focus();
      return;
    }
    var elements = view.querySelectorAll("button:not([disabled]), input:not([type=file]), select, a[href]");
    var i;
    for (i = 0; i < elements.length; i += 1) {
      if (isVisible(elements[i])) {
        elements[i].focus();
        return;
      }
    }
  }

  function showView(name, pushHistory) {
    var next = byId("screen-" + name);
    if (!next) {
      return;
    }
    if (name !== currentView && pushHistory !== false) {
      viewStack.push(currentView);
    }
    if (name !== currentView) {
      var previousView = byId("screen-" + currentView);
      var active = document.activeElement;
      var ancestor = active;
      while (ancestor && ancestor !== previousView) {
        ancestor = ancestor.parentNode;
      }
      if (previousView && ancestor === previousView) {
        focusByView[currentView] = active;
      }
    }
    currentView = name;
    var screens = document.querySelectorAll(".screen");
    for (var i = 0; i < screens.length; i += 1) {
      screens[i].className = screens[i].id === "screen-" + name ? "screen" : "screen is-hidden";
    }
    var navButtons = byId("main-nav").querySelectorAll("[data-view]");
    for (i = 0; i < navButtons.length; i += 1) {
      if (navButtons[i].getAttribute("data-view") === name) {
        navButtons[i].setAttribute("aria-current", "page");
      } else {
        navButtons[i].removeAttribute("aria-current");
      }
    }
    renderView(name);
    focusFirstInView();
  }

  function renderView(name) {
    if (name === "home") {
      renderHome();
    } else if (name === "discover") {
      renderSearch();
    } else if (name === "movies") {
      renderCollection("movies");
    } else if (name === "series") {
      renderCollection("series");
    } else if (name === "live") {
      renderLiveChannels();
    } else if (name === "iptv") {
      renderPlaylist();
    } else if (name === "sources") {
      renderSources();
    } else if (name === "favorites") {
      renderFavorites();
    }
  }

  function makeMediaCard(parent, title, detail, action, actionLabel, secondaryAction, secondaryLabel) {
    var card = document.createElement("div");
    var titleNode = document.createElement("span");
    var detailNode = document.createElement("span");
    card.className = "media-card";
    titleNode.className = "card-title";
    detailNode.className = "card-detail";
    appendText(titleNode, title);
    appendText(detailNode, detail);
    card.appendChild(titleNode);
    card.appendChild(detailNode);
    if (action) {
      card.appendChild(makeButton(actionLabel || "Preview", "button button-primary", action));
    }
    if (secondaryAction) {
      card.appendChild(makeButton(secondaryLabel || "Remove", "button button-secondary", secondaryAction));
    }
    parent.appendChild(card);
    return card;
  }

  function renderHome() {
    var recent = byId("recent-list");
    var recentEmpty = byId("recent-empty");
    var continueList = byId("continue-list");
    var continueEmpty = byId("continue-empty");
    clearElement(recent);
    clearElement(continueList);
    recentEmpty.style.display = state.history.length ? "none" : "block";
    continueEmpty.style.display = Object.keys(state.progress).length ? "none" : "block";
    for (var i = 0; i < state.history.length && i < 8; i += 1) {
      (function (visit) {
        makeMediaCard(recent, visit.title, visit.url, function () {
          openBrowser(visit.url, true);
          showView("browser");
        }, "Preview");
      }(state.history[i]));
    }
    var progressItems = [];
    for (var key in state.progress) {
      if (Object.prototype.hasOwnProperty.call(state.progress, key)) {
        progressItems.push(state.progress[key]);
      }
    }
    progressItems.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    for (i = 0; i < progressItems.length && i < 8; i += 1) {
      (function (entry) {
        makeMediaCard(continueList, entry.title, formatTime(entry.time) + " watched", function () {
          selectStream(entry);
          showView("iptv");
        }, "Resume");
      }(progressItems[i]));
    }
  }

  function addHistory(url) {
    var title = url.replace(/^https?:\/\//i, "").split("/")[0];
    var next = [];
    for (var i = 0; i < state.history.length; i += 1) {
      if (state.history[i].url !== url) {
        next.push(state.history[i]);
      }
    }
    next.unshift({ title: title, url: url, visitedAt: new Date().getTime() });
    state.history = next.slice(0, maximumSavedHistory);
    saveState();
    renderHome();
  }

  function openBrowser(url, record) {
    var safeUrl = normalizeInputUrl(url);
    if (!safeUrl) {
      setText(byId("browser-status"), "Enter a valid HTTP or HTTPS address.");
      return;
    }
    byId("browser-url").value = safeUrl;
    loadBrowserFrame(safeUrl);
    if (record !== false) {
      browserHistory = browserHistory.slice(0, browserHistoryIndex + 1);
      browserHistory.push(safeUrl);
      browserHistoryIndex = browserHistory.length - 1;
      addHistory(safeUrl);
    }
    showView("browser");
  }

  function loadBrowserFrame(url) {
    browserFrameUrl = url;
    if (browserLoadTimer) {
      window.clearTimeout(browserLoadTimer);
      browserLoadTimer = null;
    }
    setText(byId("browser-status"), "Loading inside HiBrowser's embedded view. The site may refuse to be framed.");
    byId("browser-frame").src = url;
    browserLoadTimer = window.setTimeout(function () {
      if (browserFrameUrl === url) {
        browserLoadTimer = null;
        setText(byId("browser-status"), "No frame load response yet. The page may be slow or block embedding; this app cannot hand it to another browser.");
      }
    }, 20000);
  }

  function addBookmark(url) {
    var safeUrl = normalizeInputUrl(url);
    if (!safeUrl) {
      setText(byId("browser-status"), "Enter a valid HTTP or HTTPS address before bookmarking.");
      return;
    }
    for (var i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].url === safeUrl) {
        setStatus("That website is already bookmarked.");
        return;
      }
    }
    state.bookmarks.unshift({
      title: safeUrl.replace(/^https?:\/\//i, "").split("/")[0],
      url: safeUrl
    });
    state.bookmarks = state.bookmarks.slice(0, 200);
    saveState("Bookmark saved.");
    renderFavorites();
  }

  function removeBookmark(url) {
    state.bookmarks = state.bookmarks.filter(function (item) { return item.url !== url; });
    saveState("Bookmark removed.");
    renderFavorites();
  }

  function bindBrowser() {
    byId("browser-form").onsubmit = function (event) {
      if (event && event.preventDefault) {
        event.preventDefault();
      }
      openBrowser(byId("browser-url").value, true);
      return false;
    };
    byId("browser-back").onclick = function () {
      try {
        byId("browser-frame").contentWindow.history.back();
      } catch (error) {
        if (browserHistoryIndex > 0) {
          browserHistoryIndex -= 1;
          openBrowser(browserHistory[browserHistoryIndex], false);
        }
      }
    };
    byId("browser-forward").onclick = function () {
      try {
        byId("browser-frame").contentWindow.history.forward();
      } catch (error) {
        if (browserHistoryIndex < browserHistory.length - 1) {
          browserHistoryIndex += 1;
          openBrowser(browserHistory[browserHistoryIndex], false);
        }
      }
    };
    byId("browser-reload").onclick = function () {
      var url = normalizeInputUrl(byId("browser-url").value);
      if (!url) {
        setText(byId("browser-status"), "No page to reload.");
        return;
      }
      loadBrowserFrame(url);
    };
    byId("bookmark-current").onclick = function () {
      addBookmark(byId("browser-url").value);
    };
    byId("browser-frame").onload = function () {
      if (browserLoadTimer) {
        window.clearTimeout(browserLoadTimer);
        browserLoadTimer = null;
      }
      setText(byId("browser-status"), "Embedded frame responded. If it is blank or shows an error, the site may deny embedding; no external-browser handoff is available.");
    };
    byId("browser-frame").onerror = function () {
      if (browserLoadTimer) {
        window.clearTimeout(browserLoadTimer);
        browserLoadTimer = null;
      }
      setText(byId("browser-status"), "The embedded page could not be loaded. Check the URL or connection; this app cannot open it in another browser.");
    };
  }

  function renderSources() {
    var list = byId("source-list");
    clearElement(list);
    byId("source-empty").style.display = state.sources.length ? "none" : "block";
    for (var i = 0; i < state.sources.length; i += 1) {
      (function (source) {
        var card = document.createElement("div");
        var title = document.createElement("span");
        var detail = document.createElement("span");
        card.className = "media-card";
        title.className = "card-title";
        detail.className = "card-detail";
        appendText(title, source.name);
        appendText(detail, (source.category ? source.category + " · " : "") + source.url +
          (source.description ? " · " + source.description : ""));
        card.appendChild(title);
        card.appendChild(detail);
        card.appendChild(makeButton(source.type === "website" ? "Preview site" : "Load list",
          "button button-primary", function () {
            if (source.type === "website") {
              openBrowser(source.url, true);
            } else {
              byId("playlist-url").value = source.url;
              showView("iptv");
              loadPlaylistUrl(source.url, source.name);
            }
          }));
        card.appendChild(makeButton("Edit", "button button-secondary", function () {
          editingSourceId = source.id;
          byId("source-edit-id").value = source.id;
          byId("source-name").value = source.name;
          byId("source-url").value = source.url;
          byId("source-type").value = source.type;
          byId("source-category").value = source.category;
          byId("source-description").value = source.description;
          byId("source-save").textContent = "Update source";
          byId("source-cancel-edit").style.display = "inline-block";
          byId("source-name").focus();
        }));
        card.appendChild(makeButton("Remove", "button button-secondary", function () {
          if (window.confirm("Remove " + source.name + " from My Sources?")) {
            state.sources = state.sources.filter(function (item) { return item.id !== source.id; });
            if (editingSourceId === source.id) {
              resetSourceForm();
            }
            saveState("Source removed.");
            renderSources();
          }
        }));
        list.appendChild(card);
      }(state.sources[i]));
    }
    renderHomeSources();
  }

  function renderHomeSources() {
    var list = byId("home-sources");
    if (!list) {
      return;
    }
    clearElement(list);
    for (var i = 0; i < state.sources.length && i < 6; i += 1) {
      (function (source) {
        makeMediaCard(list, source.name, source.url, function () {
          if (source.type === "website") {
            openBrowser(source.url, true);
          } else {
            byId("playlist-url").value = source.url;
            showView("iptv");
            loadPlaylistUrl(source.url, source.name);
          }
        }, source.type === "website" ? "Preview" : "Load");
      }(state.sources[i]));
    }
    byId("home-sources-empty").style.display = state.sources.length ? "none" : "block";
  }

  function bindSourceForm() {
    byId("source-form").onsubmit = function (event) {
      if (event && event.preventDefault) {
        event.preventDefault();
      }
      var name = trim(byId("source-name").value);
      var url = normalizeInputUrl(byId("source-url").value);
      if (!name || !url) {
        setStatus("Enter a source name and a valid HTTP(S) URL.");
        return false;
      }
      var sourceId = byId("source-edit-id").value;
      var duplicate = false;
      for (var i = 0; i < state.sources.length; i += 1) {
        if (state.sources[i].url === url && state.sources[i].id !== sourceId) {
          duplicate = true;
          break;
        }
      }
      if (duplicate) {
        setStatus("That source URL is already saved.");
        return false;
      }
      if (!sourceId && state.sources.length >= 50) {
        setStatus("Source limit reached (50). Remove a source before adding another.");
        return false;
      }
      var nextSource = {
        id: sourceId || createId("source"),
        name: name.substring(0, 80),
        url: url,
        type: byId("source-type").value === "website" ? "website" : "playlist",
        category: trim(byId("source-category").value).substring(0, 60),
        description: trim(byId("source-description").value).substring(0, 160)
      };
      if (sourceId) {
        for (i = 0; i < state.sources.length; i += 1) {
          if (state.sources[i].id === sourceId) {
            state.sources[i] = nextSource;
            break;
          }
        }
      } else {
        state.sources.unshift(nextSource);
      }
      resetSourceForm();
      saveState(sourceId ? "Source updated." : "Source added.");
      renderSources();
      return false;
    };
    byId("source-cancel-edit").onclick = resetSourceForm;
  }

  function resetSourceForm() {
    editingSourceId = "";
    byId("source-edit-id").value = "";
    byId("source-form").reset();
    byId("source-save").textContent = "Add source";
    byId("source-cancel-edit").style.display = "none";
  }

  function setPlaylistStatus(message) {
    setText(byId("playlist-status"), message);
  }

  function loadPlaylistUrl(url, title) {
    var safeUrl = normalizeInputUrl(url);
    if (!safeUrl) {
      setPlaylistStatus("Enter a valid HTTP(S) playlist URL.");
      return;
    }
    if (playlistRequest && playlistRequest.readyState !== 4) {
      playlistRequest.abort();
    }
    playlistEntries = [];
    renderPlaylist();
    setPlaylistStatus("Loading playlist. The source must allow browser access (CORS).");
    if (typeof XMLHttpRequest !== "function") {
      setPlaylistStatus("This browser does not support playlist requests.");
      return;
    }
    var request = new XMLHttpRequest();
    var tooLarge = false;
    playlistRequest = request;
    try {
      request.open("GET", safeUrl, true);
      request.onprogress = function (event) {
        if (request === playlistRequest && event && event.loaded > maximumPlaylistCharacters) {
          tooLarge = true;
          request.abort();
        }
      };
      request.onreadystatechange = function () {
        if (request !== playlistRequest || request.readyState !== 4) {
          return;
        }
        if (tooLarge || (request.responseText && request.responseText.length > maximumPlaylistCharacters)) {
          setPlaylistStatus("Playlist is over 1 MB. Use a smaller list to protect TV memory.");
          return;
        }
        if (request.status < 200 || request.status >= 300) {
          setPlaylistStatus("Could not read the playlist. The host may block browser access (CORS); HiBrowser does not proxy content.");
          return;
        }
        parsePlaylistText(request.responseText || "", safeUrl, title || safeUrl);
      };
      request.onerror = function () {
        if (request === playlistRequest) {
          setPlaylistStatus("Network or CORS error. This source cannot be read from the TV browser.");
        }
      };
      request.onabort = function () {
        if (request === playlistRequest && tooLarge) {
          setPlaylistStatus("Playlist is over 1 MB. Use a smaller list to protect TV memory.");
        }
      };
      request.send(null);
    } catch (error) {
      setPlaylistStatus("Playlist request failed: " + (error.message || "unsupported address"));
    }
  }

  function parsePlaylistText(text, baseUrl, title) {
    try {
      playlistEntries = parser.parse(text, baseUrl, window.DOMParser);
      renderPlaylist();
      if (!playlistEntries.length) {
        setPlaylistStatus("No playable links found. This catalog may use an unsupported schema.");
        return;
      }
      if (baseUrl) {
        state.playlists.last = {
          url: baseUrl,
          title: title,
          entries: playlistEntries.slice(0, parser.MAX_ENTRIES),
          loadedAt: new Date().getTime()
        };
        saveState();
      }
      setPlaylistStatus("Loaded " + playlistEntries.length + " entries. The display is capped at " + parser.MAX_ENTRIES + " to limit memory use.");
    } catch (error) {
      setPlaylistStatus(error.message || "The playlist format could not be read.");
    }
  }

  function loadPlaylistFile(file) {
    if (!file) {
      return;
    }
    if (file.size && file.size > maximumPlaylistCharacters) {
      setPlaylistStatus("Playlist file is over 1 MB. Choose a smaller file to protect TV memory.");
      return;
    }
    if (typeof FileReader !== "function") {
      setPlaylistStatus("Local file reading is not available in this TV browser.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      parsePlaylistText(String(reader.result || ""), "", file.name || "Local playlist");
      showView("iptv");
    };
    reader.onerror = function () {
      setPlaylistStatus("The selected playlist file could not be read.");
    };
    reader.readAsText(file);
  }

  function buildGroups(entries, select) {
    var groups = [];
    var i;
    for (i = 0; i < entries.length; i += 1) {
      if (entries[i].group && groups.indexOf(entries[i].group) < 0) {
        groups.push(entries[i].group);
      }
    }
    groups.sort();
    var oldValue = select.value;
    clearElement(select);
    var allOption = document.createElement("option");
    allOption.value = "";
    appendText(allOption, "All groups");
    select.appendChild(allOption);
    for (i = 0; i < groups.length; i += 1) {
      var option = document.createElement("option");
      option.value = groups[i];
      appendText(option, groups[i]);
      select.appendChild(option);
    }
    select.value = oldValue;
  }

  function entryIsFavorite(entry) {
    for (var i = 0; i < state.favorites.length; i += 1) {
      if (state.favorites[i].url === entry.url) {
        return true;
      }
    }
    return false;
  }

  function toggleFavorite(entry) {
    var existing = -1;
    for (var i = 0; i < state.favorites.length; i += 1) {
      if (state.favorites[i].url === entry.url) {
        existing = i;
        break;
      }
    }
    if (existing >= 0) {
      state.favorites.splice(existing, 1);
      setStatus("Removed from favorites.");
    } else {
      state.favorites.unshift({
        title: entry.title,
        url: entry.url,
        group: entry.group || ""
      });
      state.favorites = state.favorites.slice(0, 500);
      setStatus("Added to favorites.");
    }
    updateFavoriteButton();
    saveState();
    renderFavorites();
    renderPlaylist();
  }

  function renderPlaylist() {
    if (!byId("playlist-items")) {
      return;
    }
    var list = byId("playlist-items");
    var groupSelect = byId("playlist-group");
    var query = trim(byId("playlist-search").value).toLowerCase();
    var group = groupSelect.value;
    clearElement(list);
    buildGroups(playlistEntries, groupSelect);
    group = groupSelect.value;
    var shown = 0;
    for (var i = 0; i < playlistEntries.length; i += 1) {
      (function (entry) {
        if (group && entry.group !== group) {
          return;
        }
        var terms = (entry.title + " " + entry.group + " " + entry.url).toLowerCase();
        if (query && terms.indexOf(query) < 0) {
          return;
        }
        var button = document.createElement("button");
        var title = document.createElement("span");
        var meta = document.createElement("span");
        button.type = "button";
        button.className = "channel-item";
        button.setAttribute("aria-pressed", currentEntry && currentEntry.url === entry.url ? "true" : "false");
        title.className = "channel-name";
        meta.className = "channel-meta";
        appendText(title, (entryIsFavorite(entry) ? "★ " : "") + entry.title);
        appendText(meta, (entry.group ? entry.group + " · " : "") + entry.url);
        button.appendChild(title);
        button.appendChild(meta);
        button.onclick = function () { selectStream(entry); };
        list.appendChild(button);
        shown += 1;
      }(playlistEntries[i]));
    }
    byId("playlist-empty").style.display = shown ? "none" : "block";
    if (playlistEntries.length && shown === 0) {
      setPlaylistStatus("No entries match this filter.");
    }
    renderLiveChannels();
    renderCollection("movies");
    renderCollection("series");
  }

  function renderLiveChannels() {
    var list = byId("live-list");
    if (!list) {
      return;
    }
    var groupSelect = byId("live-group");
    var query = trim(byId("live-search").value).toLowerCase();
    var group = groupSelect.value;
    clearElement(list);
    buildGroups(playlistEntries, groupSelect);
    group = groupSelect.value;
    var shown = 0;
    for (var i = 0; i < playlistEntries.length; i += 1) {
      (function (entry) {
        if (isMovieEntry(entry) || isSeriesEntry(entry) ||
            (group && entry.group !== group) ||
            (query && (entry.title + " " + entry.group).toLowerCase().indexOf(query) < 0)) {
          return;
        }
        var button = document.createElement("button");
        button.type = "button";
        button.className = "media-card";
        var title = document.createElement("span");
        var detail = document.createElement("span");
        title.className = "card-title";
        detail.className = "card-detail";
        appendText(title, entry.title);
        appendText(detail, entry.group || entry.url);
        button.appendChild(title);
        button.appendChild(detail);
        button.onclick = function () { selectStream(entry); showView("iptv"); };
        list.appendChild(button);
        shown += 1;
      }(playlistEntries[i]));
    }
    byId("live-empty").style.display = shown ? "none" : "block";
  }

  function isMovieEntry(entry) {
    return /movie|film|cinema|فيلم|أفلام/i.test(entry.group + " " + entry.title);
  }

  function isSeriesEntry(entry) {
    return /series|season|episode|show|مسلسل|حلقة/i.test(entry.group + " " + entry.title);
  }

  function renderCollection(kind) {
    var list = byId(kind + "-list");
    if (!list) {
      return;
    }
    var empty = byId(kind + "-empty");
    clearElement(list);
    var shown = 0;
    for (var i = 0; i < playlistEntries.length; i += 1) {
      var entry = playlistEntries[i];
      if ((kind === "movies" && !isMovieEntry(entry)) ||
          (kind === "series" && !isSeriesEntry(entry))) {
        continue;
      }
      makeMediaCard(list, entry.title, entry.group || entry.url, function (selected) {
        return function () { selectStream(selected); showView("iptv"); };
      }(entry), "Play");
      shown += 1;
    }
    empty.style.display = shown ? "none" : "block";
  }

  function selectStream(entry) {
    var url = normalizeInputUrl(entry && entry.url);
    if (!url) {
      setText(byId("player-status"), "This playlist entry is not a valid HTTP(S) stream.");
      return;
    }
    var video = byId("media-player");
    if (currentEntry && !video.paused) {
      saveProgress();
    }
    video.pause();
    currentEntry = {
      title: trim(entry.title) || url,
      url: url,
      group: trim(entry.group)
    };
    playbackFinished = false;
    byId("now-playing-title").textContent = currentEntry.title;
    video.style.display = "block";
    video.src = url;
    video.load();
    updateFavoriteButton();
    setText(byId("player-status"), "Stream selected. Press Play; formats and DRM depend on the TV browser.");
    if (video.focus) {
      video.focus();
    }
    var previous = state.progress[url];
    if (previous && previous.time > 0) {
      setText(byId("player-status"), "Saved position " + formatTime(previous.time) + " will resume when metadata loads.");
    }
  }

  function updateFavoriteButton() {
    var button = byId("favorite-current");
    if (!currentEntry) {
      button.textContent = "☆";
      button.setAttribute("aria-label", "No current stream to favorite");
      return;
    }
    button.textContent = entryIsFavorite(currentEntry) ? "★" : "☆";
    button.setAttribute("aria-label", entryIsFavorite(currentEntry) ?
      "Remove current stream from favorites" : "Add current stream to favorites");
  }

  function formatTime(seconds) {
    var value = Math.max(0, Math.floor(Number(seconds) || 0));
    var minutes = Math.floor(value / 60);
    var remainder = value % 60;
    return minutes + ":" + (remainder < 10 ? "0" : "") + remainder;
  }

  function bindPlayer() {
    var video = byId("media-player");
    video.onerror = function () {
      setText(byId("player-status"), "Playback failed. The format, codec, network, or DRM policy may not be supported by VIDAA.");
    };
    video.onplay = function () {
      playbackFinished = false;
    };
    video.onpause = function () {
      if (!playbackFinished) {
        saveProgress();
      }
    };
    video.onloadedmetadata = function () {
      var saved = currentEntry && state.progress[currentEntry.url];
      if (saved && saved.time > 10 && (!video.duration || saved.time < video.duration - 15)) {
        try {
          video.currentTime = saved.time;
          setText(byId("player-status"), "Resumed at " + formatTime(saved.time) + ".");
        } catch (error) {
          setText(byId("player-status"), "Video ready. Press Play; this browser could not restore the saved position.");
        }
      } else {
        setText(byId("player-status"), "Video ready. Press Play to start; playback is not automatic.");
      }
      updateProgress();
    };
    video.ontimeupdate = function () {
      updateProgress();
      var now = new Date().getTime();
      if (currentEntry && now - lastProgressSave > 15000) {
        saveProgress();
        lastProgressSave = now;
      }
    };
    video.onended = function () {
      playbackFinished = true;
      if (currentEntry) {
        delete state.progress[currentEntry.url];
        state.watchHistory = state.watchHistory || [];
        state.watchHistory.unshift(currentEntry);
        state.watchHistory = state.watchHistory.slice(0, 100);
        saveState();
      }
      updateProgress();
    };
    byId("favorite-current").onclick = function () {
      if (currentEntry) {
        toggleFavorite(currentEntry);
      }
    };
    byId("play-pause").onclick = function () {
      if (video.paused) {
        try {
          var result = video.play();
          if (result && result.catch) {
            result.catch(function () {
              setText(byId("player-status"), "Playback did not start. Press Play on the TV video controls.");
            });
          }
        } catch (error) {
          setText(byId("player-status"), "Playback could not start in this TV browser.");
        }
      } else {
        video.pause();
      }
    };
    byId("seek-back").onclick = function () { seek(-10); };
    byId("seek-forward").onclick = function () { seek(10); };
    byId("volume-down").onclick = function () {
      video.volume = Math.max(0, video.volume - 0.1);
      setText(byId("player-status"), "Volume " + Math.round(video.volume * 100) + "%.");
    };
    byId("volume-up").onclick = function () {
      video.volume = Math.min(1, video.volume + 0.1);
      setText(byId("player-status"), "Volume " + Math.round(video.volume * 100) + "%.");
    };
    byId("mute-toggle").onclick = function () {
      video.muted = !video.muted;
      byId("mute-toggle").textContent = video.muted ? "Unmute" : "Mute";
    };
    byId("fullscreen-toggle").onclick = function () {
      var player = video;
      var request = player.requestFullscreen || player.webkitRequestFullscreen ||
        player.webkitEnterFullscreen;
      if (request) {
        request.call(player);
      } else {
        setText(byId("player-status"), "Fullscreen is not supported by this browser.");
      }
    };
    byId("subtitle-form").onsubmit = function (event) {
      if (event && event.preventDefault) {
        event.preventDefault();
      }
      var url = normalizeInputUrl(byId("subtitle-url").value);
      if (!url) {
        setText(byId("player-status"), "Enter a valid HTTP(S) WebVTT subtitle URL.");
        return false;
      }
      var oldTracks = video.getElementsByTagName("track");
      while (oldTracks.length) {
        video.removeChild(oldTracks[0]);
      }
      var track = document.createElement("track");
      track.kind = "subtitles";
      track.label = "Subtitles";
      track.srclang = "en";
      track.src = url;
      track.default = true;
      video.appendChild(track);
      setText(byId("player-status"), "Subtitle track added. Playback and cross-origin subtitle access depend on VIDAA.");
      return false;
    };
  }

  function seek(delta) {
    var video = byId("media-player");
    if (!isFinite(video.duration) || !video.duration) {
      setText(byId("player-status"), "The stream is not seekable yet.");
      return;
    }
    try {
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    } catch (error) {
      setText(byId("player-status"), "This stream does not support seeking.");
    }
  }

  function updateProgress() {
    var video = byId("media-player");
    var progress = byId("playback-progress");
    var duration = Number(video.duration);
    var current = Number(video.currentTime) || 0;
    if (isFinite(duration) && duration > 0) {
      progress.max = duration;
      progress.value = Math.min(current, duration);
      byId("playback-time").textContent = formatTime(current) + " / " + formatTime(duration);
    } else {
      progress.max = 1;
      progress.value = 0;
      byId("playback-time").textContent = formatTime(current) + " / LIVE";
    }
  }

  function saveProgress() {
    if (!currentEntry) {
      return;
    }
    var video = byId("media-player");
    if (!video.currentTime) {
      return;
    }
    state.progress[currentEntry.url] = {
      url: currentEntry.url,
      title: currentEntry.title,
      time: video.currentTime,
      duration: isFinite(video.duration) ? video.duration : 0,
      updatedAt: new Date().getTime()
    };
    var keys = Object.keys(state.progress);
    if (keys.length > maximumSavedProgress) {
      var oldest = keys[0];
      for (var i = 1; i < keys.length; i += 1) {
        if (state.progress[keys[i]].updatedAt < state.progress[oldest].updatedAt) {
          oldest = keys[i];
        }
      }
      delete state.progress[oldest];
    }
    saveState();
    renderHome();
  }

  function renderSearch() {
    var query = trim(byId("search-input").value).toLowerCase();
    var results = byId("search-results");
    clearElement(results);
    if (!query) {
      byId("search-empty").style.display = "block";
      return;
    }
    var count = 0;
    function addIfMatched(title, detail, action, type) {
      if ((title + " " + detail).toLowerCase().indexOf(query) < 0) {
        return;
      }
      makeMediaCard(results, title, detail, action, type);
      count += 1;
    }
    for (var i = 0; i < state.sources.length; i += 1) {
      (function (source) {
        addIfMatched(source.name, source.url, function () {
          if (source.type === "website") {
            openBrowser(source.url, true);
          } else {
            byId("playlist-url").value = source.url;
            loadPlaylistUrl(source.url, source.name);
          }
        }, source.type === "website" ? "Preview" : "Load");
      }(state.sources[i]));
    }
    for (i = 0; i < state.bookmarks.length; i += 1) {
      (function (bookmark) {
        addIfMatched(bookmark.title, bookmark.url, function () { openBrowser(bookmark.url, true); }, "Preview");
      }(state.bookmarks[i]));
    }
    for (i = 0; i < state.favorites.length; i += 1) {
      (function (entry) {
        addIfMatched(entry.title, entry.group + " " + entry.url, function () {
          selectStream(entry);
          showView("iptv");
        }, "Play");
      }(state.favorites[i]));
    }
    for (i = 0; i < state.history.length; i += 1) {
      (function (visit) {
        addIfMatched(visit.title, visit.url, function () {
          openBrowser(visit.url, true);
        }, "Preview");
      }(state.history[i]));
    }
    for (i = 0; i < state.watchHistory.length; i += 1) {
      (function (entry) {
        addIfMatched(entry.title, entry.group + " " + entry.url, function () {
          selectStream(entry);
          showView("iptv");
        }, "Play");
      }(state.watchHistory[i]));
    }
    for (i = 0; i < playlistEntries.length; i += 1) {
      (function (entry) {
        addIfMatched(entry.title, entry.group + " " + entry.url, function () {
          selectStream(entry);
          showView("iptv");
        }, "Play");
      }(playlistEntries[i]));
    }
    byId("search-empty").style.display = count ? "none" : "block";
    if (!count) {
      setText(byId("search-empty"), "No saved sources or loaded playlist entries match this search.");
    }
  }

  function bindSearch() {
    var rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
    var keyboard = byId("tv-keyboard");
    for (var i = 0; i < rows.length; i += 1) {
      var row = document.createElement("div");
      row.className = "keyboard-row";
      for (var j = 0; j < rows[i].length; j += 1) {
        (function (letter) {
          row.appendChild(makeButton(letter, "keyboard-key", function () {
            byId("search-input").value += letter;
            renderSearch();
          }));
        }(rows[i].charAt(j)));
      }
      keyboard.appendChild(row);
    }
    var actions = document.createElement("div");
    actions.className = "keyboard-row";
    actions.appendChild(makeButton("Space", "keyboard-key", function () {
      byId("search-input").value += " ";
      renderSearch();
    }));
    actions.appendChild(makeButton("⌫", "keyboard-key", function () {
      var input = byId("search-input");
      input.value = input.value.substring(0, input.value.length - 1);
      renderSearch();
    }));
    actions.appendChild(makeButton("Clear", "keyboard-key", function () {
      byId("search-input").value = "";
      renderSearch();
    }));
    keyboard.appendChild(actions);
    byId("search-form").onsubmit = function (event) {
      if (event && event.preventDefault) {
        event.preventDefault();
      }
      renderSearch();
      return false;
    };
    byId("search-input").oninput = renderSearch;
    byId("search-web").onclick = function () {
      var query = trim(byId("search-input").value);
      if (query) {
        openBrowser("https://duckduckgo.com/?q=" + encodeURIComponent(query), true);
      }
    };
  }

  function renderFavorites() {
    var list = byId("favorite-list");
    var bookmarks = byId("bookmark-list");
    clearElement(list);
    clearElement(bookmarks);
    byId("favorite-empty").style.display = state.favorites.length ? "none" : "block";
    byId("bookmark-empty").style.display = state.bookmarks.length ? "none" : "block";
    for (var i = 0; i < state.favorites.length; i += 1) {
      (function (entry) {
        makeMediaCard(list, entry.title, (entry.group ? entry.group + " · " : "") + entry.url,
          function () { selectStream(entry); showView("iptv"); }, "Play",
          function () { toggleFavorite(entry); }, "Remove");
      }(state.favorites[i]));
    }
    for (i = 0; i < state.bookmarks.length; i += 1) {
      (function (bookmark) {
        makeMediaCard(bookmarks, bookmark.title, bookmark.url,
          function () { openBrowser(bookmark.url, true); }, "Preview",
          function () { removeBookmark(bookmark.url); }, "Remove");
      }(state.bookmarks[i]));
    }
  }

  function addOnScreenKeyboard() {
    bindSearch();
  }

  function exportSettings() {
    var output = byId("export-output");
    var json = JSON.stringify(state, null, 2);
    output.value = json;
    try {
      var blob = new Blob([json], { type: "application/json" });
      if (window.navigator.msSaveOrOpenBlob) {
        window.navigator.msSaveOrOpenBlob(blob, "hibrowser-settings.json");
        setStatus("Configuration exported.");
        return;
      }
      if (window.URL && window.URL.createObjectURL) {
        var link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.download = "hibrowser-settings.json";
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () { window.URL.revokeObjectURL(link.href); }, 1000);
        setStatus("Configuration prepared for download.");
        return;
      }
    } catch (error) {
      setStatus("Export text is ready below; this browser does not support file downloads.");
      return;
    }
    setStatus("Export text is ready below; this browser does not support file downloads.");
  }

  function importSettings(file) {
    if (!file || typeof FileReader !== "function") {
      setStatus("Configuration file reading is not supported here.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        state = cleanState(JSON.parse(String(reader.result || "")));
        saveState("Configuration imported.");
        renderAll();
      } catch (error) {
        setStatus("This file is not a valid HiBrowser JSON configuration.");
      }
    };
    reader.onerror = function () { setStatus("The configuration file could not be read."); };
    reader.readAsText(file);
  }

  function renderAll() {
    renderHome();
    renderSources();
    renderFavorites();
    renderPlaylist();
    renderSearch();
    renderLiveChannels();
    renderCollection("movies");
    renderCollection("series");
  }

  function bindSettings() {
    byId("startup-screen").onchange = function () {
      state.settings.startup = byId("startup-screen").value;
      saveState("Startup screen saved.");
    };
    byId("export-data").onclick = exportSettings;
    byId("choose-import-file").onclick = function () {
      if (byId("import-data").click) {
        byId("import-data").click();
      } else {
        setStatus("The TV browser does not support opening a configuration file picker.");
      }
    };
    byId("import-data").onchange = function () {
      if (this.files && this.files.length) {
        importSettings(this.files[0]);
      }
      this.value = "";
    };
    byId("clear-history").onclick = function () {
      if (window.confirm("Clear recently visited websites?")) {
        state.history = [];
        saveState("Browsing history cleared.");
        renderHome();
      }
    };
    byId("reset-app").onclick = function () {
      if (window.confirm("Clear all HiBrowser sources, bookmarks, playlists, favorites, and settings?")) {
        storage.clear(function () {
          state = storage.defaults();
          playlistEntries = [];
          currentEntry = null;
          playbackFinished = true;
          clearElement(byId("playlist-items"));
          var video = byId("media-player");
          video.pause();
          video.removeAttribute("src");
          video.load();
          video.style.display = "none";
          renderAll();
          showView("home");
          setStatus("HiBrowser data reset.");
        });
      }
    };
  }

  function bindPlaylist() {
    byId("playlist-form").onsubmit = function (event) {
      if (event && event.preventDefault) {
        event.preventDefault();
      }
      loadPlaylistUrl(byId("playlist-url").value, byId("playlist-url").value);
      return false;
    };
    byId("playlist-file").onchange = function () {
      if (this.files && this.files.length) {
        loadPlaylistFile(this.files[0]);
      }
      this.value = "";
    };
    byId("choose-playlist-file").onclick = function () {
      if (byId("playlist-file").click) {
        byId("playlist-file").click();
      } else {
        setPlaylistStatus("The TV browser does not support opening a playlist file picker.");
      }
    };
    byId("playlist-group").onchange = renderPlaylist;
    byId("playlist-search").oninput = renderPlaylist;
    byId("live-group").onchange = renderLiveChannels;
    byId("live-search").oninput = renderLiveChannels;
  }

  function bindRemote() {
    document.onkeydown = function (event) {
      event = event || window.event;
      var key = event.keyCode || event.which;
      var active = document.activeElement;
      if (key === 8 && active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
        return;
      }
      if (key === 461 || key === 10009 || key === 27 || key === 8) {
        if (currentView !== "home") {
          if (viewStack.length) {
            showView(viewStack.pop(), false);
          } else {
            showView("home", false);
          }
          if (event.preventDefault) {
            event.preventDefault();
          }
        }
        return;
      }
      if (key !== 37 && key !== 38 && key !== 39 && key !== 40) {
        return;
      }
      if (active && (active.tagName === "VIDEO" || active.tagName === "SELECT")) {
        return;
      }
      if (active && active.tagName === "INPUT" && (key === 37 || key === 39)) {
        return;
      }
      var focusable = document.querySelectorAll(
        ".screen:not(.is-hidden) button:not([disabled]), .screen:not(.is-hidden) input:not([type=file]), " +
        ".screen:not(.is-hidden) select, .screen:not(.is-hidden) a[href], .screen:not(.is-hidden) video[controls]"
      );
      var current = -1;
      var currentRect;
      var best = -1;
      var bestScore = 1000000000;
      var i;
      for (i = 0; i < focusable.length; i += 1) {
        if (focusable[i] === active && isVisible(focusable[i])) {
          current = i;
          break;
        }
      }
      if (current < 0) {
        return;
      }
      currentRect = focusable[current].getBoundingClientRect();
      for (i = 0; i < focusable.length; i += 1) {
        if (i !== current && isVisible(focusable[i])) {
          var rect = focusable[i].getBoundingClientRect();
          var dx = rect.left + rect.width / 2 - (currentRect.left + currentRect.width / 2);
          var dy = rect.top + rect.height / 2 - (currentRect.top + currentRect.height / 2);
          if ((key === 37 && dx >= 0) || (key === 39 && dx <= 0) ||
              (key === 38 && dy >= 0) || (key === 40 && dy <= 0)) {
            continue;
          }
          var primary = (key === 37 || key === 39) ? Math.abs(dx) : Math.abs(dy);
          var secondary = (key === 37 || key === 39) ? Math.abs(dy) : Math.abs(dx);
          var score = primary + secondary * 2.5;
          if (score < bestScore) {
            bestScore = score;
            best = i;
          }
        }
      }
      if (best >= 0) {
        if (event.preventDefault) {
          event.preventDefault();
        } else {
          event.returnValue = false;
        }
        focusable[best].focus();
      }
    };
  }

  function checkCapabilities() {
    var video = byId("media-player");
    var features = [];
    features.push(window.indexedDB ? "IndexedDB" : "local storage fallback");
    features.push(video.canPlayType ? "HTML5 video" : "no HTML5 video API");
    features.push(window.DOMParser ? "XML parser" : "no XML parser");
    setText(byId("capability-info"), "Detected: " + features.join(" · ") +
      ". Codec playback and TV remote keys still require testing on the target VIDAA firmware.");
  }

  function bindNavigation() {
    var buttons = document.querySelectorAll("[data-view]");
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].onclick = function () {
        showView(this.getAttribute("data-view"));
      };
    }
  }

  function initialize(data, indexedDbAvailable) {
    state = cleanState(data);
    if (state.playlists.last) {
      playlistEntries = state.playlists.last.entries || [];
      byId("playlist-url").value = state.playlists.last.url;
      setPlaylistStatus("Restored " + playlistEntries.length + " cached entries.");
    }
    byId("startup-screen").value = state.settings.startup;
    bindNavigation();
    bindBrowser();
    bindSourceForm();
    bindPlaylist();
    bindPlayer();
    bindSettings();
    addOnScreenKeyboard();
    bindRemote();
    checkCapabilities();
    renderAll();
    showView(state.settings.startup, false);
    setStatus(indexedDbAvailable ?
      "Ready · IndexedDB storage" : "Ready · legacy storage mode (device support varies)");
  }

  if (!storage || !parser) {
    setStatus("HiBrowser could not initialize its storage or playlist modules.");
    return;
  }
  storage.load(initialize);
}(window, document));
