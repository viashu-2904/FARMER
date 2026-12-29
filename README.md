# Harvest Valley — HTML5 Canvas Farming Simulation

**Harvest Valley** is a 2D strategic farming and water-management simulation game built with **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript (ES6+)**. Players manage a valley farm across four progressively challenging seasons—selecting crops, planting plots, routing irrigation channels, conserving limited water, and harvesting mature produce before the countdown timer expires.

---

## Gameplay Objectives & Genre

- **Genre:** 2D Farming Simulation / Resource & Time Management Puzzle
- **Core Objective:** Reach each level's harvest target (total crops or specific multi-crop quotas) before the countdown timer reaches zero and without exhausting water reserves.
- **Scoring:** Earn points for every mature crop harvested (`+40` to `+110` pts depending on crop) plus a time bonus (`+5 pts` per remaining second) upon clearing a level.

---

## Four-Level Campaign

| Level | Title | Countdown (Normal) | Water (Tank + Pond) | Objective | Key Mechanics & Obstacles |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **Beginner's Farm** | `90s` | `15 + 8` | Harvest **4** crops | Open `6×3` field (0 blocked plots), guided 4-step tutorial overlay. |
| **2** | **Changing Fields** | `80s` | `10 + 6` | Harvest **5** crops | Field rows shift every `15s` (`Aligned` / `Terraced East` / `Terraced West`) with rotating blocked plots. |
| **3** | **Water Crisis** | `70s` | `9 + 4` | **2 Wheat, 1 Corn, 1 Carrots, 1 Rice** | `4` rocky blocked plots, `2` clogged plots (`⚠ +1💧`), Row 2 trench rock detour, strict water budget. |
| **4** | **Master Farmer** | `60s` | `8 + 5` | **2 Wheat, 2 Corn, 1 Carrots, 1 Rice** | Faster `12s` shifting layouts, `4` blocked plots, `2` clogged plots, Row 2 detour, tightest timer & water. |

---

## Main Game Features

- **Animated Farm Environment:** Morning sky with glowing sun and drifting clouds, rolling hills, red barn & silo, spinning windmill, swaying grass & wildflowers, pebbled dirt path, perimeter fences, farm pond with ripples/lily pads/cattails, and wooden water trough.
- **Full Game State Machine:** `title`, `playing`, `paused`, `level-complete`, `game-over`, and `campaign-complete` states with validated transitions and smooth fade effects.
- **Interactive Main Menu:** Functional **Play**, **Level Selection** (with unlock status, best scores, and progress reset), **Instructions**, and **Settings** (SFX, music, mute, master volume, difficulty presets, FPS toggle).
- **Professional HUD:** Unified top bar displaying current level, score, countdown timer, water tank/pond gauge, objective progress bar, and functional **Pause** and **Restart** buttons.
- **Web Audio Synthesizer:** Procedural background melody and sound effects for button clicks, planting, watering, harvesting, errors, winning, and losing—with mute and volume controls.
- **Responsive Desktop Design:** Aspect-locked `16:9` canvas (`640px`–`1360px`) with dynamic `devicePixelRatio` scaling and border-aware pointer coordinate mapping.

---

## Crop Selection & Planting

Four distinct crops are available via the bottom-right crop bar or number keys `1`–`4`:

| Key | Crop | Water Required | Growth Duration | Score Value |
| :---: | :--- | :---: | :---: | :---: |
| `1` | **Wheat** | `1💧` | `8s` | `+40 pts` |
| `2` | **Corn** | `2💧` | `12s` | `+75 pts` |
| `3` | **Rice** | `3💧` | `15s` | `+110 pts` |
| `4` | **Carrots** | `2💧` | `10s` | `+60 pts` |

- Click any **empty, unblocked** plot to plant the selected crop and trigger an initial irrigation pulse.
- Planting on **blocked (rocky)** or **occupied** plots is prevented with red border flashes and clear feedback messages.

---

## Irrigation & Water Management

- **Limited Water:** Each level provides a finite **Water Tank** and a **Pond Reserve**. Clicking the farm pond transfers up to `3` water units from the pond into the tank.
- **Insufficient-Water Warnings:** Actions exceeding available water are blocked with a red HUD alert (`INSUFFICIENT WATER!`) and plot feedback.
- **Advanced Irrigation Patterns:** Choose an irrigation pattern from the bottom-left bar (or hotkeys `Q`, `E`, `R`) to water planted crops efficiently:
  - **`[Q]` Single (`1💧`)**: Waters 1 target plot.
  - **`[E]` Row (`2💧`)**: Waters all under-watered crops across the target's row.
  - **`[R]` Cross (`3💧`)**: Waters the target plot plus its 4 orthogonal neighbors (`+` shape, up to 5 plots).
- **Predicted Cost & Coverage Preview:** Hovering a plot previews the dashed pattern footprint and displays the exact predicted water cost (including any `+1💧` clogged-plot surcharges) in the tooltip before applying.

---

## Crop Growth & Harvesting

- **4 Growth Stages:** Crops advance through **Planted** (`<25%`), **Growing** (`25%–79%`), **Mature** (`80%–99%`), and **Harvestable** (`100%`, marked with `★ READY`).
- **Water-Dependent Growth:**
  - Unwatered crops (`0` water) do not grow.
  - Partially watered crops grow at reduced speed and cap at `65%` until fully watered.
  - Fully watered crops grow at full speed to `harvestable`.
- **Harvesting:** Click a `★ READY` plot (or press `H` while selected) to harvest it, award points, increment crop counts, spawn burst particles, and free the plot for replanting. Immature crops cannot be harvested.

