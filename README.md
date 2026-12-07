# nomadx3dg: portfolio

Static site for Nomad (@nomadx3dg). No build step: open `index.html`, or serve the folder (`python -m http.server`).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home page (all sections) |
| `settings.html` | Settings page (`settings.js`) |
| `404.html` | Not-found page. Uses root-absolute paths (`/styles.css`) because hosts serve it at any URL depth; Vercel, Netlify, GitHub Pages and Cloudflare Pages pick it up automatically |
| `boot.js` | Shared by every page, loaded in `<head>`: storage, settings, cache, `fetchJSON`, theme/motion/performance classes on `<html>` |
| `script.js` | Home-page behaviour: theme toggle, menu, live GitHub stats, ASCII cube, pixel wall, tap-to-continue deck, scroll blur, pinned projects |
| `settings.js` | Settings page behaviour |
| `styles.css` | All styles (shared tokens, then components, then page-specific blocks) |
| `favicon.svg` | Icon for all pages |

## Settings

Stored on the device (`localStorage`, key `nomad-<name>`; the default value is stored as "nothing"). Change them on `settings.html`.

| Setting | Options (default first) | Read by |
| --- | --- | --- |
| `theme` | system, light, dark | `boot.js` (classes + `theme-color`), header toggle in `script.js` |
| `tap` | on, off | tap-to-continue deck in `script.js`, and the pill's on/off button |
| `blur` | on, off | scroll motion blur in `script.js` |
| `motion` | system, full, reduced | `calm` class (CSS), cube, smooth scrolling, theme transition, scroll blur |
| `perf` | auto, lite, full | `lite` class (CSS), cube frame rate, scroll blur. Auto = lite on weak devices (≤2 cores, ≤1 GB, Data Saver) |

"Refresh data" clears the cached GitHub data; "reset" removes every setting.

## Live data

- Repo stats (stars, forks, language, last push): GitHub API, cached 10 min.
- Pixel wall: `data/canvas.json` in your profile repo. Tapping a square and a colour opens your prefilled "paint" issue.
- **Projects follow your pins.** Order, numbers (`01`–`04`), the counter and the "pinned" tag come from your pinned repos (max 4, like `profile.json → projects_source.max`). Cubicle stays the featured slot. GitHub has no public API for pins, so `script.js` asks two community endpoints, caches the answer for 6 h, and falls back to `SNAPSHOT` in the pinned block of `script.js`. Update `SNAPSHOT` if you re-pin while those endpoints are down. A pinned repo without a hand-written card gets a generated one.

## Runs anywhere

- JavaScript off: a full-screen "JavaScript is required" notice (`.nojs`); the content stays in the HTML underneath.
- Old browser, or `script.js` fails to load within 4 s: content shows without animation plus a notice.
- Newer CSS (`color-mix`, `svh`, `inset`, `aspect-ratio`) has older-browser fallbacks; storage, `IntersectionObserver`, `fetch`, clipboard and smooth scroll are feature-checked.

## Code quality

- Every CSS selector, variable and keyframe, every HTML class/id, and every JS binding is used. Checked with ESLint (`no-unused-vars`, `no-undef`, `no-unreachable`, `eqeqeq`, `prefer-const`) and a selector-usage audit.
- One place for each concern: storage, settings, cache and fetch live in `boot.js`; reduced motion is one `.calm` rule set (no scattered media queries); one block per CSS selector.
- Check yourself: `npx eslint --env browser,es2022 --global Nomad boot.js script.js settings.js` and `npx prettier --check .`

## Android build

`nomad-portfolio-android-*.zip` holds the same three pages, each fully self-contained (CSS, JS, display font and icon inlined), so they work offline. Keep the three files in the same folder so the Settings link works.
