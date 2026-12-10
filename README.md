# DBD Kovax Tools

**In-match tools for Dead by Daylight: a 1v1 timer with a live scoreboard overlay, clock-callout map overlays with automatic map detection, instant clips and screenshots, a custom crosshair, unhook perk timers and a win streak counter.**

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
- Pick your own background colors and opacity; names, score and timers always stay white and readable

### Maps / Clocks overlays
A map overlay with 1–12 clock callouts, so you and your team can call positions the same way.

- 59 maps with 1–12 clock callouts
- **Detect Map** hotkey: reads the map name on screen (OCR, processed locally) and loads the right map for you
- Rotate the map, cycle between map versions, and move or resize the overlay
- Clean map cards with the map name, a frame and a dark background
- Recolor the map and the frame (glow included), or hide the frame and background; numbers and markers always stay readable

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
- Save up to 30 crosshairs and share any of them with a short code
- Shows up in OBS as its own window, like the other overlays

### Perk Timers
For killers: see at a glance how long an unhooked survivor is still protected.

- Timers for **Endurance**, **Decisive Strike / Will to Live**, **Off the Record** and **Borrowed Time**, stacked in one small block
- **Start All** key: press it the moment a survivor is unhooked and all the timers start together; each perk can also have its own key
- **Undo** key for a wrong press
- Waiting timers stay grey, or hide them completely until they start ("Show timers only while running")
- Drag the timers where you want and resize them from any corner, like the other overlays
- Every duration can be changed, in case a patch changes a perk
- One color per timer, plus its own outline color (glow included, or no outline)

### Streak
A win streak counter for killers and survivors, with your character's portrait.

- Pick any killer or survivor from the portrait list (with search)
- Win, Loss and Undo keys: a killer win is a 4K, a survivor win is an escape
- Shows your current streak and your best one, with a short animation when it goes up or breaks
- Outline color (glow included, or no outline) and frame color; show or hide the name and the best streak
- Drag and resize it like the other overlays; it snaps to the top center of the screen, handy for TikTok-style captures


### Everywhere
- All six tools can run at the same time, from any screen of the app
- A **How it works** guide for every tool: it opens by itself the first time, then from the bubble above the tool's title
- Keyboard, mouse (M1/M2/M4/M5) and Xbox controller (XInput) hotkeys: on a new install every key starts empty, so you only set the ones you use and nothing clashes with your other programs
- Each key does one thing: picking a key that's already used tells you where, and asks before moving it
- Overlays stay on top of the game while you play
- Notifies you when a new version is out: **Update now** downloads it, installs it and reopens the app by itself
- Available in English, Italiano, Español, Português (Brasil) and Français
- Remembers your settings between sessions

---

## Install

1. Open the [latest release](https://github.com/KovaXtreme/DBD-Kovax-Tools/releases/latest).
2. Download `DBD Kovax Tools Setup X.X.X.exe`.
3. Run it and install like any other Windows program.

The installer isn't digitally signed, so the first time Windows may show "Windows protected your PC". Click **More info**, then **Run anyway**.

To update, click **Update now** when the app tells you there's a new version, or install the new version over the old one yourself: the installer closes the app if it's open, and your settings are kept.

---

## Problems or ideas?

Open an [Issue](https://github.com/KovaXtreme/DBD-Kovax-Tools/issues) and describe what happened: screenshots, what you expected and what you got make it much easier to fix. You can also message **KovaXtreme** on Discord.

## Credits

- Map callouts: [Hens' Callouts](https://hens333.com/callouts), used with Hens' permission
- 1v1 Timer ideas and beta testing: [TulipErika](https://www.twitch.tv/tuliperika)
- Perk and status icons in the Perk Timers: Dead by Daylight, © Behaviour Interactive, used in this free fan tool under Behaviour's fan content guidelines
- Character portraits in the Streak: Dead by Daylight, © Behaviour Interactive, used in this free fan tool under Behaviour's fan content guidelines
- Map detection uses [Tesseract.js](https://github.com/naptha/tesseract.js) and its English language data, under the [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) license
- Clips are recorded with [FFmpeg](https://ffmpeg.org), included as a separate program under the [GPL](https://ffmpeg.org/legal.html) license (source code available at [ffmpeg.org](https://ffmpeg.org/download.html))

Made by **Kovax**.
