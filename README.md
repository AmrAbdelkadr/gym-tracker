# Gym Tracker

[![CI](https://github.com/AmrAbdelkadr/gym-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/AmrAbdelkadr/gym-tracker/actions/workflows/ci.yml)

**Live app: [gym-trackerr-lac.vercel.app](https://gym-trackerr-lac.vercel.app/)** — best on a phone.

A mobile-first workout logger for a 5-day training split. Log your kg and reps at the gym, see what you lifted last time, get told when you beat it, and watch each lift progress over time.

Everything is stored in your browser — no account, no server, no tracking — with a JSON export so you never lose your data.

<p>
  <img src="docs/screenshots/workout.png" alt="Workout screen with last session's numbers, up/down arrows and a PR badge" width="260">
  <img src="docs/screenshots/progress.png" alt="Progress page with a line chart of bench press over five sessions" width="260">
  <img src="docs/screenshots/history.png" alt="History page listing past sessions with export and import buttons" width="260">
</p>

## Features

- **Today's workout, picked for you** — the Sun–Thu rotation (Upper, Lower, Push, Pull, Legs & core) opens on the right day.
- **Auto-saving sets** — every kg and reps you type is saved per day and workout as you type; refresh or close the tab and it's still there.
- **Last time, side by side** — each exercise shows your previous session's sets.
- **Beat last time** — ↑ / = / ↓ next to each set (weight first, reps break ties), and a **PR** badge when you lift your heaviest ever.
- **Rest timer** — 60s / 90s / 2m presets, +15s, and a vibration + beep when rest is over.
- **History** — every session, newest first, with delete.
- **Progress charts** — pick an exercise to see your top set per session, your best, and your change since the first session. Reps-only exercises (planks, carries) chart reps instead.
- **Backup** — export everything to a JSON file and import it back (or onto another device).

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) + React 19
- TypeScript
- Tailwind CSS 4
- [Vitest](https://vitest.dev) + jsdom for unit tests
- No chart library: the chart is hand-written SVG

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Other scripts:

```bash
npm test         # unit tests (watch mode; `npx vitest run` for a single run)
npm run lint     # ESLint
npm run build    # production build
```

## Project structure

```
app/
  page.tsx              Workout screen (today's workout, sets, arrows, PR badges)
  history/page.tsx      Past sessions, delete, export/import
  progress/page.tsx     Per-exercise stats and chart
  components/
    LineChart.tsx       SVG line chart with crosshair tooltip and keyboard support
    RestTimer.tsx       Bottom rest-timer bar
  data/program.ts       The training program (workouts and exercises)
  lib/
    storage.ts          All localStorage access, React hooks, backup import/export
    progress.ts         Pure logic: set comparison, PRs, progress over time
    format.ts           Display formatting for sets, dates, timer
    chart.ts            "Nice" axis ticks
    *.test.ts           Unit tests for each lib module
```

UI components stay thin: storage, comparison and formatting live in `app/lib` as plain functions, which is what makes them easy to unit test.

## Design decisions

**`useSyncExternalStore` instead of `useEffect` for localStorage.**
`localStorage` doesn't exist on the server, and reading it during the first render causes a hydration mismatch. The usual fix — read it in a `useEffect` and `setState` — renders twice and is flagged by React's `set-state-in-effect` lint rule. `localStorage` is an external store, so the hooks in `storage.ts` subscribe to it with `useSyncExternalStore`: the server snapshot says "not loaded yet", the client snapshot reads the real value, and saving notifies subscribers so the UI updates. The same pattern picks today's workout from the device's clock.

**One storage key per day and workout.**
Sessions are saved as `gym-tracker:log:YYYY-MM-DD:workoutId`. Saving one session never rewrites the others, and "last time" is just the newest earlier key for the same workout.

**Local dates, not UTC.**
`toISOString()` is UTC, so a 1 a.m. session in Cairo (UTC+2) would be filed under the previous day. Dates are built from the local calendar instead, and a test pins the clock at 1 a.m. to check it.

**Backups that can't lose data.**
The backup file mirrors storage: an object mapping each key (`gym-tracker:log:2026-12-18:upper`) to its session. Import validates every entry before writing anything — the key's format, the session's shape, and that the key matches the session's own date and workout — so a damaged file saves nothing and the error names the bad entry. Entries are merged (same day + workout is replaced, everything else kept), and files from the earlier `{ app, version, logs }` format still import.

**A rest timer that doesn't drift.**
Phones throttle timers in background tabs. The timer stores the end time and computes what's left from the clock, so it's still right when you come back to the tab.

**An accessible chart.**
The chart's crosshair snaps to the nearest session so you never have to hit a 2px line; it works with touch and with the arrow keys, and the same data is available as a table.

## Data and privacy

All data stays in your browser's `localStorage` on your device. Clearing site data deletes it — use **History → Export** to keep a backup.
