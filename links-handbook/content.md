# Content

Every link and every text is in `links-web/src/data/`.

## A Link

Add it to the `entries` of its kind in `shelves.ts`: a name, a few words, and an address that begins with
`https://`. Mark a profile of the owner with `isProfile`, so that search engines learn whose it is.

The page, its description, `llms.txt`, and the facts for search engines follow by themselves. A test refuses a
text that is too long for one line of a phone.

## A Kind Of Links

Each has an address, a name, one line, a sign from `src/world/signs.ts`, and words for its shared picture. The
home page has six tiles so that no line has a hole, so think about all of them before you add a seventh.

Then, in `links-web/`:

1. Run `pnpm build` and `pnpm preview`.
2. Run `pnpm share` beside it, which takes the shared picture of each page.
3. Build again, and run the tests.

Never remove an address that was online. Lead it to its new place in `public/_redirects`.

## Email

The address is in no page, where programs that send spam would collect it. `src/lib/mail.ts` holds it
backwards and puts it together after a press. The row then opens the mail app, and copies the address for
whoever has none. Without scripts the row is not there, and a line says why.

## Pictures

- **The logo:** change the SVG files in `links-assets/`, then run `pnpm icons`.
- **The look of the pages:** run `pnpm share` and `pnpm screens` against `pnpm preview`, and build again.
- **The portrait:** `public/images/portrait.png` comes from the
  [assets of the site](https://github.com/airscripts/site/tree/main/site-assets), and is changed there first.
