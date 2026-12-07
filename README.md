# DBD Kovax Tools

**In-match tools for Dead by Daylight: a 1v1 timer with a live scoreboard overlay, clock-callout map overlays with automatic map detection, instant clips and screenshots, and a custom crosshair.**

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
- Pick your own colors and opacity

### Maps / Clocks overlays
A map overlay with 1–12 clock callouts, so you and your team can call positions the same way.

- 59 maps with 1–12 clock callouts
- **Detect Map** hotkey: reads the map name on screen (OCR, processed locally) and loads the right map for you
- Rotate the map, cycle between map versions, and move or resize the overlay
- Recolor the map and its outline; numbers and markers always stay readable

### Highlights
Save your best plays without leaving the match.

- Turn on **Recording** and the app keeps the last seconds of your game ready; press the clip key and they're saved as an MP4
- Choose clip length (15–90 s) and quality; uses your graphics card's video encoder (NVIDIA, AMD or Intel) when available
- Record **game audio only** (no voice chat, music or notifications) or **your whole PC's audio**
- Full-resolution screenshots with one key, named with the detected map
- Pick your own save folder

### Crosshair
A crosshair overlay in the middle of your screen, designed your way.

- Start from a preset (cross, dot, circle, circle + cross, T, X) and change everything: lines, length, thickness, gap, rotation, center dot, circle
- Outline and opacity; optional custom colors with the same palette as the other tools, glow included
- Live preview while you edit
- Shows up in OBS as its own window, like the other overlays

### Everywhere
- All four tools can run at the same time, from any screen of the app
- Keyboard, mouse (M1/M2/M4/M5) and Xbox controller (XInput) hotkeys, all rebindable, with sensible defaults
- Each key does one thing: picking a key that's already used tells you where, and asks before moving it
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

## About mouse and Shift / Ctrl / Alt hotkeys

Hotkeys on regular keys (F1, letters, Insert…) and on the controller use standard mechanisms: system shortcuts, and XInput polling, the same API games use.

Hotkeys on a **mouse button** (M1, M2, M4, M5) or on **Shift, Ctrl or Alt** on their own work differently: to catch them, the app listens for that button system-wide, but only while at least one such hotkey is set. The optional **Crouch / M1 timer start** (off by default) works the same way. This is the same general kind of technique used by tools like AutoHotkey, which has been reported as detected by anti-cheat systems in some games (including, in some contexts, EasyAntiCheat). Another popular tool with a similar feature, "DBD 1v1 Timer", has publicly said it uses the same kind of technique.

- If none of your hotkeys uses a mouse button or Shift/Ctrl/Alt (the defaults don't), that code never runs.
- The real risk can't be measured with certainty. It may be low, but it can't be ruled out.

The overlays, clips, screenshots and game-only audio never touch the game itself: they only draw windows on top of it and record what's on screen and what the game plays.

This software is provided "as is", without warranty of any kind. Using these features is your own choice, and the author accepts no responsibility for any action (bans, suspensions or otherwise) taken by the game's anti-cheat or developer against anyone using this or any other part of the app.

---

## Problems or ideas?

Open an [Issue](https://github.com/KovaXtreme/DBD-Kovax-Tools/issues) and describe what happened: screenshots, what you expected and what you got make it much easier to fix. You can also message **KovaXtreme** on Discord.

## Credits

- Map callouts: [Hens' Callouts](https://hens333.com/callouts), used with Hens' permission
- 1v1 Timer ideas and beta testing: [TulipErika](https://www.twitch.tv/tuliperika)
- Clips are recorded with [FFmpeg](https://ffmpeg.org), included as a separate program under the [GPL](https://ffmpeg.org/legal.html) license (source code available at [ffmpeg.org](https://ffmpeg.org/download.html))

Made by **Kovax**.
