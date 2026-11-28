# Perfect Peace

> "Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee." (Isaiah 26:3)

A personal Android app for memorizing Bible verses and praying breath prayers.
It's an installable web app (PWA): plain HTML, CSS and JavaScript, with no build step.

## Features

**Verses**
- Each verse has a Reference and Text. Put the translation inside the text if you want it.
- Swipe through the verse cards (newest first, with a shuffle button) and tap **Memorize**.
- Memorize goes Read → Fade (words disappear a few at a time) → First letters → Recite (reveal to check).
- There's no schedule, no grading and no "memorized" status, by design.

**Breath prayers**
- Each prayer has Inhale and Exhale, plus an optional Reference and Category.
- Swipe through the cards, filter by category, and tap **Pray**.
- Guided breathing: a circle grows on the inhale, stays full during the hold, and shrinks on the exhale. Pace (default 4s in / 4s hold / 4s out; a hold of 0 turns it off) and length are adjustable. The phone vibrates (one pulse in, a short tap to hold, two out), an optional chime plays, the screen stays awake, and an Amen screen shows at the end.
- No history is recorded.

**Data**
- Everything is stored in the phone's browser storage. Settings → *Save backup file* / *Restore from backup file* creates and restores a JSON backup.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell and bottom tabs |
| `styles.css` | All styling, with light/dark themes following the phone setting |
| `app.js` | All app logic (screens use `#/...` hash routes so Android Back works) |
| `sw.js` | Offline support: network-first (bypassing GitHub's 10-minute HTTP cache), falling back to the saved copy offline. Bump `CACHE` when the list of files changes |
| `manifest.webmanifest`, `icons/` | Install metadata and icons |

## Running locally

Any static file server works, e.g. `npx serve .`, then open the address it prints.

## Later ideas

Verse lookup by reference, an in-app mic button, daily reminders (would mean moving to Expo/React Native), cloud sync.
