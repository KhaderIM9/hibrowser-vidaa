# HiBrowser — Full-Screen Smart TV Web Browser

A lightweight, **full-screen-only** Smart TV web browser specifically tuned for **Hisense Smart TVs running VIDAA OS** (`1280×720` CSS viewport, `1920×1080` physical, DPR `1.5`, Arabic RTL & English LTR).

**Live URL (GitHub Pages):** <https://khaderim9.github.io/hibrowser-vidaa/>

## What Makes It Full-Screen-Only

- **Zero Dashboard Bloat**: Launches directly into a clean full-screen browser with a slim single-row top bar (`58px` at `1280×720`, `68px` at `1920×1080`).
- **True Full-Screen Toggle (`⛶`)**: Collapses the top bar completely so the web viewport fills 100% of the TV screen, leaving only a floating top-right **Show Bar** pill (also restored via TV remote **Back** or **Menu**).
- **Minimal Start / New Tab Speed Dial**: Shows centered HiBrowser mark, online badge, clock, large URL/Google search bar, starter bookmarks grid (2×4 on TV), and recent sites.
- **Everything Else in Clean Overlay Drawers**:
  - **Tabs** (up to 6 tabs, single active `<iframe>` to protect TV RAM)
  - **Bookmarks** (add, edit/rename, filter, open, open directly, delete)
  - **History** (filter, open, open directly, remove, clear all)
  - **Settings & Compatibility Info** (language, Smart/Direct/Frame mode, search engine, keyboard mode, Ultra-Light mode, live remote key HUD, JSON export/import/reset, compact environment & remote monitor)
  - **On-Screen TV Keyboard** (English `ABC` + Shift, Arabic `عربي`, Numbers/URL quick keys)

## Target Device Compatibility Profile

Built specifically for the reported Hisense VIDAA OS diagnostic profile:
- Physical resolution: `1920 × 1080` | CSS viewport: `1280 × 720` | DPR: `1.5`
- **Strict ES5 JavaScript** — zero frameworks, zero bundlers, zero external CDN dependencies (safe even when arrow/async functions fail).
- **Zero dependency** on `ResizeObserver`, `AbortController`, or `position: sticky`.
- Optional `MutationObserver` enhancement cleans up stale focus references when dynamic elements are removed.
- Directional repeat throttling (`85ms`) and OK double-activation guard (`220ms`) in `src/remote.js`.

## Project Structure

```text
hibrowser-vidaa/
├── index.html                  # Full-screen browser shell + overlay drawers
├── styles.css                  # 1280x720 TV full-screen CSS (no sticky/Grid)
├── src/
│   ├── utils.js                # ES5 DOM, class, URL/search parser, formatting
│   ├── i18n.js                 # EN/AR dictionary & TV language auto-detection
│   ├── storage.js              # IndexedDB + localStorage persistence (sync + async)
│   ├── remote.js               # Spatial focus engine, repeat throttle, MutationObserver
│   ├── keyboard.js             # Bilingual EN/AR/Symbols on-screen TV keyboard
│   ├── browser.js              # Full-screen viewport, hide-bar toggle, tabs, Smart/Direct/Frame
│   └── app.js                  # Focused full-screen controller & overlay drawers
├── tests/
│   ├── es5-check.test.js       # Enforces strict ES5 & safe CSS rules
│   ├── url-router.test.js      # Tests URL detection, auto-HTTPS, search & security
│   ├── storage.test.js         # Tests storage bounds & fallback
│   └── playlist-parser.test.js # Legacy parser unit tests
└── docs/
    ├── ARCHITECTURE.md
    ├── INSTALLATION.md
    ├── REMOTE_CONTROL.md
    └── TESTING_PLAN.md
```

## Quick Start & Tests

```bash
python3 -m http.server 8000

node tests/es5-check.test.js
node tests/url-router.test.js
node tests/storage.test.js
node tests/playlist-parser.test.js
```
