(function (root, factory) {
  var storage = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = storage;
  } else {
    root.HiBrowserStorage = storage;
  }
}(this, function (root) {
  "use strict";

  var LOCAL_KEY = "hibrowser-state-v1";
  var DATABASE_NAME = "HiBrowser";
  var DATABASE_VERSION = 1;
  var database = null;
  var opening = null;

  function defaults() {
    return {
      version: 1,
      sources: [],
      bookmarks: [],
      history: [],
      favorites: [],
      watchHistory: [],
      playlists: {},
      progress: {},
      settings: { startup: "home", subtitles: "" }
    };
  }

  function arrayOrEmpty(value, limit) {
    return Object.prototype.toString.call(value) === "[object Array]" ?
      value.slice(0, limit) : [];
  }

  function normalize(value) {
    var state = defaults();
    if (!value || typeof value !== "object") {
      return state;
    }
    state.sources = arrayOrEmpty(value.sources, 50);
    state.bookmarks = arrayOrEmpty(value.bookmarks, 200);
    state.history = arrayOrEmpty(value.history, 100);
    state.favorites = arrayOrEmpty(value.favorites, 500);
    state.watchHistory = arrayOrEmpty(value.watchHistory, 100);
    state.playlists = value.playlists && typeof value.playlists === "object" ? value.playlists : {};
    state.progress = value.progress && typeof value.progress === "object" ? value.progress : {};
    if (value.settings && typeof value.settings === "object") {
      if (value.settings.startup === "browser" || value.settings.startup === "iptv") {
        state.settings.startup = value.settings.startup;
      }
      if (typeof value.settings.subtitles === "string") {
        state.settings.subtitles = value.settings.subtitles;
      }
    }
    return state;
  }

  function readLocal() {
    try {
      var stored = root.localStorage.getItem(LOCAL_KEY);
      return stored ? normalize(JSON.parse(stored)) : defaults();
    } catch (error) {
      return defaults();
    }
  }

  function writeLocal(state) {
    try {
      root.localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }

  function openDatabase(callback) {
    if (database) {
      callback(database);
      return;
    }
    if (!root.indexedDB || typeof root.indexedDB.open !== "function") {
      callback(null);
      return;
    }
    if (opening) {
      opening.push(callback);
      return;
    }
    opening = [callback];
    var request;
    try {
      request = root.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    } catch (error) {
      finishOpen(null);
      return;
    }
    request.onupgradeneeded = function () {
      var db = request.result;
      if (!db.objectStoreNames.contains("state")) {
        db.createObjectStore("state", { keyPath: "id" });
      }
    };
    request.onsuccess = function () {
      database = request.result;
      database.onversionchange = function () {
        database.close();
        database = null;
      };
      finishOpen(database);
    };
    request.onerror = function () {
      finishOpen(null);
    };
    request.onblocked = function () {
      finishOpen(null);
    };
  }

  function finishOpen(db) {
    var callbacks = opening || [];
    opening = null;
    for (var i = 0; i < callbacks.length; i += 1) {
      callbacks[i](db);
    }
  }

  function load(callback) {
    var fallback = readLocal();
    openDatabase(function (db) {
      if (!db) {
        callback(fallback, false);
        return;
      }
      var transaction;
      try {
        transaction = db.transaction(["state"], "readonly");
        var request = transaction.objectStore("state").get("app");
        request.onsuccess = function () {
          callback(request.result ? normalize(request.result.data) : fallback, true);
        };
        request.onerror = function () {
          callback(fallback, false);
        };
      } catch (error) {
        callback(fallback, false);
      }
    });
  }

  function save(value, callback) {
    var state = normalize(value);
    var localSaved = writeLocal(state);
    openDatabase(function (db) {
      if (!db) {
        if (callback) {
          callback(localSaved);
        }
        return;
      }
      try {
        var transaction = db.transaction(["state"], "readwrite");
        transaction.objectStore("state").put({ id: "app", data: state });
        transaction.oncomplete = function () {
          if (callback) {
            callback(true);
          }
        };
        transaction.onerror = function () {
          if (callback) {
            callback(localSaved);
          }
        };
        transaction.onabort = function () {
          if (callback) {
            callback(localSaved);
          }
        };
      } catch (error) {
        if (callback) {
          callback(localSaved);
        }
      }
    });
  }

  function clear(callback) {
    var localCleared = false;
    try {
      root.localStorage.removeItem(LOCAL_KEY);
      localCleared = true;
    } catch (error) {
      localCleared = false;
    }
    openDatabase(function (db) {
      if (!db) {
        if (callback) {
          callback(localCleared);
        }
        return;
      }
      try {
        var transaction = db.transaction(["state"], "readwrite");
        transaction.objectStore("state").delete("app");
        transaction.oncomplete = function () {
          if (callback) {
            callback(true);
          }
        };
        transaction.onerror = function () {
          if (callback) {
            callback(localCleared);
          }
        };
      } catch (error) {
        if (callback) {
          callback(localCleared);
        }
      }
    });
  }

  return {
    defaults: defaults,
    normalize: normalize,
    load: load,
    save: save,
    clear: clear
  };
}));
