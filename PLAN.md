# Right on Time: plan

A minimal, tactile clock app for Mac, with a web version. Public repo at `astronomic0/right-on-time`.

## Design

- **Giant numbers are the interface.** One screen, one thing, almost no chrome.
- **A few physical 3D controls:** the timer dial, the start button, the globe.
- **Everything reacts:** dials click through detents, buttons press and spring back, digits roll, finishing a timer bursts particles.
- **Navigation:** a small mode switcher, number keys, and swiping.
- **Theme:** follows the Mac's light/dark setting. Several designed themes, plus an editor for every color.
- **Sound packs:** Mechanical, Arcade, Soft. Generated in code, with volume and mute.

## Releases

Each stage is its own GitHub release. You try it and OK the next one before I start it.

| Version | Stage | What's in it | You check |
|---|---|---|---|
| v1.0.0 | Shell | Empty app for Mac and web, update button, release pipeline, changelog and docs | It installs, opens, and the website loads |
| v1.1.0 | Look and feel | Giant type, light and dark themes, 3D dial and button, Mechanical sounds, plain clock | It looks and feels right; the update from v1.0.0 works |
| v1.2.0 | Time keeping | Atomic clock (toggles for seconds and milliseconds), timers with dial or typing that count up after zero, stopwatch with laps | Running timers; atomic accuracy |
| v1.3.0 | Alarms and world | Alarms (repeat days, snooze, dismiss challenge, keep awake), world clock with grid, list and 3D globe, menu bar countdown | Alarms ring with the window closed |
| v1.4.0 | Make it yours | Timer sequences, presets (timers, alarms, whole looks), color editor, Arcade and Soft sounds, export and import | Saving and switching presets |
| v1.5.0 | Polish | Animation, shortcuts, speed and bug fixes across everything | The whole app, start to finish |
| v1.6.0 | Focus | Pomodoro, interval trainer, session stats | |
| v1.7.0 | Time zones | Planner: drag through the day, day/night map | |
| v1.8.0 | Dates | Event countdowns, date calculator, sunrise, sunset, moon phase | |
| v1.9.0 | Fun | Chess clock, metronome, breathing timer, screensaver faces | |

Bug fixes between stages are patches (v1.1.1). v2.0.0 is saved for a redesign or a change that breaks saved settings.

## Repo layout (modeled on CardMirror)

| File | For |
|---|---|
| `CHANGELOG.md` | Everyday users: what changed in each release |
| `DETAILED_CHANGELOG.md` | The reasoning and technical detail behind each entry |
| `README.md` | What the app is and how to install it |
| `MANUAL.md` | How to use every feature |
| `ARCHITECTURE.md`, `PROJECT.md` | How it's designed and how the project is organized |
| `PRIVACY.md`, `TERMS.md`, `LICENSE`, `THIRD-PARTY-NOTICES.md` | Legal and privacy |
| `src/`, `apps/`, `tests/`, `scripts/` | Code, Mac app shell, tests, tooling |
| `.github/workflows/` | `ci`, `mac-test-build`, `release`, `deploy-pages` |

## Release routine

1. Write the changelog entry: plain language, grouped under **Added**, **Changed** and **Fixed**.
2. Tag the version. GitHub Actions tests, builds the Mac app and publishes the release.
3. That version's changelog entry becomes the release notes.
4. The website updates to the same version.

## How it's built

- TypeScript, React and Vite, shared by both versions
- Three.js for the 3D parts, Web Audio for sound
- Electron for the Mac app; an installable, offline-capable web app on GitHub Pages
- Settings and presets stored on your device

## Limits to know about

- **First launch shows a Mac security warning,** because the app isn't signed with a paid Apple account.
- **Self-updating without signing is the riskiest part.** I'll test it locally before v1.0.0 ships. If it fails, the button will open the download page instead.
- **Alarms need the app running.** Closing the window is fine; quitting is not. "Keep awake" can't stop a closed laptop lid or a shutdown from silencing an alarm.
- **Web alarms only ring while the page is open.**
- **Web and Mac don't sync** settings with each other.
- **Atomic time is close, not laboratory grade,** and the web version may be less precise than the Mac app. The app will show the estimated accuracy.
