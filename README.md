# HiBrowser

HiBrowser is a small, static TV-browser start page. It provides direct links to public websites and lets you save your own web addresses in the browser's local storage. Every link HiBrowser opens is an HTTP(S) page in the current browser tab; it does not call or require a separate app.

## Host the app

The app has no build step or runtime dependencies. This release is hosted on GitHub Pages at <https://khaderim9.github.io/hibrowser-vidaa/>. The repository's `main` branch and root (`/(root)`) are configured as the Pages source; future commits are published automatically after GitHub finishes its deployment. For another copy, publish `index.html` at the root of any static HTTPS site.

## Open it from VIDAA Debug

On the Hisense H58A6100IL with VIDAA U2.5:

1. Open <https://khaderim9.github.io/hibrowser-vidaa/> on a computer or phone first to confirm the page has finished deploying.
2. Open the TV's built-in browser and its **Debug** section.
3. Enter `HiBrowser` as the app name and `https://khaderim9.github.io/hibrowser-vidaa/` as the app URL.
4. Save/launch the entry and use the remote's directional keys to move between controls and tiles. Select a tile to open the website.

The menu labels and behavior may differ by VIDAA firmware. HiBrowser is an ordinary hosted web page; it does not modify firmware, replace the system browser, or install a native application.

## Lightweight video playback

The **Lightweight video player** accepts a direct HTTP(S) video-file or stream URL and uses the TV browser's built-in HTML5 video decoder. It has `preload="none"` and does not autoplay. Playback still depends on VIDAA's supported codecs and stream formats; this can reduce the overhead of a full streaming-site page, but cannot guarantee lower CPU use on every TV.

Shahid's Arabic homepage is a full streaming catalog, not a direct media URL. The homepage content inspected did not expose a lightweight or direct-playback route. The lightweight player cannot extract or bypass Shahid's site player, sign-in, or any DRM protection. To use Shahid, open its website normally in the TV browser; if that page remains too heavy, the issue must be addressed by Shahid or VIDAA rather than by this static launcher.

## Compatibility notes

The page uses plain HTML, CSS, and ES5 JavaScript, with no framework, module loader, or browser API beyond common DOM features and optional local storage. If local storage is unavailable, the page reports that saved links will not persist. HiBrowser keeps its own links in the same tab, but a destination website or VIDAA browser can still request an app handoff, open a new window, or be incompatible; a hosted web page cannot prevent behavior controlled by the site or TV browser. Verify on the target TV; the VIDAA U2.5 browser is not available in this development environment.
