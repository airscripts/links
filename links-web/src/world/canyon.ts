import { isDithered } from "./brush";
import { blend } from "./color";
import { clamp, noise } from "./math";
import type { Layer } from "./palette";
import { type PaintColumns, type Row } from "./strip";
import type { Easel, View } from "./view";

/** A row of towers of stone that rise out of the clouds, with a wood on each. */
export interface Towers {
  layer: Layer;
  /** How far down the picture their tops are, and how much they differ, as parts of its height. */
  top: number;
  differ: number;
  /** From one to the next, and across one, in units. */
  gap: number;
  wide: number;
  /** How fast they move, compared with the bridge. */
  speed: number;
  seed: number;
}

interface Tower {
  middle: number;
  half: number;
  top: number;
}

function towerAt({ height, unit }: Easel, towers: Towers, index: number): Tower {
  const { gap, wide, top, differ, seed } = towers;

  return {
    middle: (index + 0.5 + (noise(index + seed) - 0.5) * 0.5) * gap * unit,
    half: (wide / 2) * unit * (0.7 + noise(index * 3 + seed) * 0.6),
    top: height * (top + (noise(index * 7 + seed) - 0.5) * differ),
  };
}

/** The colors of one column of stone: lit on the right, with cracks that run down. */
const sideOf = (across: number, crack: number) =>
  across > 0.35 ? (crack > 0.8 ? 1 : 0) : across > -0.35 ? (crack > 0.72 ? 2 : 1) : 2;

export const towerRow = (towers: Towers): Row => ({
  name: `towers ${towers.layer}`,
  speed: towers.speed,

  paint: (easel) => {
    const { height, unit, colors } = easel;
    const { layer, gap, seed } = towers;
    const tones = [colors[`${layer}Lit`], colors[layer], colors[`${layer}Dark`]];
    const leaf = blend(colors[layer], colors.near, 0.35);
    const leafLit = blend(colors[`${layer}Lit`], colors.sun, 0.18);
    const size = 5.5 * unit;

    return (context, from, to) => {
      for (let x = from; x < to; x += 1) {
        const near = Math.floor(x / (gap * unit));

        for (let index = near - 1; index <= near + 1; index += 1) {
          const { middle, half, top } = towerAt(easel, towers, index);

          if (Math.abs(x - middle) > half * 1.25) continue;

          const crack = noise(Math.floor(x / (1.7 * unit)) + index * 31 + seed);

          for (let y = Math.round(top); y < height; y += 1) {
            const down = y - top;
            const ledge = noise(Math.floor(down / (7 * unit)) + index * 13 + seed) - 0.5;
            const wide = half * (0.86 + ledge * 0.2 + clamp(down / height) * 0.28);

            if (Math.abs(x - middle) > wide) continue;

            const isLedge = down % (7 * unit) < 1 && crack > 0.3;
            const tone = sideOf((x - middle) / wide, crack) + (isLedge ? 1 : 0);

            context.fillStyle = tones[Math.min(2, tone)]!;
            context.fillRect(x, y, 1, 1);
          }

          paintCrown(context, x, { middle, half, top }, index);
        }
      }
    };

    /** Round treetops, which hang a little over the edge. */
    function paintCrown(
      context: CanvasRenderingContext2D,
      x: number,
      { middle, half, top }: Tower,
      index: number,
    ) {
      const first = Math.floor((x - middle) / size);

      let high = 0;
      let low = 0;

      for (let tree = first - 1; tree <= first + 2; tree += 1) {
        const center = tree * size + (noise(tree + index * 9) - 0.5) * size * 0.5;
        const radius = size * (0.6 + noise(tree * 5 + index) * 0.55);
        const across = (x - middle - center) / radius;

        if (Math.abs(center) > half * 0.95 || Math.abs(across) >= 1) continue;

        const reach = Math.sqrt(1 - across * across) * radius;

        high = Math.max(high, reach);
        low = Math.max(low, reach * 0.5);
      }

      if (high < 1) return;

      const y = Math.round(top - high);

      context.fillStyle = leaf;
      context.fillRect(x, y, 1, Math.round(high + low));
      context.fillStyle = leafLit;

      for (let down = 0; down < 3 * unit; down += 1) {
        if (down < 1.5 * unit || (x + y + down) & 1) context.fillRect(x, y + down, 1, 1);
      }
    }
  },
});

