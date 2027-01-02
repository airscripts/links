# Design

How Links looks and moves, and why. It belongs to the same family as
[the site](https://github.com/airscripts/site/blob/main/DESIGN.md): the palette Dawn, the same three fonts,
and Pyro. This page holds what is used here. `links-web/src/styles/global.css` has the values of the pages,
and `links-web/src/world/palette.ts` those of the drawings. Change them there first, and this file with them.

## Logo

Two links of a chain, each a feather that closes to a ring. They stand beside the A of the site, and have the same
cuts in their rim and the same colors, from yellow at the top to violet at the foot. The files are in
[links-assets](links-assets/README.md).

- Leave free space around it, a quarter of its height at least.
- On a picture it stands on a tile of ink, never on the sky.
- Where only one color is possible, use the black or the white one.
- Do not turn it, stretch it, or add an outline or a shadow.
- At 32 pixels and less use the favicon, which has fewer cuts.

## Colors

Ink `#1d1238`, pink `#ff85b7`, hot pink `#ff5c9f`, and yellow `#ffd447`. Pages use roles such as `--text`,
`--panel`, or `--line`, and the night only changes what those mean.

| Pair | Day | Ratio | Night | Ratio |
| --- | --- | --- | --- | --- |
| Text On A Tile Or A Row | `#1d1238` on `#ffffff` | 17.5 | `#ffffff` on `#120726` | 19.4 |
| Text On The Top Of The Sky | `#1d1238` on `#ff85b7` | 7.7 | `#ffffff` on `#341576` | 13.8 |
| Text On What Is Pointed At | `#1d1238` on `#ffd447` | 12.3 | `#1d1238` on `#ffd447` | 12.3 |
| Frame On The Sky | `#1d1238` on `#ff85b7` | 7.7 | `#ff85b7` on `#341576` | 6.1 |

## Type

- **Jersey 10** for titles and names, from 1.5 rem up, because its pixels blur when they are small.
- **Space Grotesk** for sentences.
- **JetBrains Mono** for the short texts of rows, the bar, and buttons.

The fonts come with the pages, so no other server hears of a visitor.

## Layout

- **One size.** All tiles are equal, and so are all rows on every page, whatever they hold.
- **No holes.** Six tiles stand in two columns on a phone and in three from 40 rem up. A seventh would need a
  new plan.
- **Room for Pyro.** Below the links on small screens, and beside them from 62.5 rem up. Nobody has to scroll
  past a picture to reach a link.
- Lines and frames are 3 pixels wide, corners are square, and shadows are hard.
- Controls are at least 44 pixels high.
- Everything works from 320 pixels up, and with text at 200 percent.

## Pages

- **Home:** who this is, and the tiles. The website opens in a new tab, and the others lead to a page here.
- **A kind of links:** a yellow button back, its sign, its name, one line, and the rows. A link that leaves
  has an arrow, and the email has an envelope.
- **The bar:** the name, a button to share, and the light. It turns to glass once the page moves below it,
  unless somebody asked for less transparency. Sharing opens the dialog of the system, or copies
  the address and says so for two seconds right below.
- **The footer:** one line on the ground that Pyro walks on.
- **Links to other sites** open in a new tab and tell a screen reader so. Links inside never do.

## The Landscape

- No cloud drifts by and no star shines behind a title, so words stay clear.
- The sun or moon, the long-neck, and Pyro answer to a click. Where a link covers one of them, its button goes,
  so the keyboard never stops at something that nobody sees.
- **The long-neck** is this site's own place in the world of Pyro: a giant that rests among the
  trees. Its back is the bridge on which Pyro walks from one place to the next, as a link does.
- **Nothing hides them.** Both animals are as large as the room below or beside the links allows, for the whole way
  that Pyro walks.
- The valley stands still, because nobody sits and moves at once. What lives moves: the giant breathes, blinks, and
  swings its neck and its tail, and Pyro strolls.
- An animal is one skin from its tail to its nose. A head or a neck is never a piece laid over the rest.
- Nothing in a landscape is made by humans, each has one idea, and what lies behind it stays calm.
- The bubble over Pyro never covers a link.
- Pyro never carries information that the text does not have.

## Motion

- Motion gives life, and never blocks a click.
- What a finger touches goes down two pixels, in place of the colored box that browsers lay over it.
- The sun and the moon trade places, and the page follows once the light has changed.
- Pages change behind a curtain of falling pixels, where the browser can do that.
- Whoever asks for less motion gets still pictures, no curtain, and answers at once.
