# Remote Control Compatibility & Focus System

HiBrowser is designed to operate 100% with a standard Hisense VIDAA TV remote control — no mouse, external keyboard, or touch input is required.

## 1. Supported Key Mappings (`src/remote.js`)

The centralized event handler listens to both `keydown` and `keyup`, inspecting `event.keyCode`, `event.which`, and `event.key`.

| Remote Button | Mapped Codes / Keys | Action |
| :--- | :--- | :--- |
| **Up / Down / Left / Right** | `38`, `40`, `37`, `39`, `Arrow*`, `Up/Down/Left/Right` | Spatial 2D focus navigation |
| **OK / Enter / Select** | `13`, `29443`, `65376`, `Enter`, `Accept`, `Select` | Activate focused button, link, or input |
| **Back / Return** | `461` (VIDAA/LG/CE-HTML), `10009` (Tizen), `27` (Esc), `166`, `4`, `GoBack`, `BrowserBack` | Close modal → back in tab → previous screen → Home → exit hint |
| **Backspace** | `8`, `Backspace` | Deletes text when inside an input; behaves as **Back** everywhere else |
| **Menu / Info** | `462`, `93`, `10133`, `457`, `ContextMenu`, `Menu` | Toggle Quick TV Menu overlay |
| **Play / Pause** | `179`, `10252`, `415` (Play), `19` (Pause) | Control HTML5 media player |
| **Stop / Rewind / FF** | `413`, `412`, `417` | Stop / Seek −10s / Seek +10s |
| **Color Red / Green / Yellow / Blue** | `403`, `404`, `405`, `406` | Home / Browser / Bookmarks / Diagnostics |

## 2. Focus Management Guarantees

- **Single Visible Focus Ring**: Every focused control receives both native `.focus()` and the custom `.tv-focus` class (high-contrast cyan border + glow + subtle scale transform in Standard mode).
- **Spatial Scoring**: Arrow keys calculate geometric center distances with axis-overlap weighting so navigation stays predictable across RTL (Arabic) and LTR (English) layouts.
- **Zero Lost Focus**: If focus ever clears (e.g. clicking blank area), pressing any arrow key immediately focuses the first visible control in the active screen or modal.
- **Focus Memory & Modal Stack**: Switching screens remembers your last focused control per screen. Opening the Quick Menu, Add/Edit Bookmark dialog, Confirm dialog, or Virtual Keyboard traps focus inside the modal and restores exact previous focus on close.
- **Input Safety**: Left/Right inside a text box moves the text cursor when text is present; Up/Down always moves cleanly out of the text box so you never get stuck.

## 3. On-Screen TV Virtual Keyboard (`src/keyboard.js`)

Press the `⌨` (**Keyboard**) button next to any URL, search, or bookmark field (or enable **Settings → On-Screen Keyboard → Open on input click / OK**).

Layouts included:
- **English (`ABC`)** with Shift toggle
- **Arabic (`عربي`)** full Arabic character layout
- **Numbers & Symbols (`123/#`)** with quick URL buttons (`https://`, `http://`, `www.`, `.com`, `.net`, `.org`, `.eg`, `.io`)

## 4. Calibrating Unknown Remote Buttons

Some Hisense TV firmware versions emit non-standard `keyCode` values. To inspect your exact remote:
1. Open **Diagnostics** and scroll to **Live Remote-Control Event Monitor**.
2. Alternatively, toggle **Settings → Corner Remote Key HUD → On** to see every `keyCode`, `which`, and `event.key` in real time in the bottom corner while using any screen.
3. Click **Generate Report** on Diagnostics to export the captured key log as JSON.
