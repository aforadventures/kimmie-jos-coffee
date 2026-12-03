# Kimmie Jo's Coffee ☕🌙

A cozy morning-ritual app for one very special iPhone: peek at the moon, read the joke of the day, solve a little picture puzzle, and see who drops by the Moonlit Café.

**Open it:** https://aforadventures.github.io/kimmie-jos-coffee/ in Safari, then Share → Add to Home Screen.

## What's inside
- `index.html`, `css/`, `js/app.js` — the app (no build step, no server, works offline).
- `data/content.js` — jokes, family notes, and the café regulars. Edit this to add jokes or a note for a special day.
- `js/astro.js` — moon phases and Money Magnet Days (first Thursday after each New Moon), calculated on the phone.
- `js/puzzle.js` — daily picture puzzles, each with exactly one solution.

- `sw.js` — offline support. Bump `CACHE` when you change files so phones pick up the update.

Progress is saved only on the phone (localStorage). Nothing personal lives in this repo.

Fonts: Crimson Text (SIL OFL) and a renamed derivative of TeX Gyre Chorus (GUST Font License). See `fonts/NOTICE.txt`.

## Live and beta

- **Live (Mom):** `https://aforadventures.github.io/kimmie-jos-coffee/` — the root files. Change only when releasing.
- **Beta (testing):** `https://aforadventures.github.io/kimmie-jos-coffee/beta/` — all new work happens in `beta/`. It keeps its own save (`kjc-beta`), shows a blue Beta bar, and skips offline caching so it always loads fresh.
- **Release:** `tools/release.sh` copies the beta's files over the live ones; then bump `CACHE` in `sw.js`.
