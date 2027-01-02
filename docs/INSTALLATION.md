# Installation & Deployment Guide

## 1. Live Hosted URL (GitHub Pages)

HiBrowser is automatically published via GitHub Pages at:

```
https://khaderim9.github.io/hibrowser-vidaa/
```

No build step, npm install, or backend server is required.

## 2. Launching on Hisense Smart TV (VIDAA OS)

1. Ensure the TV is connected to the internet (Wi-Fi or Ethernet).
2. Open the TV's built-in **Browser** application.
3. Go to the browser's **Debug** section (or enter the URL directly in the address bar and bookmark it):
   - **App Name**: `HiBrowser`
   - **App URL**: `https://khaderim9.github.io/hibrowser-vidaa/`
4. Save and launch HiBrowser.
5. On first load, open **Diagnostics** from the top navigation bar to verify engine capabilities, storage, media codecs, and your remote control's exact key codes.

## 3. Running Locally (Development & LAN Testing)

Serve the repository root with any static HTTP server:

```bash
# Python 3
python3 -m http.server 8000

# or Node.js (npx)
npx serve .
```

Then open `http://<YOUR_PC_LOCAL_IP>:8000/` on your Hisense TV or `http://localhost:8000/` on your computer.

## 4. Running Automated Tests

Verify ES5 syntax compatibility, WebKit 534.46 CSS safety, URL/search routing, storage normalization, and the playlist parser:

```bash
node tests/es5-check.test.js
node tests/url-router.test.js
node tests/storage.test.js
node tests/playlist-parser.test.js
```

## 5. Deploying Your Own Fork to GitHub Pages

1. Push the repository files to a GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** → `main` → `/ (root)`.
4. Save and open the generated `https://<username>.github.io/<repo>/` URL on your TV.
