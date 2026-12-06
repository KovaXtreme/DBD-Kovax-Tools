# DBD Kovax Tools

**In-match tools for Dead by Daylight: a 1v1 timer with a live scoreboard overlay, and clock-callout map overlays with automatic map detection.**

### ⬇️ [Download the latest version](https://github.com/KovaXtreme/DBD-Kovax-Tools/releases/latest)

Free, unofficial and fan-made. Not affiliated with, endorsed by or connected to Behaviour Interactive. Dead by Daylight and all related names are trademarks of Behaviour Interactive Inc.

---

## Tools

### 1v1 Timer
A scoreboard and match timer that sits on top of the game.

- Two timers, player names and score, all editable without leaving the match
- Start, pause, reset, swap sides and stop with hotkeys you choose
- Optional auto-score: when a round ends, whoever's timer is higher gets the point
- Move and resize the overlay anywhere on screen; it snaps to corners, edges and center
- Pick your own colors (flat, metallic or neon) and opacity

### Maps / Clocks overlays
A map overlay with 1–12 clock callouts, so you and your team can call positions the same way.

- 59 maps with 1–12 clock callouts
- **Detect Map** hotkey: reads the map name on screen (OCR, processed locally) and loads the right map for you
- Rotate the map, cycle between map versions, and move or resize the overlay
- Recolor the map and its outline; numbers and markers always stay readable

### Everywhere
- Keyboard, mouse (M1) and Xbox controller (XInput) hotkeys, all rebindable
- Overlays stay on top of the game while you play
- Notifies you when a new version is out, with a one-click link to download it
- Available in English, Italiano, Español, Português (Brasil) and Français
- Remembers your settings between sessions

---

## Install

1. Open the [latest release](https://github.com/KovaXtreme/DBD-Kovax-Tools/releases/latest).
2. Download `DBD Kovax Tools Setup X.X.X.exe`.
3. Run it and install like any other Windows program.

The installer isn't digitally signed, so the first time Windows may show "Windows protected your PC". Click **More info**, then **Run anyway**.

To update, just install the new version over the old one: your settings are kept.

---

## About the Crouch / M1 start key

This feature is **optional and off by default**. When you turn it on, the app can start the timer with a dedicated key such as Shift or M1. To do that, it listens for that key system-wide while the option is enabled. This is the same general kind of technique used by tools like AutoHotkey, which has been reported as detected by anti-cheat systems in some games (including, in some contexts, EasyAntiCheat). Another popular tool with a similar feature, "DBD 1v1 Timer", has publicly said it uses the same kind of technique.

- If you never turn this option on, that code never runs.
- Regular hotkeys and the controller use a different mechanism (standard system shortcuts, and XInput polling, the same API games use), so this risk doesn't apply to them.
- The real risk can't be measured with certainty. It may be low, but it can't be ruled out.

This software is provided "as is", without warranty of any kind. Turning on this feature is your own choice, and the author accepts no responsibility for any action (bans, suspensions or otherwise) taken by the game's anti-cheat or developer against anyone using this or any other part of the app.

---

## Problems or ideas?

Open an [Issue](https://github.com/KovaXtreme/DBD-Kovax-Tools/issues) and describe what happened: screenshots, what you expected and what you got make it much easier to fix. You can also message **KovaXtreme** on Discord.

## Credits

- Map callouts: [Hens' Callouts](https://hens333.com/callouts), used with Hens' permission
- 1v1 Timer ideas and beta testing: [TulipErika](https://www.twitch.tv/tuliperika)

Made by **Kovax**.
