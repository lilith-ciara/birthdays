# Birthdays 🦇 — Vampire Gothic Calendar (Standalone PWA)

Independent standalone version of Najifah's Birthdays app. No Wabi SDK — runs as a normal installable web app from GitHub Pages, with her 31 birthdays pre-loaded.

Live URL (after Pages enable): `https://lilith-ciara.github.io/birthdays/`

## What it does

- Month calendar with swipe, prev/next, search (bottom), add bar
- Gothic plum/blood-red look, Queen crown 👑, Rafeen 🖤 (May 31), anniversary 💍 moments
- Spooky-but-melodious ringtone: Vampire Waltz (default), Bloodmoon Hum, Endless Night — procedural Web Audio, no audio files
- Scheduled notifications (Android Chrome installed only): via Service Worker `showTrigger` + browser Notification API, with lead-time selector (day / day-before / 7-days). iOS does not support scheduled triggers; there is no server push on static GitHub Pages. Requires install + permission + re-open to re-register.
- Installable PWA (manifest + service worker, offline cache)

## Install it (phone)

1. Open `https://lilith-ciara.github.io/birthdays/` in Chrome (Android)
2. Tap **Install** (or ⋮ menu → Install app / Add to Home screen)
3. Open from home screen — now it is standalone
4. In the app: turn on ringtone, tap **Enable notifications**, choose lead time, then **Test notification** and **Test chime**
5. Keep the PWA installed — on Android Chrome, scheduled alerts can fire even when the tab is closed, but only after the app has been opened with permission granted so `scheduleTriggers()` has registered them. Re-open the app to re-register (the app auto-schedules on load when permission is granted and `showTrigger` is supported). iOS Safari does not support scheduled triggers; the in-page banner / on-open alert is the fallback.


## Limitations

- **Test vs scheduled:** Test notification only proves notifications work while the app is open. It does not prove scheduled closed-tab triggers will fire. The “Scheduled alert(s)” message reports only successfully registered `showTrigger` notifications; failures are counted explicitly.
- **Browser support:** Scheduled triggers need Android Chrome installed. iOS Safari does not support `showTrigger`. If unsupported, alerts fire when you open the app.
- **No server push:** GitHub Pages is static — there is no server push. Triggers must be re-registered by opening the app; the service worker `periodicsync` handler cannot re-register missed triggers (it has no access to localStorage birthday data), so missed triggers are not recovered in the background.
- **Ringtone:** The ringtone plays only when you open the app on a birthday. It cannot ring while the app is closed.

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
