# Cadence — Deep Work, Time-Blocking & Habit Studio

A calm, local-first personal deep work studio built with **React 19**, **TypeScript**, and **Vite**.

## Highlights

- **Focus Studio**: Drift-free Pomodoro, Deep Sprint, Recovery Break, and count-up **Flowmodoro** timers with SVG progress dial, live tab-title timer, task time-tracking, and a **Distraction Parking Lot** (promote stray thoughts to tasks in one click).
- **Procedural Web Audio Soundscapes**: Synthesizes **Soft Rain**, **Brown Noise**, **Warm Drone**, and harmonic completion chimes directly in the browser via the Web Audio API — zero external audio files or network dependencies.
- **Time-Block Planner**: Visual `07:00–22:00` daily schedule with one-click backlog slot placement, +/- 30-minute block shifting, category filtering, and direct jump-to-focus.
- **Habits & 12-Week Consistency Heatmap**: Rolling 7-day habit check-in matrix with automatic streak calculation and an interactive 84-day focus + ritual intensity heatmap.
- **Insights & Daily Shutdown Journal**: Custom responsive SVG charts (7-day focus trend vs. daily goal, category allocation donut, chronotype rhythm bars), session ledger, and daily reflection journal.
- **Keyboard-First & Local-First**: `Ctrl+K` / `Cmd+K` Command Palette, `1–4` view switching, `N` quick task modal, dual curated themes (**Warm Ivory** & **Obsidian Desk**), and full JSON backup export/import.

## Quick Start

### Desktop App (Windows)

Download the standalone portable executable (`Cadence Studio 1.0.0.exe`) from the [GitHub Releases](https://github.com/ebrahim-rabie/cadence-studio/releases) page — no installer required.

### Run From Source

```bash
npm install
npm run dev       # Web app
npm run desktop   # Native Electron desktop app
```

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run desktop` — Build and launch the native Electron desktop app
- `npm run desktop:build` — Package a standalone Windows portable executable (`release/Cadence Studio 1.0.0.exe`)
- `npm test` — Run Vitest unit & integration suite
- `npm run lint` — Run Oxlint static analysis
- `npm run build` — Type-check with TypeScript and build production bundle

## Desktop Features (Windows / Electron)

- Native frameless Windows title bar overlay that adapts automatically to **Warm Ivory** and **Obsidian Desk** themes
- Persistent window size & position across launches + single-instance window focus
- System Tray icon with live countdown tooltip and one-click Start/Pause timer toggle
- Live Windows taskbar progress bar during active deep work sessions
- Native OS desktop notifications on focus block & recovery break completion
- Global summon shortcut (`Ctrl+Shift+K`) to bring Cadence to the foreground from any app
- Native Windows Explorer dialogs for JSON workspace backup export & import
