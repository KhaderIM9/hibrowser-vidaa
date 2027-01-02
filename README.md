# HiBrowser — Full-Screen Smart TV Web Browser

A lightweight, **full-screen-only** Smart TV web browser designed for **Hisense Smart TVs running VIDAA OS** (`AppleWebKit 534.46` / `1280×720` CSS viewport / `1920×1080` physical / DPR `1.5`), desktop, tablet, and mobile browsers.

**Live URL (GitHub Pages):** <https://khaderim9.github.io/hibrowser-vidaa/>

## Features

- **Full-Screen Web Browser Only**: Slim single-row top chrome bar (`58–74px`) with **Hide Bar / Full Screen** toggle (`⛶`) expanding the viewport to 100% height with a floating top-right `Show Bar` pill.
- **Direct & Ultra-Light Defaults**:
  - Defaults to **Direct** navigation (`window.location.href`) so the TV gives **100% of its RAM/CPU** to the target site without `<iframe>` overhead or `X-Frame-Options` blocks.
  - Defaults to **Ultra-Light** performance mode (no CSS transitions or scale transforms) for instant remote response.
  - Also supports **Smart** and **Frame** modes inside Settings.
- **Lite Video & Reader Mode (`▶`)**:
  - Direct media URLs (`.mp4`, `.m4v`, `.webm`, `.ogv`, `.ogg`, `.mp3`, `.m4a`, `.wav`, `.m3u8`) open automatically in a lightweight native HTML5 `<video>` player with big TV remote controls (`−10s`, `Play/Pause`, `+10s`, `Stop`, `Full Screen`).
  - **Extract Lite** strips `<script>`, `<style>`, `<svg>`, `<noscript>`, `<iframe>`, `<nav>`, and `<footer>` from CORS-enabled pages to show clean text + playable video links.
- **Configurable Smart TV Remote Control (`src/remote.js`)**:
  - Spatial 2D focus navigation (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`), `OK / Enter`, `Space`, `Home`, `Back / Return` (`461` VIDAA, `10009` Tizen, `27` Esc, `166` BrowserBack), `Menu`, color keys, and hardware media keys (`Play/Pause`, `Play`, `Pause`, `Stop`, `Rewind`, `Fast Forward`).
  - Runtime-configurable `HiBrowserRemote.setKeyMappings()` / `getKeyMappings()`.
  - Repeat throttling (`85ms`), OK double-activation guard (`220ms`), modal focus trapping & restoration, and zero interference with text editing.
- **Bilingual Arabic (RTL) & English (LTR)**: Auto-detects TV language with instant toggle (`عربي / EN`) and pure ES5 runtime `bindAutoDir()` (no `dir="auto"` dependency).
- **Clean Overlay Drawers**: Tabs (up to 6), Bookmarks (add/edit/filter/delete), History (filter/remove/clear), Settings (language, mode, search engine, keyboard mode, performance mode, Remote Key HUD, JSON export/import/reset), and built-in EN/AR/Symbols On-Screen TV Keyboard.
- **Accessibility**: Semantic HTML, `role="dialog"` / `aria-modal="true"` on all 9 overlays, ARIA labels on icon controls, `<noscript>` fallback, crisp zero-blur focus ring, and `@media (prefers-reduced-motion: reduce)`.

## Compatibility Profile

- **100% Pure ES5 JavaScript** — zero frameworks, zero bundlers, zero external CDN dependencies, zero `innerHTML` / `eval`.
- **Legacy AppleWebKit 534.46-Safe CSS** — table-cell chrome bar + float/clearfix layout, ~5% TV-safe margins, solid colors, zero CSS Grid, zero CSS variables, zero Flexbox, zero `backdrop-filter`, zero `linear-gradient`, zero `position: sticky`, zero `ResizeObserver`, zero `AbortController`.

## Project Structure

```text
hibrowser-vidaa/
├── index.html                  # Full-screen browser shell + accessible overlay dialogs
├── styles.css                  # WebKit 534.46-safe CSS (5% TV margins, RTL/LTR, responsive)
├── src/
│   ├── utils.js                # ES5 DOM, URL/search parser, media detector & Lite extractor
│   ├── storage.js              # IndexedDB + localStorage persistence (sync + async)
│   ├── i18n.js                 # EN/AR dictionary & TV language auto-detection
│   ├── remote.js               # Spatial focus engine & configurable TV remote handler
│   ├── keyboard.js             # Bilingual EN/AR/Symbols on-screen TV keyboard
│   ├── browser.js              # Full-screen viewport, tabs, Smart/Direct/Frame navigation
│   └── app.js                  # Controller, overlay drawers & Lite Video Player
├── tests/
│   ├── es5-check.test.js       # Enforces strict ES5 & WebKit 534.46 CSS safety
│   ├── url-router.test.js      # URL detection, security, media & Lite extractor tests
│   └── storage.test.js         # Storage bounds, defaults & fallback tests
└── docs/
    ├── ARCHITECTURE.md
    ├── INSTALLATION.md
    ├── REMOTE_CONTROL.md
    └── TESTING_PLAN.md
```

## Run Locally & Test

```bash
python3 -m http.server 8000

node tests/es5-check.test.js
node tests/url-router.test.js
node tests/storage.test.js
```

## Known Platform Limitations

- HiBrowser is a hosted web app running **inside** the TV's built-in `AppleWebKit 534.46` engine; it cannot upgrade the TV's TLS certificates, JavaScript engine, RAM, or CPU.
- Websites using `X-Frame-Options` / CSP cannot render inside an `<iframe>` (**Direct** mode solves this by unloading HiBrowser and navigating directly).
- Websites blocking cross-origin **CORS** cannot be scraped by **Extract Lite** (no proxy is used).
- Real-device verification on the physical Hisense VIDAA TV (remote key codes, native OSK, codec playback) remains the user's final check.
