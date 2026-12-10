# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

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
