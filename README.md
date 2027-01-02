# HiBrowser — Smart TV Web Browser

A lightweight, high-contrast, remote-first web browser built specifically for **Hisense Smart TVs running VIDAA OS** (`AppleWebKit 534.46` / `Linux armv7l` / `1920×1080` / Arabic & English).

**Live URL (GitHub Pages):** <https://khaderim9.github.io/hibrowser-vidaa/>

## Key Features

- **Real Dual-Mode Web Browsing (`Smart` / `Direct` / `Frame`)**
  - **Smart** *(default)*: Opens search queries and frame-blocking sites directly in VIDAA's full native browser engine while previewing embeddable pages inside HiBrowser's toolbar shell.
  - **Direct**: Unblocked full-engine navigation (`window.location.href`) for Google, YouTube, logins, and arbitrary HTTPS sites, synchronously saving tabs and history so TV Remote **Back** returns seamlessly.
  - **Frame**: Embedded viewport with tab bar, Back/Forward, Reload, Stop, loading progress bar, and one-click **Open Directly** recovery on timeout or `X-Frame-Options` restrictions.
  - **Zero proxy**: Never proxies traffic or attempts to bypass site authentication/security.
- **TV Remote-Control Engine (`src/remote.js`)**
  - Complete spatial 2D arrow navigation with high-contrast `.tv-focus` ring.
  - Centralized `keydown`/`keyup` handling (`keyCode`, `which`, `event.key`) supporting VIDAA (`461`), Tizen (`10009`), standard arrows, OK/Enter, Back, Menu, color keys, and media keys.
  - Focus memory per screen, focus trapping inside modals, and a live **Remote Key Event Monitor** + toggleable corner **Key HUD**.
- **Multi-Tab Interface**: Open up to 6 tabs (single active `<iframe>` in DOM to conserve TV RAM).
- **Smart Address & Search Bar**: Automatic domain vs. search query detection, auto-HTTPS, IPv4/localhost support, dangerous-scheme filtering, and Google/DuckDuckGo/Bing shortcuts.
- **Built-in Bilingual On-Screen TV Keyboard**: English (`ABC` + Shift), Arabic (`عربي`), and Numbers/URL quick keys (`https://`, `www.`, `.com`, `.eg`, etc.).
- **Arabic (RTL) & English (LTR)**: Auto-detects TV language with instant header toggle.
- **Bookmarks & History**: Add, **edit/rename**, filter, open, remove, and clear using TV-friendly dialogs with bounded `localStorage` + IndexedDB persistence and JSON import/export.
- **HTML5 Video & Audio Lab**: Real `canPlayType()` capability detection (MP4/H.264, WebM, OGG, MP3, AAC, WAV, HLS/DASH MIME), direct stream player with decoded errors, and the preserved optional M3U/JSON/XML playlist loader.
- **Diagnostics & Compatibility Screen**: Live User-Agent, WebKit version, JS APIs, CSS features (honest CSS Grid & `--var` detection), Smart TV API detection, remote key log, interactive 20-test checklist, and JSON report export.
- **Ultra-Light Performance Mode**: Disables CSS transitions and transforms for resource-constrained TV hardware.

## Strict Compatibility

- **100% Pure ES5 JavaScript** — zero frameworks, zero bundlers, zero external CDN dependencies.
- **AppleWebKit 534.46-Safe CSS** — zero CSS Grid, zero CSS custom properties (`var(--x)`), zero flex `gap`, zero `backdrop-filter`.
- Automatically enforced by `tests/es5-check.test.js`.

## Project Structure

```text
hibrowser-vidaa/
├── index.html                  # 1920x1080 dark TV browser shell
├── styles.css                  # WebKit 534.46-safe stylesheet (RTL + LTR)
├── src/
│   ├── utils.js                # ES5 DOM, class, URL/search parser, formatting
│   ├── i18n.js                 # EN/AR dictionary & auto-detection
│   ├── storage.js              # IndexedDB + localStorage persistence (sync + async)
│   ├── playlist-parser.js      # Preserved tested M3U/JSON/XML parser
│   ├── remote.js               # Centralized TV remote handler & spatial focus engine
│   ├── keyboard.js             # Bilingual EN/AR/Symbols on-screen TV keyboard
│   ├── browser.js              # Tab manager, Smart/Direct/Frame navigation & error UI
│   ├── media.js                # HTML5 media codec probes, player & optional playlists
│   ├── diagnostics.js          # Environment/JS/CSS/media/TV checks & 20-test checklist
│   └── app.js                  # Main application controller
├── tests/
│   ├── es5-check.test.js       # Enforces strict ES5 & WebKit 534.46 CSS rules
│   ├── url-router.test.js      # Tests URL detection, auto-HTTPS, search & security
│   ├── storage.test.js         # Tests storage bounds & graceful fallback
│   └── playlist-parser.test.js # Tests M3U/JSON/XML parsing
└── docs/
    ├── ARCHITECTURE.md         # Honest VIDAA runtime analysis & limitations
    ├── INSTALLATION.md         # TV deployment, local dev & GitHub Pages guide
    ├── REMOTE_CONTROL.md       # Key mappings, focus system & calibration guide
    └── TESTING_PLAN.md         # 20-test real-device VIDAA verification checklist
```

## Quick Start & Tests

```bash
# Serve locally
python3 -m http.server 8000

# Run all automated tests
node tests/es5-check.test.js
node tests/url-router.test.js
node tests/storage.test.js
node tests/playlist-parser.test.js
```

## Documentation

- [Installation & Deployment](docs/INSTALLATION.md)
- [Architecture & VIDAA OS Limitations](docs/ARCHITECTURE.md)
- [Remote Control & Focus System](docs/REMOTE_CONTROL.md)
- [20-Test Verification Plan](docs/TESTING_PLAN.md)