---

## Game Controls & Keyboard Shortcuts

| Input | Action |
| :--- | :--- |
| **Left Click (Plot)** | Plant selected crop (if empty), irrigate with active pattern (if growing), or harvest (if `★ READY`). |
| **Left Click (Pond)** | Refill up to `3` water from the pond reserve into the tank. |
| **Left Click (UI)** | Select crops, irrigation patterns, menu options, Pause, or Restart. |
| **`1` / `2` / `3` / `4`** | Select Wheat / Corn / Rice / Carrots. |
| **`Q` / `E` / `R`** | Select Single / Row / Cross irrigation pattern. |
| **`H`** | Harvest the currently selected mature plot. |
| **`P` or `Esc`** | Pause / Resume gameplay (or return from menu sub-screens). |
| **`M`** | Toggle global audio mute. |
| **`Enter` or `Space`** | Confirm primary action on Title, Pause, Level Complete, or Game Over screens. |

---

## Technologies Used

- **HTML5 (`<canvas>`)** — 2D rendering surface
- **CSS3** — Responsive flexbox centering and aspect-ratio scaling (`16:9`)
- **Vanilla JavaScript (ES6+)** — Modular OOP game systems, `requestAnimationFrame` delta-time loop
- **Web Audio API** — Procedural background music and sound effects
- **Browser `localStorage`** — Persistent campaign unlocks and best scores

---

## Project Folder Structure

```text
FARMER/
├── index.html               # HTML5 entry point & ordered script loading
├── README.md                # Project documentation
├── css/
│   └── style.css            # Responsive viewport & 16:9 canvas styling
└── js/
    ├── levelConfig.js       # Centralized crop & 4-level configuration data
    ├── environment.js       # Sky, hills, barn, windmill, pond, fences & plots
    ├── gameState.js         # State machine & validated transitions
    ├── audio.js             # Web Audio API music & SFX manager
    ├── progression.js       # Campaign unlocks & localStorage persistence
    ├── menu.js              # Main menu, level select, instructions & settings
    ├── crops.js             # Crop stage renderer & bottom crop selector UI
    ├── water.js             # Water tank, pond reserve & warning tracking
    ├── irrigation.js        # Trench paths, animated pulses & Q/E/R patterns
    ├── playerControls.js    # Mouse hit-testing, hover tooltips & selection
    ├── growth.js            # Water-dependent crop growth stage simulation
    ├── harvest.js           # Mature crop harvesting, scoring & particles
    ├── rules.js             # Action validation, win/loss checks & banners
    ├── hud.js               # Top HUD bar (level, score, timer, water, goal)
    ├── tutorial.js          # Level 1 interactive 4-step tutorial overlay
    ├── changingFields.js    # Level 2 & 4 shifting field layout manager
    ├── planting.js          # Plot planting, obstacles & floating feedback
    └── main.js              # Canvas setup, rAF loop, input wiring & overlays
```

---

## Installation & Setup

No build tools, package managers, or external dependencies are required.

1. Clone or download the `FARMER` project directory.
2. Ensure all files remain in their relative folder structure (`index.html`, `css/`, `js/`).

---

## How to Run the Game Locally

You can run the game in any modern desktop browser (Chrome, Edge, Firefox, Safari):

- **Option 1 (Direct Open):** Double-click `index.html` to open it directly in your browser.
- **Option 2 (Local HTTP Server — Recommended):**
  ```bash
  # Using Python 3
  python -m http.server 8000
  ```
  Then open `http://localhost:8000` in your browser.

---

## Gameplay Rules & Progression

- **Level Progression:** Level 1 is unlocked by default. Completing each level unlocks the next (`1 → 2 → 3 → 4`) and saves your best level score to `localStorage`.
- **Win Condition:** Complete the level's harvest objective before time expires.
- **Loss Conditions:**
  - The countdown timer reaches `0s`.
  - Both tank and pond water reach `0` with no active irrigation pulses and insufficient watered crops on the field to meet the objective.
- **Difficulty Presets (Settings):**
  - **Easy:** `120s` base timer (`120s / 110s / 100s / 90s` across Levels 1–4)
  - **Normal:** `90s` base timer (`90s / 80s / 70s / 60s` across Levels 1–4)
  - **Hard:** `60s` base timer (`60s / 55s / 55s / 55s` across Levels 1–4)

---

## Testing Procedures & Results

- **Syntax Validation:** All 18 JavaScript files in `js/` passed `node --check` with exit code `0`.
- **Unit & Integration Suites (Node.js):**
  - **Game State & Transitions:** Verified all 6 states and invalid-transition guards.
  - **Level 1–4 Mechanics:** Verified open plots, `15s`/`12s` shifting layouts (with guaranteed usable plot minimums), water consumption, pond refills, Row/Cross irrigation patterns, clogged-plot surcharges, Row 2 detour paths, water-dependent growth stages, immature-harvest rejection, pause/restart resets, and win/loss triggers.
  - **Full 4-Level Campaign Run:** Simulated sequential completion of Levels 1 through 4 with mock 2D canvas rendering and `localStorage` persistence — passed with `0` errors and `2585` final score.

---

## Known Limitations

- **Desktop-Focused Controls:** Layout and interactions (`640px` minimum canvas width, hover tooltips, keyboard shortcuts) are designed for desktop browsers with a mouse/trackpad rather than touch-only mobile screens.
- **Audio Autoplay Policy:** Browser autoplay restrictions require at least one click or key press before Web Audio background music starts playing.
- **Local Persistence:** Campaign progress is stored in browser `localStorage` on the local device (no cloud sync).