/** A bank of clouds that fills the canyon from TOP down. */
export const cloudRow = (name: string, top: number, speed: number, deep: number): Row => ({
  name,
  speed,
  band: [top - 0.12, 1],

  paint: ({ height, unit, colors, night }): PaintColumns => {
    const size = 15 * unit;
    const white = blend(colors.cloud, colors.hill, deep * 0.42);
    const plain = blend(colors.shade, colors.wood, deep * 0.5);
    const low = blend(colors.shade, colors.wood, 0.3 + deep * 0.5);

    return (context, from, to) => {
      for (let x = from; x < to; x += 1) {
        const nearest = Math.floor(x / size);
        let y = height * (top + 0.03);

        for (let puff = nearest - 1; puff <= nearest + 2; puff += 1) {
          const center = (puff + (noise(puff + speed * 90) - 0.5) * 0.6) * size;
          const radius = size * (0.55 + noise(puff * 3 + speed * 50) * 0.5);
          const across = (x - center) / radius;

          if (Math.abs(across) < 1) {
            y = Math.min(y, height * (top + 0.03) - Math.sqrt(1 - across * across) * radius * 0.75);
          }
        }

        const first = Math.round(y);

        context.fillStyle = plain;
        context.fillRect(x, first, 1, height - first);
        context.fillStyle = white;

        for (let down = 0; down < 6 * unit; down += 1) {
          if (down < 3.6 * unit || (x + first + down) & 1) context.fillRect(x, first + down, 1, 1);
        }

        for (let at = first + Math.round(6 * unit); at < height; at += 1) {
          const t = (at - first - 6 * unit) / (height * (night > 0.5 ? 0.1 : 0.14));

          if (!isDithered(clamp(t), x, at)) continue;

          context.fillStyle = low;
          context.fillRect(x, at, 1, 1);
        }
      }
    };
  },
});

/** The water that falls from one tower, far away. */
export function drawFall(
  { brush, height, unit, colors }: View,
  x: number,
  top: number,
  time: number,
) {
  const wide = Math.round(7 * unit);
  const high = height * 0.9 - top;

  for (let across = 0; across < wide; across += 1) {
    const isEdge = across === 0 || across === wide - 1;

    brush.color = isEdge ? colors.shade : colors.cloud;
    brush.dot(x + across, top + (isEdge ? 2 : 0), 1, high);

    // Streaks run down, each at its own speed.
    brush.color = blend(colors.shade, colors.mid, 0.3);

    for (let streak = 0; streak < high; streak += 17 * unit) {
      const run =
        (streak + noise(across + 3) * 60 + time * (34 + noise(across) * 18) * unit) % high;

      if (noise(across * 7) > 0.35) brush.dot(x + across, top + run, 1, 5 * unit);
    }
  }
}

/** One column of a near tower, WIDE units across, on which the bridges hang. AT is where the column lies
 * on it, in units. */
export function paintNearTower(
  context: CanvasRenderingContext2D,
  { height, ground, colors }: Easel & { ground: number },
  scale: number,
  { x, at, wide, seed }: { x: number; at: number; wide: number; seed: number },
) {
  const tones = [colors.nearLit, colors.near, colors.nearDark];
  const crack = noise(Math.floor(at / 2.6) + seed * 31);
  const middle = wide / 2;

  for (let y = ground; y < height; y += 1) {
    const down = (y - ground) / scale;
    const ledge = noise(Math.floor(down / 4.5) + seed * 17 + (at < middle ? 0 : 5));
    const half = middle - Math.min(1, down / 3) * (1 + ledge * 4.5);
    const across = (at - middle) / half;

    if (Math.abs(across) > 1) continue;

    const isLedge = down % 4.5 < 0.8 && crack > 0.35;

    context.fillStyle = tones[Math.min(2, sideOf(across, crack) + (isLedge ? 1 : 0))]!;
    context.fillRect(x, y, 1, 1);
  }

  // Grass on top hangs over the edge.
  const blade = noise(Math.round(at * 3) + seed);

  context.fillStyle = blend(colors.near, colors.ground, 0.25);
  context.fillRect(
    x,
    Math.round(ground - blade * 2.5 * scale),
    1,
    Math.round((3 + blade * 5) * scale),
  );
  context.fillStyle = colors.nearLit;
  context.fillRect(x, Math.round(ground - blade * 2.5 * scale), 1, 1);
}
