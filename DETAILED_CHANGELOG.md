# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

## 1.9.0 — 2026-12-10

- A chess game pauses when you leave its tab and is not kept after quitting. The chosen time control is.
- Metronome clicks are booked ahead on the audio clock, so a busy screen does not make them uneven. It stops when you leave its tab, and clicks even with click sounds off.
- A breathing session ends on a whole breath, so it can run a little past the chosen length. Its cue sound follows the click setting.
- The screensaver starts by itself only on the Clock screen, closes for a ringing timer or alarm, and does not stop the Mac from sleeping its display.
- Shortcut listeners are attached once. Re-attaching them on every redraw could drop a key.

## 1.8.0 — 2026-12-10

- Dates are counted as calendar days, so clock changes never shift a result. Adding months keeps the day of the month where it exists.
- A yearly event on 29 February falls on 28 February in other years.
- Countdowns show on screen only; they do not ring. Use an alarm for that.
- Sun times use the standard sunrise equation and moon phase the main terms of Meeus's formula, both worked out on your device. Expect a few minutes' difference from official tables, more near the poles or with hills on the horizon.

## 1.7.0 — 2026-12-10

- Office hours are 9:00 to 17:00 and waking hours 7:00 to 22:00, local to each city. An hour counts only if all of it falls inside, which matters in half-hour time zones.
- The strips cover 24 hours from your midnight, in quarter-hour steps. Daylight saving changes are followed for the date shown.
- The map's day and night line uses the same sun position as the globe, accurate to about a degree. Map labels that would overlap are left off.
- In windows under 560 points tall the map is hidden so the times fit.

## 1.6.0 — 2026-12-10

- A focus session is its own object, separate from timers: a list of parts with one wall-clock end time, so it survives restarts and sleep.
- Intervals always run straight through. A Pomodoro waits after each part unless "Start each part by itself" is ticked. If it is, parts that ended while the Mac slept are counted as done.
- Stats count time in focus and work parts only. A part that is skipped or ended early counts the time spent, unless that was under ten seconds. Only complete focus parts count as pomodoros. The newest 3,000 entries are kept, on your device.
- Focus is the seventh screen so the existing number keys do not move.

## 1.5.0 — 2026-12-10

- Shortcuts and swipes are ignored while an alarm editor, a panel or a ringing alarm is open.
- The help panel reads its notes from CHANGELOG.md at build time, so there is one source.
- Window bounds are kept in the app's data folder and restored only if the title area is still on a connected screen.
- The globe and map data are a separate chunk.

## 1.4.0 — 2026-12-10

- A sequence is a timer carrying a list of steps. Each step starts exactly when the previous one ended, so a sleeping Mac catches up on wake. Only the last step rings; earlier ones chime.
- Theme colors are accepted only as six-digit hex, because they can arrive in an imported file and are applied as CSS.
- Import validates every section before writing anything. Imported alarms count from the import time, so old ones are not reported as missed. Running timers and the stopwatch are not exported.
- The Mac app's navigation guard now allows the page to reload itself; it had blocked the reload after an import.

## 1.3.0 — 2026-12-10

- An alarm stores when it was last armed or handled, and its next time is worked out from that, so time-zone changes are followed.
- An alarm found more than 15 minutes late (sleep, or the app was quit) is shown as missed rather than rung. The sound stops after ten minutes.
- Keep awake uses `prevent-app-suspension`: the display can sleep, the Mac will not idle-sleep. A closed lid on battery still sleeps.
- The globe's coastlines are Natural Earth data (via world-atlas) drawn to a texture at run time; day and night come from a shader using the sun's position, accurate to about a degree. It works offline.
- The menu bar item mirrors the interface's timers rather than keeping its own.

## 1.2.0 — 2026-12-10

- Atomic time: the Mac app queries time.apple.com (then time.google.com) over NTP and keeps the sample with the shortest round trip. Browsers cannot use NTP, so the web app uses time.akamai.com over HTTPS. The stated accuracy is half the round trip. It re-syncs every ten minutes and when the window returns.
- Timers store their wall-clock end time, so they stay correct through sleep, restarts and updates. A sleeping Mac cannot ring; the timer shows how overdue it is on wake.
- The ringing sound stops after two minutes; the on-screen alert stays.
- The window is hidden rather than destroyed on close, with background throttling off.

## 1.1.0 — 2026-12-10

- Three.js for the dial and button. They draw only while moving, so an idle clock costs no graphics time. If WebGL is unavailable they fall back to flat circles that still work.
- Sounds are synthesised with Web Audio (short filtered noise bursts), so there are no audio files. In a browser, sound starts after the first click or key press.
- The dial and button have no timer to drive yet, so they set the accent color and seconds. The same dial component will set timers in 1.2.0.
- Settings are saved in local storage and validated field by field on load.

## 1.0.0 — 2026-12-10

- Electron + React + Vite. One renderer serves the Mac app and the web app.
- The Mac app is ad-hoc signed, not Developer ID signed. Apple's updater
  needs a Developer ID, so `apps/desktop/updater.ts` does its own: it reads
  the latest GitHub release, checks the zip's SHA-256, code signature,
  bundle id and version, then swaps the app bundle after quitting and
  restores the old one if the copy fails.
- The checksum and the download both come from GitHub, so update safety
  rests on the security of the GitHub account.
- Releases are created as drafts and published once every file has uploaded.
- The web app uses a service worker and asks before reloading.
