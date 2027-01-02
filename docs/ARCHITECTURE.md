# Architecture & VIDAA OS Rendering Analysis

## 1. Runtime Environment Summary

Target device profile verified from diagnostics:
- **Manufacturer / OS**: Hisense Smart TV — VIDAA OS
- **Resolution**: 1920 × 1080
- **User-Agent**: Identifies as iPad / iOS 5.1 (`AppleWebKit/534.46`)
- **Platform**: `Linux armv7l`
- **Language**: Arabic (`ar`)
- **CSS Grid**: Not supported (strictly avoided throughout HiBrowser)

## 2. Why Dual Navigation Mode (`Smart` / `Direct` / `Frame`)

A hosted web application opened from VIDAA's Debug URL field executes inside the TV's existing WebKit browser process. It cannot bundle or launch a separate Chromium/Gecko engine, and Android's `android.webkit.WebView` does not exist on VIDAA OS.

Because of HTTP security headers (`X-Frame-Options: SAMEORIGIN/DENY` and CSP `frame-ancestors`), major websites — including Google Search, YouTube, GitHub, Facebook, and X — refuse to render inside an HTML `<iframe>`.

HiBrowser **does not use a proxy** to bypass security headers or authentication. Instead, it provides three honest, standard navigation modes:

| Mode | Behavior | Best For |
| :--- | :--- | :--- |
| **Smart** *(default)* | Uses **Direct** engine for search queries and known frame-blocking domains; uses **Frame** preview for frame-compatible sites. | Everyday TV browsing |
| **Direct** | Navigates top-level via `window.location.href` after synchronously saving tabs, history, and bookmarks to `localStorage`. Pressing the TV remote **Back** button returns to HiBrowser. | Google, YouTube, logins, modern HTTPS sites |
| **Frame** | Loads inside the embedded `<iframe>` while keeping HiBrowser's tab bar, toolbar, stop/reload, and bookmark controls visible. | Sites that allow embedding & testing |

## 3. Native VIDAA Integration Path

The **Diagnostics** screen probes at runtime for `window.vidaa`, `window.Hisense`, `window.oipfObjectFactory` (HbbTV), `window.tizen`, `window.webOS`, `window.opera`, and `window.cordova`. No fake APIs are invented.

Obtaining a fully embedded independent WebView inside a native VIDAA package requires applying for the invite-only [VIDAA Partner Portal](https://www.vidaa.com/partner-support/) and receiving the official SDK and signing tools for the target TV firmware.

## 4. Compatibility & Memory Design

- **Strict ES5 JavaScript**: Verified automatically by `tests/es5-check.test.js`. No `let`, `const`, `=>`, template literals, classes, optional chaining, or modern `String`/`Array` helpers.
- **WebKit 534.46 CSS**: Layout built exclusively with `float` + clearfix, `inline-block`, and percentage widths. Zero CSS Grid, zero CSS custom properties (`var(--x)`), zero flex `gap`, zero `backdrop-filter`.
- **Single Active `<iframe>`**: Only the active tab mounts an `<iframe>` in the DOM. Switching tabs preserves each tab's URL/history state in JS memory while freeing inactive frame memory.
- **Zero External Dependencies**: No frameworks, no CDN fonts, no icon packs — total payload is small, fast to load, and works reliably on armv7l Smart TVs.
- **Ultra-Light Mode**: Setting **Performance Mode → Ultra-Light** disables all CSS transitions and scale transforms on focus.

## 5. Known Platform Limitations

1. **Legacy TLS / Modern JS**: Sites requiring TLS 1.3, modern ES2022+ JS, WebAssembly, or Service Workers may fail or render partially inside AppleWebKit 534.46 — this is a TV firmware limitation, not a HiBrowser bug.
2. **Same-Origin Policy**: In Frame mode, HiBrowser cannot read cross-origin page titles or HTTP error status codes directly. It detects timeouts and shows a clear **Open Directly** recovery action.
3. **Adaptive Streaming (HLS/DASH)**: Media Source Extensions (MSE) is usually absent on WebKit 534.46. Native HLS playback depends strictly on firmware decoders; HiBrowser probes `canPlayType()` honestly and never claims unverified streaming works.
4. **No Native Window Close API**: Web apps cannot forcibly exit the VIDAA browser; pressing Back twice on Home displays a clear instruction to use the TV remote's Exit button.
