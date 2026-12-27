# HiBrowser

HiBrowser is a remote-friendly Smart TV media interface hosted as a static website. **When launched from VIDAA's Debug URL field, it runs inside the TV's existing browser engine. It is not an independent browser, a native VIDAA application, or a replacement for the system browser.**

## VIDAA rendering-engine research

The Debug URL route loads a web document; the document itself cannot install or execute a native WebView/Chromium runtime. Android's `android.webkit.WebView` is an Android SDK API and is not an integration path for VIDAA. VIDAA's official [Partner Support page](https://www.vidaa.com/partner-support/) says the area is partner-only, and its [new-app onboarding instructions](https://vidaasupport.freshdesk.com/support/solutions/articles/80001216175-new-app-partner-onboarding) require submitting partner information for review before VIDAA provides next steps. VIDAA's [privacy policy](https://www.vidaa.com/privacy-policy-2026/) describes Partner Portal access as invite-only. The public materials reviewed did not confirm an in-process WebView API for a URL-launched page. This is evidence that a native route exists behind VIDAA's partner process, not proof that no private SDK can provide an engine.

An HTML `<iframe>` creates a nested browsing context, not a separately bundled rendering engine. A destination can forbid framing with `X-Frame-Options` or CSP `frame-ancestors`; a static app cannot override those response policies. A custom HTML/CSS/JavaScript renderer would not provide the compatibility of a real browser engine and is not a viable way to render arbitrary modern websites on this TV.

Accordingly, HiBrowser only offers a clearly labeled **embedded website preview** for pages that allow framing. It does not navigate the top-level page to a website, open popups, or hand blocked pages to another browser. A page that refuses embedding is unsupported in this route. This is intentionally not described as an independent browser.

To meet the independent-engine requirement, the technically valid next route is to request VIDAA partner onboarding, obtain its SDK/package tools, and get written confirmation of an in-process WebView or supported engine extension for the H58A6100IL/VIDAA U2.5. Then build and install a native VIDAA package and test it on the target TV. Those partner credentials, signing tools, SDK, and device-level test access are not available in this repository session, so I cannot safely produce or claim a native build here. If VIDAA does not provide that capability for U2.5, the requirement needs a platform that officially supports an embedded engine, such as an Android TV application using Android WebView. A URL entered in the VIDAA browser's Debug section cannot provide that native capability by itself.

References:

- [VIDAA public site](https://www.vidaa.com/) and [partner portal](https://www.vidaa.com/login/)
- [Android WebView API](https://developer.android.com/reference/android/webkit/WebView)
- [MDN: iframe](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- [MDN: X-Frame-Options](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options)

No model-specific CPU/RAM limits or physical VIDAA U2.5 browser behavior were verified. A second native rendering engine would also need to be measured on the actual TV rather than assumed to improve performance.

## Open HiBrowser on VIDAA

The published site is <https://khaderim9.github.io/hibrowser-vidaa/>. On a Hisense H58A6100IL with VIDAA U2.5:

1. Open the TV's built-in browser and its **Debug** section.
2. Set the app name to `HiBrowser` and the app URL to `https://khaderim9.github.io/hibrowser-vidaa/`.
3. Save and launch it. This launches the website in the existing VIDAA browser; it does not install a separate browser engine.

## Current features

- Home, Discover/Search, Movies, Series, Live TV, IPTV, Browser, My Sources, Favorites, and Settings screens.
- TV-remote navigation, visible focus states, and a search screen with an on-screen keyboard.
- Saved website and playlist sources, bookmarks, browsing history, favorites, and JSON configuration import/export.
- A limited iframe preview, address bar, reload, back/forward controls, and a loading timeout message. Cross-origin page internals and HTTP responses cannot be inspected by the parent app.
- Local M3U/M3U8, JSON, or XML playlist file import, or remote playlist fetch when the server permits browser access. Playlist input is limited to 1 MB and the displayed list to 200 entries.
- A native HTML5 video player with play/pause, seeking, volume, fullscreen where supported, optional WebVTT subtitles, and saved playback position.
- IndexedDB storage with a localStorage fallback where the host browser provides those APIs.

Movies, series, and live channels are categorized from entries in the playlist a user loads; HiBrowser does not include or claim a connected content catalog.

## Website and media limits

Website rendering still uses the VIDAA browser's engine. The embedded preview may not support sites that block framing, depend on top-level navigation, require unsupported login/cookie behavior, or use features unavailable in VIDAA. HiBrowser does not offer a system-browser handoff or a way to bypass these restrictions. The site itself may also have an app-handoff link, but iframe popups and top-level navigation are sandbox-blocked.

HiBrowser does not proxy websites or streams. A remote playlist must allow cross-origin browser requests (CORS); generic XML and JSON parsing cannot guarantee support for every provider-specific schema.

Video playback uses only the TV browser's native HTML5 media support. Native HLS, codecs, subtitles, seeking, and fullscreen vary by device and stream. No HLS.js bundle or DRM support is included. HiBrowser cannot extract protected streams, bypass sign-in, DRM, paywalls, CORS, or other site restrictions.

This release does not implement XMLTV/EPG, Jellyfin, Emby, Plex, automatic local-network discovery, proxy settings, tabs, or a backend service. These are not represented as working integrations.

## Hosting and development

HiBrowser has no build step, backend, or package dependencies. It can be served from the repository root by GitHub Pages or another static HTTPS host.

For local development, serve the project root with any static file server, then open its `index.html`. For example, with Python installed:

```powershell
python -m http.server 8000
```

Run the core tests with Node.js:

```powershell
node tests/playlist-parser.test.js
node tests/storage.test.js
```

The source is organized as `src/app.js` (screens and remote interaction), `src/playlist-parser.js` (bounded M3U/JSON/XML parsing), and `src/storage.js` (browser persistence). `index.html` and `styles.css` provide the interface.
