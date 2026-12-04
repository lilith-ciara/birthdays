# Birthdays 🦇 — Vampire Gothic Calendar (Standalone PWA)

Independent standalone version of Najifah's Birthdays app. No Wabi SDK — runs as a normal installable web app from GitHub Pages, with her 31 birthdays pre-loaded.

Live URL (after Pages enable): `https://lilith-ciara.github.io/birthdays/`

## What it does

- Month calendar with swipe, prev/next, search (bottom), add bar
- Gothic plum/blood-red look, Queen crown 👑, Rafeen 🖤 (May 31), anniversary 💍 moments
- Spooky-but-melodious ringtone: Vampire Waltz (default), Bloodmoon Hum, Endless Night — procedural Web Audio, no audio files
- Notifications that work outside the tab: scheduled via Service Worker `showTrigger` + browser Notification API, with lead-time selector (day / day-before / 7-days)
- Installable PWA (manifest + service worker, offline cache)

## Install it (phone)

1. Open `https://lilith-ciara.github.io/birthdays/` in Chrome (Android)
2. Tap **Install** (or ⋮ menu → Install app / Add to Home screen)
3. Open from home screen — now it is standalone
4. In the app: turn on ringtone, tap **Enable notifications**, choose lead time, then **Test notification** and **Test chime**
5. Keep the PWA installed — scheduled alerts can fire even when the tab is closed (Android Chrome). Browser limits apply: iOS Safari restricts background notifications; Wabi widget / in-page banner remains the fallback.

## Data

31 seed birthdays from Wabi v18 are bundled in `seed-data.js` (e.g. Apshori Dec 5, Muzahid Dec 9, Queen Aug 5, Rafeen May 31). After first load, all data lives on the device in `localStorage`. No server, no account.

## Files

- `index.html` — standalone shell
- `style.css` — gothic theme
- `app.js` — calendar, ringtone, notifications, install prompt
- `sw.js` — service worker (cache, scheduled triggers, notification clicks)
- `seed-data.js` — 31 seed occasions
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` — PWA

Keep existing Wabi source (`web/`, `store/`, `types/`, `business-logic.ts`) for reference — the standalone PWA does not depend on it.

## Ringtones (updated)

Spooky-but-melodious gothic chimes (soft, hummable): Midnight Lullaby (default), Gothic Music Box, Batwing Nocturne, Moonlit Requiem, Velvet Crypt, Phantom Carousel. Same set in Wabi app and PWA.
