# Architecture

Links is a folder of static files. There is no server, no database, and no framework in the browser: Astro
builds the pages, and small TypeScript modules bring them to life.

## What Lies Where

| Path in `links-web/` | Holds |
| --- | --- |
| `src/data/` | Every link and text, apart from the pages that show them |
| `src/pages/`, `src/layouts/`, `src/components/` | The pages, their frame, and what they share |
| `src/styles/` | The styles. `global.css` holds the values that all others use |
| `src/scripts/` | What starts in the browser, one module for each part of a page |
| `src/world/` | The tools for pixel drawings, the landscape, the signs, and Pyro |
| `src/hero/` | What Pyro does |
| `scripts/` | Tools that make files: icons, shared pictures, the curtain, the offline worker |
| `offline/` | What answers in the browser when there is no connection |
| `tests/`, `e2e/` | Checks of the built files, and tests in a real browser |

`src/world/` and much around it began as a copy from [the site](https://github.com/airscripts/site), cut down to
what is used here. Only `world/raptor/` is whole, so that Pyro can be compared with the original line by line. The two are released apart, so a fix in one of them has to be carried to the other by hand.

## How A Page Comes To Life

1. The page works as it arrives: texts, links, and headings are in the HTML.
2. A script looks for its part of the page and starts, or does nothing when the part is not there.
3. One clock (`scripts/clock.ts`) gives all drawings the time. They rest while the page is hidden,
   and stand still for whoever asks for less motion.
4. The screen sets the pace (`scripts/rhythm.ts`): 120 pictures a second where it can show them, 60 where
   that is too much work, and never fewer than 30 on purpose. So nothing may count pictures. Move things
   by the seconds that have passed, or by `view.pace`.

## Speed

- A picture is painted once and kept. Large ones are painted ahead, one in a task of its own, so that
  no task blocks the page.
- A row of the landscape is kept as numbered tones. A new light only gives the tones other colors, so the
  sunset stays smooth.
- What moves by is a strip (`world/strip.ts`): only the columns that come into sight are painted.
- Styles of a page are part of its HTML.

## Without A Connection

The pages can be installed, and every page works offline after one visit.

- `links-web/offline/worker.js` runs beside the pages and answers for them. The build (`scripts/offline.ts`)
  gives it the list of files to save and a version that changes with any of them.
- `src/scripts/offline.ts` starts it three seconds after a page has loaded, and never for whoever asked their
  browser to save data.
- Pages come from the network first, so a new version always wins. The saved one shows when there is no
  connection, or no answer within three seconds. Files with a hash in their name never change, so they come
  from the saved ones first.
- A new version is saved as a whole beside the old one, which goes when its last page is closed.
- Pages and files outside `_astro` must be in the lists of `scripts/offline.ts`. A test in `tests/` finds
  what is missing.
- The browser decides when it offers to install the pages. `src/scripts/install.ts` then shows a button in
  the footer, and leaves the banner of the browser alone. iPhones install from their Share menu only.
- `pnpm screens` takes the pictures of the dialog, which the manifest names.
- **To switch it off:** set `IS_OFFLINE` in `offline/switch.ts` to `false` and release. Every browser then
  forgets what it saved. Never just delete the worker, because browsers would keep it.

## Privacy And Safety

- The security policy in `astro.config.mjs` allows own files and nothing else: no inline script
  without its hash, no other origin.
- Texts reach the page as text, never as HTML.
- The browser remembers the light in `localStorage`, and checks it when it is read, because anybody can
  change it. A copy of the public files is in its cache, and nothing about the visitor.
