# Real-Device 20-Test Verification Plan (Hisense VIDAA OS)

Use this checklist when testing HiBrowser on your actual Hisense VIDAA Smart TV. You can record results interactively inside the **Diagnostics** screen — they persist in `localStorage` and can be exported in the JSON report.

Distinguish clearly between **App issue** (fixable in HiBrowser) and **VIDAA platform limitation** (firmware/WebKit 534.46 constraint).

| # | Test | Procedure | Expected Result | Status |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Application startup | Launch HiBrowser from VIDAA Debug URL | Home screen loads cleanly with zero JS errors | NOT TESTED |
| 2 | Main interface rendering | Inspect layout at 1920×1080 | Crisp dark TV layout, no horizontal overflow, no CSS Grid broken boxes | NOT TESTED |
| 3 | Remote-control navigation | Press Up/Down/Left/Right across Home & menus | Exactly one bright cyan focus indicator moves predictably | NOT TESTED |
| 4 | Address bar focus | Focus Home & Browser address bars | Input highlights visibly without trapping Up/Down arrows | NOT TESTED |
| 5 | Text input | Use built-in TV keyboard (`⌨`) and native TV keyboard | Characters append, delete, clear, and submit accurately | NOT TESTED |
| 6 | Google search | Type `Best movies 2027` and press **Google Search** / **Go** | Opens Google Search directly in TV browser engine (no frame block) | NOT TESTED |
| 7 | Open external website | Open `https://example.com` in Frame & Direct modes | Renders real website content cleanly | NOT TESTED |
| 8 | Navigate between pages | Click links inside loaded website | Page transitions work normally | NOT TESTED |
| 9 | Back and Forward | Press toolbar Back/Forward buttons | Traverses tab history accurately | NOT TESTED |
| 10 | Reload & Stop | Click Reload, then Stop during load | Stops loading spinner/progress cleanly | NOT TESTED |
| 11 | Bookmarks | Add, edit name/URL, open, and remove a bookmark | Changes persist and update Home tiles | NOT TESTED |
| 12 | Browser history | Visit 3 sites, inspect History screen, clear history | Sites recorded with timestamps; Clear removes all | NOT TESTED |
| 13 | LocalStorage persistence | Reload HiBrowser completely | Bookmarks, history, language, and settings survive reload | NOT TESTED |
| 14 | HTML5 video | Open **Media**, check codecs, load a direct MP4 URL | Accurate `canPlayType()` report; plays/pauses cleanly or reports decoded error | NOT TESTED |
| 15 | Fullscreen mode | Trigger Fullscreen in Browser & Media | Enters/exits fullscreen cleanly or reports API failure | NOT TESTED |
| 16 | Error handling | Enter `javascript:alert(1)`, offline URL, or frame-blocked site | Clear error/recovery screen with **Open Directly** & **Retry** | NOT TESTED |
| 17 | Memory & performance | Open 4 tabs, switch screens, try Ultra-Light mode | UI stays responsive without lag or TV browser crash | NOT TESTED |
| 18 | Arabic & English rendering | Toggle `EN / عربي`, test Arabic search & bookmarks | Clean RTL/LTR layout, readable Arabic text, LTR URLs | NOT TESTED |
| 19 | Repeated navigation & tabs | Create, switch, and close tabs repeatedly | Focus stays valid; inactive tabs release frame memory | NOT TESTED |
| 20 | Remote Back button | Press physical Back in modals, sub-screens, and Home | Closes modal → previous screen → Home → shows exit hint | NOT TESTED |
