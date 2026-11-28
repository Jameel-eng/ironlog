# IronLog — Gym Tracker

A free, offline-first gym app that runs in any browser and installs to your phone's home screen. No account, no server — your data stays on your device.

## Features
- **Workout logger** — sets, weight, reps, check-off, "previous" column, per-exercise notes, reorder exercises, live workout timer
- **Rest timer** — auto-starts when you finish a set, ±15s, beep + vibration
- **Routines** — 7 built-in programs (Push/Pull/Legs, Full Body A/B, Upper/Lower) plus your own; save any finished workout as a routine
- **Exercise library** — 60 exercises by muscle group & equipment, search, custom exercises, per-exercise history
- **Personal records** — automatic PR detection with estimated 1RM (Epley)
- **Progress** — weekly volume chart, strength trend per exercise, sets per muscle (30 days), body-weight trend
- **Body tracking** — weight & body-fat log
- **Tools** — 1RM calculator with % table, plate calculator (kg/lb), HIIT/Tabata interval timer
- **Home dashboard** — weekly goal ring, week streak, quick start
- **Settings** — kg/lb, default rest, weekly goal, light/dark/auto theme, JSON backup export/import, demo data
- **PWA** — works offline, installable

## Run locally
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000.

Plain HTML/CSS/JS — no build step, no dependencies.
