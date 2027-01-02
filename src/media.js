(function (window, document) {
  "use strict";

  var utils = window.HiBrowserUtils;
  var parser = window.HiBrowserPlaylistParser;
  var i18n = window.HiBrowserI18n;

  var MAX_PLAYLIST_CHARS = 1000000;
  var playlistEntries = [];
  var activeRequest = null;

  var CODEC_PROBES = [
    { kind: "video", label: "MP4 / H.264 (Baseline)", mime: "video/mp4; codecs=\"avc1.42E01E, mp4a.40.2\"" },
    { kind: "video", label: "MP4 / H.264 (Main)", mime: "video/mp4; codecs=\"avc1.4D401E, mp4a.40.2\"" },
    { kind: "video", label: "MP4 (Generic)", mime: "video/mp4" },
    { kind: "video", label: "WebM (VP8/Vorbis)", mime: "video/webm; codecs=\"vp8, vorbis\"" },
    { kind: "video", label: "WebM (VP9)", mime: "video/webm; codecs=\"vp9\"" },
    { kind: "video", label: "OGG (Theora/Vorbis)", mime: "video/ogg; codecs=\"theora, vorbis\"" },
    { kind: "video", label: "HLS MIME (unverified playback)", mime: "application/vnd.apple.mpegurl" },
    { kind: "video", label: "DASH MIME (unverified playback)", mime: "application/dash+xml" },
    { kind: "audio", label: "MP3 Audio", mime: "audio/mpeg" },
    { kind: "audio", label: "AAC / M4A Audio", mime: "audio/mp4; codecs=\"mp4a.40.2\"" },
    { kind: "audio", label: "OGG Vorbis Audio", mime: "audio/ogg; codecs=\"vorbis\"" },
    { kind: "audio", label: "WAV PCM Audio", mime: "audio/wav" }
  ];

  function probeCodecs() {
    var video = document.createElement("video");
    var audio = document.createElement("audio");
    var results = [];
    var i;
    var probe;
    var el;
    var res;
    for (i = 0; i < CODEC_PROBES.length; i += 1) {
      probe = CODEC_PROBES[i];
      el = probe.kind === "audio" ? audio : video;
      res = "";
      if (el && typeof el.canPlayType === "function") {
        try {
          res = el.canPlayType(probe.mime) || "";
        } catch (err) {
          res = "";
        }
      }
      results.push({
        label: probe.label,
        mime: probe.mime,
        kind: probe.kind,
        raw: res,
        status: res === "probably" ? "PASS" : (res === "maybe" ? "UNKNOWN" : "FAIL")
      });
    }
    return results;
  }

  function renderCodecMatrix() {
    var grid = utils.byId("media-codec-matrix");
    if (!grid) {
      return;
    }
    utils.clearElement(grid);
    var results = probeCodecs();
    var i;
    for (i = 0; i < results.length; i += 1) {
      var item = results[i];
      var row = utils.makeEl("div", "diag-row");
      var name = utils.makeEl("span", "diag-name", item.label);
      var detailText = item.raw ? item.raw : "unsupported";
      var badge = utils.makeEl("span", "status-badge badge-" + item.status.toLowerCase(), detailText);
      row.appendChild(name);
      row.appendChild(badge);
      grid.appendChild(row);
    }
  }

  function decodeMediaError(video) {
    if (!video || !video.error) {
      return "Playback error occurred.";
    }
    switch (video.error.code) {
      case 1: return "MEDIA_ERR_ABORTED: Playback was aborted.";
      case 2: return "MEDIA_ERR_NETWORK: Network error while loading media.";
      case 3: return "MEDIA_ERR_DECODE: Video/audio codec decoding failed.";
      case 4: return "MEDIA_ERR_SRC_NOT_SUPPORTED: Format or URL is not supported by this TV.";
      default: return "Unknown HTML5 media error (code " + video.error.code + ").";
    }
  }

  function setStatus(text) {
    utils.setText(utils.byId("media-status"), text || "");
  }

  function updateProgress() {
    var video = utils.byId("media-player");
    var bar = utils.byId("media-progress");
    var timeEl = utils.byId("media-time");
    if (!video || !bar || !timeEl) {
      return;
    }
    var dur = Number(video.duration);
    var cur = Number(video.currentTime) || 0;
    if (isFinite(dur) && dur > 0) {
      bar.max = dur;
      bar.value = Math.min(cur, dur);
      utils.setText(timeEl, utils.formatTime(cur) + " / " + utils.formatTime(dur));
    } else {
      bar.max = 1;
      bar.value = 0;
      utils.setText(timeEl, utils.formatTime(cur) + " / --:--");
    }
  }

  function loadMediaUrl(rawUrl, title) {
    var url = utils.normalizeHttpUrl(rawUrl);
    var video = utils.byId("media-player");
    if (!url || !video) {
      setStatus("Enter a valid HTTP/HTTPS media URL (e.g. MP4, WebM, MP3).");
      return;
    }
    video.pause();
    video.src = url;
    try {
      video.load();
    } catch (err) {}
    utils.setText(utils.byId("media-now-playing"), title || utils.getDisplayTitle(url));
    setStatus("Media loaded. Press Play / Pause to test playback on this TV.");
    updateProgress();
  }

  function playPause() {
    var video = utils.byId("media-player");
    if (!video) {
      return false;
    }
    if (video.paused) {
      try {
        var result = video.play();
        if (result && typeof result.catch === "function") {
          result.catch(function () {
            setStatus("Playback did not start automatically. Press OK on Play again.");
          });
        }
      } catch (err) {
        setStatus("Could not start playback in this browser.");
      }
    } else {
      video.pause();
    }
    return true;
  }

  function handleMediaKey(action) {
    var video = utils.byId("media-player");
    if (!video || !video.getAttribute("src")) {
      return false;
    }
    if (action === "PLAY_PAUSE") { return playPause(); }
    if (action === "PLAY") { try { video.play(); } catch (e) {} return true; }
    if (action === "PAUSE") { video.pause(); return true; }
    if (action === "STOP") { video.pause(); try { video.currentTime = 0; } catch (e) {} return true; }
    if (action === "REWIND") { seek(-10); return true; }
    if (action === "FAST_FORWARD") { seek(10); return true; }
    return false;
  }

  function seek(delta) {
    var video = utils.byId("media-player");
    if (!video || !isFinite(video.duration) || !video.duration) {
      setStatus("Stream is not seekable yet.");
      return;
    }
    try {
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    } catch (err) {
      setStatus("Seeking is not supported for this stream.");
    }
  }

  function toggleFullscreen() {
    var video = utils.byId("media-player");
    if (!video) {
      return;
    }
    var req = video.requestFullscreen || video.webkitRequestFullscreen || video.webkitEnterFullscreen;
    if (req) {
      try {
        req.call(video);
      } catch (err) {
        setStatus("Fullscreen failed: " + (err && err.message ? err.message : "blocked"));
      }
    } else {
      setStatus("Fullscreen API is not supported on this video element.");
    }
  }

  function renderPlaylistEntries() {
    var list = utils.byId("media-playlist-items");
    if (!list) {
      return;
    }
    utils.clearElement(list);
    if (!playlistEntries.length) {
      return;
    }
    var i;
    for (i = 0; i < playlistEntries.length && i < 60; i += 1) {
      (function (entry) {
        var btn = utils.makeEl("button", "list-row-btn");
        btn.type = "button";
        btn.appendChild(utils.makeEl("span", "list-row-title", entry.title));
        btn.appendChild(utils.makeEl("span", "list-row-meta", (entry.group ? entry.group + " · " : "") + entry.url));
        btn.onclick = function () {
          utils.byId("media-url-input").value = entry.url;
          loadMediaUrl(entry.url, entry.title);
        };
        list.appendChild(btn);
      }(playlistEntries[i]));
    }
  }

  function loadPlaylistFromUrl(rawUrl) {
    var url = utils.normalizeHttpUrl(rawUrl);
    if (!url || !parser) {
      utils.setText(utils.byId("media-playlist-status"), "Enter a valid HTTP/HTTPS playlist URL.");
      return;
    }
    if (activeRequest && activeRequest.readyState !== 4) {
      activeRequest.abort();
    }
    if (typeof XMLHttpRequest !== "function") {
      utils.setText(utils.byId("media-playlist-status"), "XMLHttpRequest unavailable.");
      return;
    }
    utils.setText(utils.byId("media-playlist-status"), "Loading playlist (requires CORS)…");
    var xhr = new XMLHttpRequest();
    activeRequest = xhr;
    try {
      xhr.open("GET", url, true);
      xhr.onreadystatechange = function () {
        if (xhr !== activeRequest || xhr.readyState !== 4) {
          return;
        }
        if (xhr.status < 200 || xhr.status >= 300) {
          utils.setText(utils.byId("media-playlist-status"), "Could not fetch playlist (HTTP " + xhr.status + " or CORS blocked).");
          return;
        }
        if (xhr.responseText && xhr.responseText.length > MAX_PLAYLIST_CHARS) {
          utils.setText(utils.byId("media-playlist-status"), "Playlist exceeds 1 MB limit.");
          return;
        }
        try {
          playlistEntries = parser.parse(xhr.responseText || "", url, window.DOMParser);
          renderPlaylistEntries();
          utils.setText(utils.byId("media-playlist-status"), "Loaded " + playlistEntries.length + " entries.");
        } catch (err) {
          utils.setText(utils.byId("media-playlist-status"), err.message || "Parse failed.");
        }
      };
      xhr.onerror = function () {
        utils.setText(utils.byId("media-playlist-status"), "Network or CORS error loading playlist.");
      };
      xhr.send(null);
    } catch (err) {
      utils.setText(utils.byId("media-playlist-status"), "Request failed.");
    }
  }

  function bind() {
    var video = utils.byId("media-player");
    if (video) {
      video.onerror = function () {
        setStatus(decodeMediaError(video));
      };
      video.ontimeupdate = updateProgress;
      video.onloadedmetadata = function () {
        setStatus("Metadata loaded (" + Math.round(video.videoWidth || 0) + "×" + Math.round(video.videoHeight || 0) + "). Ready to play.");
        updateProgress();
      };
      video.onplaying = function () {
        setStatus("Playing via native HTML5 engine.");
      };
      video.onpause = function () {
        if (video.currentTime > 0 && !video.ended) {
          setStatus("Paused at " + utils.formatTime(video.currentTime) + ".");
        }
      };
      video.onended = function () {
        setStatus("Playback finished.");
      };
    }

    var form = utils.byId("media-form");
    if (form) {
      form.onsubmit = function (event) {
        utils.preventDefault(event);
        loadMediaUrl(utils.byId("media-url-input").value);
        return false;
      };
    }
    if (utils.byId("media-kb-btn")) {
      utils.byId("media-kb-btn").onclick = function () {
        if (window.HiBrowserKeyboard) {
          window.HiBrowserKeyboard.open(utils.byId("media-url-input"), {
            isUrl: true,
            onSubmit: function (val) { loadMediaUrl(val); }
          });
        }
      };
    }
    if (utils.byId("media-play-pause")) {
      utils.byId("media-play-pause").onclick = playPause;
    }
    if (utils.byId("media-seek-back")) {
      utils.byId("media-seek-back").onclick = function () { seek(-10); };
    }
    if (utils.byId("media-seek-fwd")) {
      utils.byId("media-seek-fwd").onclick = function () { seek(10); };
    }
    if (utils.byId("media-vol-down")) {
      utils.byId("media-vol-down").onclick = function () {
        if (video) {
          video.volume = Math.max(0, Math.round((video.volume - 0.1) * 10) / 10);
          setStatus("Volume: " + Math.round(video.volume * 100) + "%");
        }
      };
    }
    if (utils.byId("media-vol-up")) {
      utils.byId("media-vol-up").onclick = function () {
        if (video) {
          video.volume = Math.min(1, Math.round((video.volume + 0.1) * 10) / 10);
          setStatus("Volume: " + Math.round(video.volume * 100) + "%");
        }
      };
    }
    if (utils.byId("media-mute")) {
      utils.byId("media-mute").onclick = function () {
        if (video) {
          video.muted = !video.muted;
          utils.setText(this, video.muted ? i18n.t("btnUnmute") : i18n.t("btnMute"));
        }
      };
    }
    if (utils.byId("media-fullscreen")) {
      utils.byId("media-fullscreen").onclick = toggleFullscreen;
    }
    if (utils.byId("media-playlist-toggle")) {
      utils.byId("media-playlist-toggle").onclick = function () {
        var panel = utils.byId("media-playlist-section");
        if (panel) {
          utils.toggleClass(panel, "is-hidden");
        }
      };
    }
    var plForm = utils.byId("media-playlist-form");
    if (plForm) {
      plForm.onsubmit = function (event) {
        utils.preventDefault(event);
        loadPlaylistFromUrl(utils.byId("media-playlist-url").value);
        return false;
      };
    }
    renderCodecMatrix();
  }

  window.HiBrowserMedia = {
    bind: bind,
    probeCodecs: probeCodecs,
    renderCodecMatrix: renderCodecMatrix,
    loadMediaUrl: loadMediaUrl,
    handleMediaKey: handleMediaKey
  };
}(window, document));
