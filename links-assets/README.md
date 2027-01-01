# Links Assets

The logo of Links. `brand/svg/` holds the sources and `brand/png/` the raster exports, 1024 pixels wide.
[DESIGN.md](../DESIGN.md#logo) says how to use it.

| File | Use It For |
| --- | --- |
| `links-mark` | The logo in the colors of dawn, on white or on a dark ground |
| `links-mark-black` | Places that allow one color, on a light ground |
| `links-mark-white` | Places that allow one color, on a dark ground |
| `links-avatar-night` | A profile picture, also where it is cut into a circle |
| `links-avatar-day` | The same on white |
| `links-avatar-black` | A neutral profile picture, white on black |
| `links-avatar-white` | The same, black on white |
| `links-app-icon` | Icons on phones, and the corner of shared pictures |
| `links-favicon` | 32 pixels and less. It has fewer cuts, so it stays clear |

`brand/png/links-cover.png` is the cover of the repository, 1280 by 640 pixels: the picture at the top of its
README, and the one that GitHub shows beside a link. `pnpm share` takes it from the home page.

Change a source by hand, then run `pnpm icons` in `links-web/`. It makes the PNG files and every icon.
