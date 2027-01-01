import { blend } from "./color";
import { noise } from "./math";
import type { Layer } from "./palette";
import type { Row } from "./strip";

/** A wood that covers hills, as parts of the height of the picture. */
interface Wood {
  name: string;
  layer: Layer;
  /** How far down it stands, and how high its hills are. */
  top: number;
  hills: number;
  /** How long a hill is, and how wide the crown of a tree, in units. */
  length: number;
  crown: number;
  /** How fast it moves, compared with the long-neck. */
  speed: number;
  /** How much of the light of the sky lies over it. */
  haze: number;
  seed: number;
}

const TONE = { plain: 0, lit: 1, dark: 2 } as const;

/** The top of the wood in the column AT: round crowns side by side, over a slow line of hills. */
function topAt(
  { top, hills, length, crown, seed }: Wood,
  height: number,
  unit: number,
  at: number,
) {
  const slope = at / (length * unit) + seed;
  const land = height * (top - (Math.sin(slope) + Math.sin(slope * 2.3 + seed) * 0.45) * hills);
  const gap = crown * unit;
  const near = Math.floor(at / gap);
  let high = land;

  for (let tree = near - 1; tree <= near + 1; tree += 1) {
    const middle = (tree + 0.5 + (noise(tree + seed * 9) - 0.5) * 0.5) * gap;
    const radius = gap * (0.58 + noise(tree + seed * 5) * 0.42);
    const across = (at - middle) / radius;

    if (Math.abs(across) >= 1) continue;

    high = Math.min(high, land - Math.sqrt(1 - across * across) * radius * 0.85);
  }

  // Leaves stick out of each crown.
  const wide = Math.max(2, Math.round(1.3 * unit));
  const leaf = noise(Math.floor(at / wide) + seed * 3);

  return Math.round(high - leaf * 2.1 * unit);
}

/** A row of treetops, lit from above and dark at its foot. */
export const woodRow = (wood: Wood): Row => ({
  name: wood.name,
  speed: wood.speed,
  band: [Math.max(0, wood.top - wood.hills * 1.5 - 0.1), 1],

  colors: ({ colors }) => {
    const through = (color: string) => blend(color, colors.low, wood.haze);
    const { layer } = wood;

    return [colors[layer], colors[`${layer}Lit`], colors[`${layer}Dark`]].map(through);
  },

  paint: ({ height, unit }) => {
    const foot = Math.round(wood.crown * 0.9 * unit);

    return (x, put) => {
      const top = topAt(wood, height, unit, x);
      const edge = Math.round(1.5 * unit);
      const low = top + foot + Math.round(noise(Math.floor(x / (3 * unit)) + wood.seed) * 2 * unit);

      put(top, height - top, TONE.plain);
      put(top, edge, TONE.lit);

      // The light and the shade both end in a checkerboard.
      for (let down = edge; down < edge * 2; down += 1) {
        if ((x + top + down) & 1) put(top + down, 1, TONE.lit);
      }

      put(low, height - low, TONE.dark);

      for (let up = 1; up < 3 * unit; up += 1) if ((x + low + up) & 1) put(low - up, 1, TONE.dark);
    };
  },
});
