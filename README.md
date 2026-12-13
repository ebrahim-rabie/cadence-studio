<div align="center">

<img src="build/icon.png" alt="Cadence Studio Icon" width="84" height="84" />

# Cadence Studio

**A calm, local-first Deep Work, Time-Blocking & Habit Studio for Web and Windows Desktop.**

[![Release](https://img.shields.io/badge/release-v1.0.0-d46224?style=flat-square)](https://github.com/ebrahim-rabie/cadence-studio/releases/latest)
[![React](https://img.shields.io/badge/React-19-28629b?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-78489c?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Electron](https://img.shields.io/badge/Desktop-Electron%20Win64-277856?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Tests](https://img.shields.io/badge/Vitest-8%20passing-277856?style=flat-square&logo=vitest&logoColor=white)](#testing--quality)

[Download Windows App (.exe)](https://github.com/ebrahim-rabie/cadence-studio/releases/latest) · [Screenshots](#-screenshots) · [Features](#-features) · [Keyboard Shortcuts](#-keyboard-shortcuts) · [Run Locally](#-getting-started)

</div>

---

<p align="center">
  <img src="docs/screenshots/01-focus-studio-ivory.png" alt="Cadence Focus Studio — Warm Ivory Theme" width="100%" />
</p>

## Why Cadence?

Most productivity tools split your day across four disconnected apps: a browser timer, a separate calendar, a habit tracker, and an ambient noise site full of tabs and distractions. **Cadence Studio** brings all four into one tactile, keyboard-first workstation that runs **100% locally**—no accounts, no cloud lock-in, and zero external audio streams.

Switch effortlessly between **Warm Ivory** (editorial daylight paper) and **Obsidian Desk** (warm low-glare graphite), or launch it as a standalone **Windows Desktop App** with native titlebar theming, system tray controls, taskbar progress, and OS notifications.

---

## 📸 Screenshots

### Time-Block Planner (`Warm Ivory`)
Allocate tasks onto concrete hourly maker blocks (`07:00–22:00`), nudge blocks by `±30m`, filter the unscheduled backlog by category, and jump straight into a linked focus session.

![Time-Block Planner](docs/screenshots/02-time-block-planner.png)

### Habits Matrix & 12-Week Consistency Heatmap (`Obsidian Desk`)
Track keystone rituals across a rolling 7-day window with automatic streak rollover detection and an 84-day GitHub-style intensity grid combining logged deep work minutes and daily habits.

![Habits Matrix & 12-Week Heatmap](docs/screenshots/03-habits-heatmap.png)

### Insights, Chronotype Rhythm & Daily Shutdown Journal (`Obsidian Desk`)
Custom zero-dependency SVG analytics (7-day focus trend vs. daily target line, category allocation donut, morning/afternoon/evening chronotype bars), recent focus ledger, and per-day energy & shutdown notes.

![Insights & Daily Shutdown Journal](docs/screenshots/04-insights-obsidian.png)

### Keyboard Command Palette (`Ctrl+K` / `Cmd+K`)
Jump across views, toggle the live timer, switch themes, open preferences, or activate any task without lifting your hands from the keyboard.

![Command Palette](docs/screenshots/05-command-palette-obsidian.png)

---

## ✨ Features

### 1. Focus Studio & Drift-Free Timer Engine
- **Five Focus Modes**: **Pomodoro** (25m), **Deep Sprint** (50m), **Short Break** (5m), **Long Break** (15m)—all customizable—plus **Flowmodoro**, a count-up deep-flow stopwatch that automatically calculates your earned proportional break (`elapsed / 5`).
- **Timestamp-Anchored Accuracy**: Computes elapsed time from `Date.now()` anchors rather than naive tick counters, preventing background-tab throttling drift.
- **Linked Task Tracking & Subtasks**: Tie focus blocks directly to a task in your queue to track actual vs. estimated minutes and check off granular steps.
- **Distraction Parking Lot**: Capture sudden urges or stray ideas mid-sprint without breaking flow, then promote parked items into real tasks in one click.

### 2. Procedural Web Audio Soundscapes
- Built purely with the browser's **Web Audio API** (`src/utils/ambientAudio.ts`)—zero MP3 downloads, zero streaming ads, works completely offline:
  - **Soft Rain**: Stereo pink-noise loop shaped through a warm bandpass filter (`1050 Hz`).
  - **Brown Noise**: Integrated Brownian noise routed through a `460 Hz` low-pass filter for coding flow.
  - **Warm Drone**: Gentle detuned fifth harmonic pad (`110 Hz / 164.81 Hz / 220.5 Hz`).
  - **Harmonic Completion Chime**: Soft staggered major-add9 sine bell chord (`C5 · E5 · G5 · D6`) when a sprint completes.

### 3. Visual Time-Block Planner
- Hourly `07:00–22:00` timeline with day navigation (`Prev / Today / Next`) and total daily time budget readout.
- Two-click placement from the searchable, category-filtered **Task Backlog** onto any hour slot, plus `±30m` quick-shift buttons and one-click **Focus** handoff.

### 4. Habit Matrix & 12-Week Consistency Heatmap
- Custom habit rituals with color accents, weekly frequency targets (`1–7 days/week`), and rolling 7-day interactive check-in toggles.
- **Rollover-Safe Streak Engine**: Preserves active streaks through the current day if yesterday was completed, so streaks never falsely reset at 8:00 AM before you check in.
- **84-Day Combined Heatmap**: Scores each day by `focusMinutes + habitsCompleted * 20` across 5 visual intensity tiers with hover/focus day inspection.

### 5. Insights & Daily Shutdown Journal
- Custom responsive **SVG visualizations** (zero third-party charting bloat):
  - **7-Day Focus Trend** bar chart with dashed daily goal line
  - **Category Allocation Donut** (`Deep Work`, `Engineering`, `Design`, `Learning`, `Admin & Ops`)
  - **Chronotype Rhythm** breakdown across Morning, Afternoon, Evening, and Late Night
- **Daily Shutdown & Reflection**: Log daily energy (`1–5`), top shipped win, and tomorrow's friction adjustments per calendar date.

### 6. Native Windows Desktop App (Electron)
- **Standalone Portable Executable**: Download and double-click `Cadence-Studio-1.0.0-win-x64.exe` from [Releases](https://github.com/ebrahim-rabie/cadence-studio/releases/latest)—no installer needed.
- **Theme-Synced Frameless Title Bar**: Native Windows min/max/close overlay automatically matches **Warm Ivory** and **Obsidian Desk**.
- **System Tray & Taskbar Progress**: Live countdown tooltip, tray right-click **Start / Pause Focus Timer**, and a real Windows taskbar progress bar during active sprints.
- **Global Summon & Single-Instance**: Press `Ctrl+Shift+K` from any Windows app to focus Cadence; remembers your last window bounds across launches.
- **Native OS Notifications & File Dialogs**: Native Windows completion notifications and Explorer Save/Open dialogs for JSON backups.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + Shift + K` | Windows Global (Desktop App) | Summon & focus Cadence Studio from any app |
| `Ctrl + K` / `Cmd + K` | Anywhere in App | Open / close Command Palette |
| `1` – `4` | Workspace | Switch views (`Focus`, `Planner`, `Habits`, `Insights`) |
| `N` | Workspace | Open New Focus Task modal |
| `↑` / `↓` / `Enter` | Command Palette | Navigate and execute filtered command or task |
| `Esc` | Modals & Palette | Close active dialog |

---

## 🏗️ Architecture & Project Structure

```text
cadence-studio/
├── build/
│   └── icon.png                 # 256×256 app icon embedded into Windows .exe
├── docs/screenshots/            # High-res light & dark UI captures
├── electron/
│   ├── main.cjs                 # Electron main process (window state, tray, IPC, dialogs)
│   ├── preload.cjs              # Sandboxed contextBridge (`window.cadenceDesktop`)
│   └── tray-icon.png            # 32×32 Windows system tray icon
├── src/
│   ├── components/
│   │   ├── FocusStudio.tsx      # Timer dial, soundscape mixer, queue, parking lot
│   │   ├── PlannerView.tsx      # 07:00–22:00 timeline & filterable backlog
│   │   ├── HabitsView.tsx       # 7-day habit matrix & 12-week heatmap
│   │   ├── InsightsView.tsx     # SVG charts, session ledger, shutdown journal
│   │   ├── CommandPalette.tsx   # Keyboard-navigable Ctrl+K palette
│   │   ├── TaskModal.tsx        # Task CRUD with duration presets & subtasks
│   │   └── SettingsModal.tsx    # Timer lengths, daily goal, JSON export/import, reset
│   ├── context/
│   │   ├── useWorkspace.ts      # Typed workspace hook & context contract
│   │   └── WorkspaceContext.tsx # Local-first state provider & persistence sync
│   ├── data/seedData.ts         # Realistic first-launch seed & blank clean-slate factory
│   ├── hooks/useFocusTimer.ts   # Drift-free timer & desktop notification integration
│   ├── utils/
│   │   ├── ambientAudio.ts      # Procedural Web Audio noise/drone/chime synthesizer
│   │   ├── analytics.ts         # Pure streak, heatmap, weekly & category calculations
│   │   ├── desktopBridge.ts     # Graceful Electron IPC wrapper with browser fallbacks
│   │   └── storage.ts           # Versioned localStorage & JSON payload validator
│   └── test/cadence.test.tsx    # Unit & interactive UI integration test suite
├── package.json
└── vite.config.ts
```

### Tech Stack

| Layer | Technology |
| :--- | :--- |
| UI & State | React 19, TypeScript (strict), Context API |
| Build & Dev | Vite 8, Oxlint |
| Desktop Shell | Electron 45, `electron-builder` (portable Win64) |
| Audio | Native Web Audio API (procedural synthesis) |
| Visualizations | Custom responsive SVG components |
| Icons & Type | `lucide-react`, Plus Jakarta Sans, JetBrains Mono |
| Testing | Vitest, React Testing Library, JSDOM |

---

## 🚀 Getting Started

### Option A — Download Standalone Windows App
1. Go to the [latest GitHub Release](https://github.com/ebrahim-rabie/cadence-studio/releases/latest).
2. Download **`Cadence-Studio-1.0.0-win-x64.exe`**.
3. Double-click to run immediately (portable single-file app; no installation required).

### Option B — Run From Source

Requires **Node.js 20+** and **npm**.

```bash
git clone https://github.com/ebrahim-rabie/cadence-studio.git
cd cadence-studio
npm install
```

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite web development server (`http://localhost:5173`) |
| `npm run desktop` | Build production bundle and launch native Electron desktop window |
| `npm run desktop:build` | Package standalone Windows portable executable into `release/` |
| `npm test` | Run Vitest unit & UI integration suite |
| `npm run lint` | Run Oxlint static analysis |
| `npm run build` | Run TypeScript type-check (`tsc -b`) and Vite production build |

---

## 🧪 Testing & Quality

Cadence includes an automated Vitest + React Testing Library suite ([src/test/cadence.test.tsx](src/test/cadence.test.tsx)) verifying:
- Streak continuity across midnight rollover & gaps
- 84-day aligned heatmap generation & intensity levels
- Category percentage breakdown math
- Resilient JSON backup schema validation & bounds clamping
- End-to-end UI flows (timer start/pause, Flowmodoro session banking, thought parking & promotion, modal task creation, timeline slot placement, habit creation, reflection journaling, theme switching, and Electron desktop IPC/tray integration)

```bash
npm run lint   # 0 warnings, 0 errors
npm test       # 8/8 tests passing
npm run build  # Clean tsc + Vite production bundle
```

---

## 🔒 Local-First Privacy & Backups

All tasks, focus sessions, habits, reflections, and preferences stay exclusively on your device in versioned `localStorage` (`cadence_studio_workspace_v1`). Open **Settings & Data** at any time to:
- **Export JSON** — save a full portable snapshot of your workspace (via native Explorer dialog on Desktop)
- **Import JSON** — restore and validate a backup across machines
- **Start Clean Slate** — clear sample demo data in two clicks
- **Restore Demo Data** — repopulate sample schedules and 12-week history
