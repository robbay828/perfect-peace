# Perfect Peace

> "Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee." (Isaiah 26:3)

A personal Android app for memorizing Bible verses, praying breath prayers, and centering prayer.
It's an installable web app (PWA): plain HTML, CSS and JavaScript, with no build step.

## Features

**Verses**
- Each verse has a Reference and Text. Put the translation inside the text if you want it.
- Swipe through the verse cards (newest first, with a shuffle button) and tap **Memorize**.
- Memorize goes Read → Fade (words disappear a few at a time) → First letters → Recite (reveal to check).
- There's no schedule, no grading and no "memorized" status, by design.

**Breath prayers**
- Each prayer has Inhale and Exhale, plus an optional Reference and Category.
- Your saved prayers in a list (newest first, filter by category). Tap a prayer to start praying right away; tap the pencil to edit it. A line at the top shows the pace and length; tap it to change them in Settings. A search box appears once there are 6 or more prayers.
- Guided breathing: a circle grows on the inhale, stays full during the hold, shrinks on the exhale, and stays small during a second hold. Pace (default 4s in / 4s hold / 4s out / 4s hold; a hold of 0 turns both holds off) and length are adjustable. The phone vibrates (one pulse in, a short tap to hold, two out), an optional chime plays, the screen stays awake, and an Amen screen shows at the end.
- No history is recorded.

**Centering prayer**
- Setup: an opening prayer (none, the Lord's Prayer, or one of your breath prayers, 5 breaths by default; with none, the session starts with the sacred word), a sacred word (tap to choose, + Add for your own, × to remove), 5–20 minutes of silent prayer (default 20), and bells.
- The session: the opening prayer (the Lord's Prayer one phrase at a time; tap to move on sooner), then the sacred word for about 10 seconds (tap to begin the silence sooner), then silence with a softly glowing circle and a faint ring drifting outward, not tied to the breath. Tap during the silence to see the sacred word and time left for a moment. One bell starts the silence; three bells and a vibration end it, then Amen. To stop early, tap × twice (the first tap shows "Tap × again to end"), so a stray touch doesn't end the prayer.

**Data**
- Everything is stored in the phone's browser storage. Settings → *Save backup file* / *Restore from backup file* creates and restores a JSON backup (verses, breath prayers and sacred words).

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
