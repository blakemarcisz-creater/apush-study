# APUSH Final Review (Units 1–5, 1491–1877)

A single-player study app for the AP U.S. History first-semester final (Foner, *Give Me Liberty!* ch. 1–15).
No accounts and no server. Everything runs in the browser and progress is saved in `localStorage` on your device.

## What it does

- **Diagnostic test.** Questions from every theme in the units you pick (quick = 2 per theme, full = 4 per theme). No feedback until the end. Use “I don’t know” instead of guessing.
- **Study plan.** Your weakest themes come first. Each one has:
  1. A **▶ Watch on Heimler’s History** button for the theme and for each topic you missed.
  2. Every missed question with your answer, the correct answer, and **why**.
  3. The key flashcards for those topics, plus a button to drill that theme.
- **Flashcards.** 305 cards with tap/Space to flip and swipe or ←/→ for don’t know / know. Leitner spaced repetition uses boxes 1–5, so missed cards come back sooner. Filter by unit or theme, shuffle, star cards, study starred only, or reverse to show the back first.
- **Dashboard.** Shows mastery % per unit and per theme, a day streak, and your weakest themes with Heimler links.
- **Extras.** Dark and light themes, optional sound effects (off by default), keyboard navigation, and an offline-capable PWA. Videos still need internet.

Content: **387 multiple-choice questions** and **305 flashcards** in `content/`, plus `content/videos.json`.
Video links use only Heimler’s period playlists and YouTube search URLs, never invented video IDs.

## Setup

Requires Node 18+ (tested on Node 24).

```bash
npm install
npm run dev          # http://localhost:5173
```

To open it on your phone while developing, run `npm run dev -- --host` and visit the “Network” URL on the same Wi-Fi.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Validates content, type-checks, builds static files to `dist/` |
| `npm run preview` | Serves the built `dist/` |
| `npm run validate-content` | Checks ids, 4 choices + valid answer, no duplicate stems, ≥40 questions per unit, ≥12 questions and ≥10 flashcards per theme, every `videoKey` exists, every URL is YouTube |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Vitest unit tests (scoring, Leitner, validation, video lookup, diagnostic) |
| `npm run test:e2e` | Playwright smoke test (run `npx playwright install chromium` once first) |
| `npm run check` | lint + typecheck + validate-content + unit tests |

## Deploy for free (then open it on your phone)

The build is fully static and uses relative paths plus hash routing, so it works on any static host.

**Netlify (easiest)**
1. Run `npm run build`.
2. Go to <https://app.netlify.com/drop> and drag the `dist` folder onto the page.
3. Open the URL it gives you on your phone.

Or connect the GitHub repo with build command `npm run build` and publish directory `dist`.

**Vercel**
1. Push the project to GitHub.
2. On <https://vercel.com/new>, import the repo. Vercel detects Vite: build `npm run build`, output `dist`.

**GitHub Pages**
1. Push to GitHub.
2. Run `npm run build`, then publish `dist` with `npx gh-pages -d dist`.
3. In the repo’s Settings → Pages, choose the `gh-pages` branch.
4. The app works under `https://<user>.github.io/<repo>/`.

**Install on your phone.** Open the site, then use Share → “Add to Home Screen” (iPhone) or the menu’s “Install app” (Android). It then opens full-screen and works offline.

## Editing content

- `content/questions.json`: `{ id, unit, theme, topic, difficulty (1–3), stem, choices[4], answerIndex, explanation, videoKey }`
- `content/flashcards.json`: `{ id, unit, theme, front, back, year?, videoKey }`
- `content/videos.json`: unit playlists, `topics` (key, title, Heimler topic number, search URL), the theme→topic map, and essay-help links.

Theme names must be one of the 15 exact names in `src/lib/themes.ts`. Run `npm run validate-content` after any edit.
