# HiBrowser

HiBrowser is a lightweight, static Smart TV media browser designed for use with a TV remote. It runs as a normal website inside the TV's existing browser; it is not a native VIDAA application, firmware change, or replacement browser engine.

## Open HiBrowser on VIDAA

The published site is <https://khaderim9.github.io/hibrowser-vidaa/>. On a Hisense H58A6100IL with VIDAA U2.5:

1. Open the TV's built-in browser and its **Debug** section.
2. Set the app name to `HiBrowser` and the app URL to `https://khaderim9.github.io/hibrowser-vidaa/`.
3. Save and launch it. Use the remote's directional keys to move between controls and press Select/Enter to activate them.

VIDAA menu names and behavior can vary by firmware. The target TV was not available for physical testing, so compatibility with VIDAA U2.5 is not certified.

## Features

- Home, Discover/Search, Movies, Series, Live TV, IPTV, Browser, My Sources, Favorites, and Settings screens.
- TV-remote navigation, visible focus states, and a search screen with an on-screen keyboard.
- Saved website and playlist sources, bookmarks, browsing history, favorites, and JSON configuration import/export.
- A same-tab browser that tries to display a website in an embedded frame. If the site blocks framing, use **Open full page** to continue in the same TV browser. Sites control their own frame and app-handoff policies; an ordinary web app cannot override them.
- Import local M3U/M3U8, JSON, or XML playlist files, or fetch a remote playlist URL when that server permits browser access. Playlist input is limited to 1 MB and the displayed list to 200 entries to reduce memory use.
- A native HTML5 video player with play/pause, seeking, volume, fullscreen where supported, optional WebVTT subtitles, and saved playback position.
- IndexedDB storage with a localStorage fallback where the browser provides those APIs.

Movies, series, and live channels are categorized from entries in the playlist the user loads; HiBrowser does not include or claim a connected content catalog.

## Browser and media limits

HiBrowser does not proxy websites or streams. A remote playlist must allow cross-origin browser requests (CORS); otherwise, load a local playlist file if available. Generic XML and JSON playlist parsing cannot guarantee support for every provider-specific schema.

Website embedding is subject to the destination's security policy. A blocked frame does not mean the site can be made embeddable by this app; the full-page option stays in the TV browser but still depends on that site's compatibility with VIDAA.

Video playback uses only the TV browser's native HTML5 media support. Native HLS, codecs, subtitles, seeking, and fullscreen vary by device and stream. No HLS.js bundle or DRM support is included. HiBrowser cannot extract protected streams, bypass sign-in, DRM, paywalls, CORS, or other site restrictions.

This release does not implement XMLTV/EPG, Jellyfin, Emby, Plex, automatic local-network discovery, proxy settings, or a backend service. These are not represented as working integrations.

## Hosting and development

HiBrowser has no build step, backend, or package dependencies. It can be served from the repository root by GitHub Pages or another static HTTPS host. The published GitHub Pages site updates when its configured branch is updated.

For local development, serve the project root with any static file server, then open its `index.html`. For example, with Python installed:

```powershell
python -m http.server 8000
```

Run the playlist parser tests with Node.js:

```powershell
node tests/playlist-parser.test.js
```

The source is organized as `src/app.js` (screens and remote interaction), `src/playlist-parser.js` (bounded M3U/JSON/XML parsing), and `src/storage.js` (browser persistence). `index.html` and `styles.css` provide the interface.
