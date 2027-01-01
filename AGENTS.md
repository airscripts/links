# AGENTS.md

## Mission And Repository Map

Every link of Airscript in one place: static files built with Astro, with a page for each kind of links and a
landscape where Pyro walks. [PRODUCT.md](PRODUCT.md) holds the principles, [DESIGN.md](DESIGN.md) the look,
[COPYWRITING.md](COPYWRITING.md) the words, and [links-handbook/](links-handbook/README.md) how it works.

| Path | Holds |
| --- | --- |
| `links-web/` | The Astro project, with its tests and tools. All `pnpm` commands run here |
| `links-web/src/data/` | Every link and text |
| `links-web/src/world/` | Pixel drawings, the landscape, the signs, and Pyro |
| `links-web/src/hero/` | What Pyro and the volcano do |
| `links-assets/` | The logo: `links-assets/brand/svg/` holds the sources, and `links-assets/brand/png/` the exports |
| `links-handbook/` | Architecture, development, content, release |

## Non-Negotiables

- Keep WCAG 2.2 AA and Lighthouse 100 in every category, on a phone and on a desktop.
- Collect nothing: no cookies, no analytics, no request to another origin.
- Give tiles one size and rows one size, whatever they hold, and leave no hole in a line.
- Write only facts about the person that the owner gave. Never add family names, a birth date, or
  prices, and never write the email address as plain text.
- Keep every address that was online, with a redirect where it moves.

## Don'ts

- Do not weaken the security policy, or build HTML out of texts.
- Do not edit made files by hand: icons, shared pictures, screens, the
  curtain, and the exports of the logo.
- Do not add a dependency for what a few lines do.
- Do not use vague `utils`, `helpers`, `common`, `misc`, or `manager` modules.
- Do not merge or tag unless explicitly asked: a version tag puts the pages online.

## Engineering Principles

- Choose the simplest complete solution, and keep the screen free of clutter.
- Let the page work before a script starts, and let a script do nothing where its part is missing.
- Keep rules apart from the browser, and pass time and chance in, so that tests decide both.
- Read whatever the browser saved as untrusted input, with a limit and a default.
- Paint a picture once, ahead of time, and rest while nobody sees it. Stand still for whoever asks for
  less motion.

## Implementation Conventions

Use TypeScript in strict mode with two spaces and a 100-column limit; Prettier and ESLint decide the rest.
Separate logical phases with blank lines. Comment only to explain a reason. Name things for what they mean
to a reader. Everything is in English, titles are in Title Case, and no text has long dashes, middle dots,
or emojis.

## Testing And Validation

Run `make precommit` before a pull request leaves draft: format, lint, types, unit tests next to the code,
checks of the built files in `links-web/tests/`, and browser tests in `links-web/e2e/`. Build before the browser tests. Run
Lighthouse by hand, because CI does not. For documentation-only changes, check links and whitespace.

## Common Change Playbooks

- **A link:** change it in `links-web/src/data/shelves.ts`. The pages and `llms.txt` follow.
- **A title, the logo, or the landscape:** run `pnpm icons`, `pnpm share`, or `pnpm screens`, as the handbook
  says.
- **The landscape or Pyro:** look whether [the site](https://github.com/airscripts/site) needs the same fix.
- **A change that people see:** update `CHANGELOG.md`, and `DESIGN.md` when a rule changes.

## Free Region

## Further Context

Follow [CONTRIBUTING.md](CONTRIBUTING.md) for contributions, and see
[AGENTS.reference.md](AGENTS.reference.md) for decisions and evidence.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
