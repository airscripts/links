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

/** Which tone of its layer a place on a tower has: 0 lit, 1 plain, 2 dark. ACROSS runs from -1, the
 * left edge, to 1. Columns of stone of different width stand side by side, each broken at other heights. */
function stoneAt(across: number, x: number, down: number, seed: number): number {
  const way = x + Math.sin(down / 9 + seed) * 1.1 + Math.sin(down / 3.7 + seed * 2) * 0.4;
  const column = Math.floor(way / 4.6);
  const inside = way / 4.6 - column;
  const own = noise(column + seed * 31);
  const isCrack = inside < 0.2 && own > 0.25;

  const block = 7 + own * 9;
  const at = (down + own * 40) % block;
  const isBreak = at < 1 && own > 0.15 && inside < 0.45 + own * 0.5;

  const light = across + (own - 0.5) * 0.75 + (inside - 0.5) * 0.35;
  const tone = light > 0.42 ? 0 : light > -0.3 ? 1 : 2;

  return Math.min(2, tone + (isCrack || isBreak ? 1 : 0) - (at >= 1 && at < 2 && isCrack ? 1 : 0));
}

export const towerRow = (towers: Towers): Row => ({
  name: `towers ${towers.layer}`,
  speed: towers.speed,

  paint: (easel) => {
    const { height, unit, colors } = easel;
    const { layer, gap, seed } = towers;
    const tones = [colors[`${layer}Lit`], colors[layer], colors[`${layer}Dark`]] as const;
    const leaf = blend(colors[layer], colors.near, 0.35);
    const leaves = [
      blend(colors[`${layer}Lit`], colors.sun, 0.2),
      blend(leaf, colors[`${layer}Lit`], 0.4),
      leaf,
      blend(leaf, colors.near, 0.4),
    ] as const;

    return (context, from, to) => {
      for (let x = from; x < to; x += 1) {
        const near = Math.floor(x / (gap * unit));

        for (let index = near - 1; index <= near + 1; index += 1) {
          const tower = towerAt(easel, towers, index);
          const { middle, half, top } = tower;

          if (Math.abs(x - middle) > half * 1.45) continue;

          for (let y = Math.round(top); y < height; y += 1) {
            const down = (y - top) / unit;
            const isLeft = x < middle;
            const ledge = noise(Math.floor(down / 9 + (isLeft ? 0 : 0.5)) + index * 13 + seed);
            const wide = half * (0.8 + ledge * 0.14 + clamp((y - top) / height) * 0.3);
            const across = (x - middle) / wide;

            if (Math.abs(across) > 1) continue;

            // The wood on top throws a shade on the stone.
            const isShaded = down < 5 || (down < 8 && ((x + y) & 1) === 0);
            const tone = stoneAt(across, x / unit, down, index * 7 + seed) + (isShaded ? 1 : 0);

            context.fillStyle = tones[Math.min(2, tone)]!;
            context.fillRect(x, y, 1, 1);
          }

          paintWood(context, x, tower, index);
        }
      }
    };

    /** Treetops of different size, each lit on the side of the sun, and vines below the edge. */
    function paintWood(
      context: CanvasRenderingContext2D,
      x: number,
      { middle, half, top }: Tower,
      index: number,
    ) {
      const size = 5 * unit;
      const first = Math.round((x - middle) / size);
      const trees: { x: number; y: number; radius: number }[] = [];

      for (let tree = first - 3; tree <= first + 3; tree += 1) {
        const own = noise(tree * 5 + index * 11 + seed);
        const center = tree * size + (noise(tree + index * 9) - 0.5) * size * 0.7;
        const edge = Math.abs(center) / half;

        if (edge > 1) continue;

        trees.push({
          x: middle + center,
          y: top - own * 3.5 * unit * (1 - edge * 0.6),
          radius: size * (0.75 + own * 0.65) * (1 - edge * 0.25),
        });
      }

      const vine = vineAt(x, Math.max(3, Math.round(2.6 * unit)), index + seed);

      if (vine > 0 && Math.abs(x - middle) < half * 0.85) {
        context.fillStyle = leaves[3];
        context.fillRect(x, Math.round(top), 1, Math.round(vine * 12 * unit));
      }

      const highest = Math.min(...trees.map((tree) => tree.y - tree.radius));
      const lowest = Math.max(...trees.map((tree) => tree.y + tree.radius * 0.6));

      for (let y = Math.floor(highest); y <= lowest; y += 1) {
        // The lowest tree that covers this place stands in front.
        let front: { across: number; up: number; y: number } | undefined;

        for (const tree of trees) {
          const across = (x - tree.x) / tree.radius;
          const up = (tree.y - y) / (tree.radius * (y < tree.y ? 0.9 : 0.6));

          if (across * across + up * up < 1 && (!front || tree.y > front.y)) {
            front = { across, up, y: tree.y };
          }
        }

        if (!front) continue;

        const light = front.across * 0.55 + front.up * 0.85 + (((x + y) & 1) - 0.5) * 0.28;

        context.fillStyle = leaves[light > 0.68 ? 0 : light > 0.3 ? 1 : light > -0.3 ? 2 : 3];
        context.fillRect(x, y, 1, 1);
      }
    }
  },
});

/** Where water falls from a tower of a row: its place, and where it begins. */
export function fallsOf(easel: View, towers: Towers): { x: number; top: number }[] {
  const { gap, speed } = towers;
  const shift = Math.round(easel.offset * speed);
  const first = Math.floor(shift / (gap * easel.unit)) - 1;
  const count = Math.ceil(easel.width / (gap * easel.unit)) + 3;

  return Array.from({ length: count }, (_, number) => first + number)
    .filter((index) => index % 3 === 0)
    .map((index) => {
      const { middle, half, top } = towerAt(easel, towers, index);

      return { x: Math.round(middle + half * 0.1 - shift), top: Math.round(top + easel.unit) };
    });
}

/** A bank of clouds that fills the canyon from TOP down. */
export const cloudRow = (name: string, top: number, speed: number, deep: number): Row => ({
  name,
  speed,
  band: [top - 0.12, 1],

  paint: ({ height, unit, colors, night }): PaintColumns => {
    const size = 17 * unit;
    const white = blend(colors.cloud, colors.hill, deep * 0.42);
    const soft = blend(blend(colors.cloud, colors.shade, 0.5), colors.hill, deep * 0.42);
    const plain = blend(colors.shade, colors.wood, deep * 0.5);
    const low = blend(colors.shade, colors.wood, 0.28 + deep * 0.5);
    const base = height * (top + 0.035);

    /** Large puffs with smaller ones on and between them, so that no two look alike. */
    const puffsNear = (x: number) => {
      const nearest = Math.floor(x / size);
      const puffs: { x: number; y: number; radius: number }[] = [];

      for (let puff = nearest - 2; puff <= nearest + 3; puff += 1) {
        const own = noise(puff * 3 + speed * 50);
        const radius = size * (0.42 + own * 0.68);
        const middle = (puff + (noise(puff + speed * 90) - 0.5) * 0.8) * size;

        puffs.push({ x: middle, y: base, radius });

        puffs.push({
          x: middle + (own - 0.5) * 2.4 * radius,
          y: base - radius * 0.3,
          radius: radius * (0.34 + noise(puff * 7 + speed) * 0.24),
        });
      }

      return puffs;
    };

    return (context, from, to) => {
      for (let x = from; x < to; x += 1) {
        const puffs = puffsNear(x).filter((puff) => Math.abs(x - puff.x) < puff.radius);
        const highest = Math.floor(
          Math.min(
            base,
            ...puffs.map((puff) => puff.y - Math.sqrt(puff.radius ** 2 - (x - puff.x) ** 2) * 0.8),
          ),
        );

        for (let y = highest; y < height; y += 1) {
          // Each puff is a ball with its light on the side of the sun.
          let light = -1;

          for (const puff of puffs) {
            const across = (x - puff.x) / puff.radius;
            const up = (puff.y - y) / (puff.radius * 0.8);

            if (up > -0.25 && across * across + up * up < 1) {
              light = Math.max(light, across * 0.45 + up * 0.95);
            }
          }

          const at = light + (((x + y) & 1) - 0.5) * 0.3;
          const sinks = (y - base) / (height * (night > 0.5 ? 0.08 : 0.1));

          context.fillStyle =
            at > 0.6 ? white : at > 0.24 ? soft : isDithered(clamp(sinks), x, y) ? low : plain;
          context.fillRect(x, y, 1, 1);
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
  const wide = Math.round(6 * unit);
  const high = height * 0.83 - top;
  const shade = blend(colors.shade, colors.mid, 0.25);

  for (let across = 0; across < wide; across += 1) {
    const isEdge = across === 0 || across === wide - 1;

    brush.color = isEdge ? colors.shade : colors.cloud;
    brush.dot(x + across, top + (isEdge ? 1 : 0), 1, high);

    if (noise(across * 7) < 0.3) continue;

    // Streaks run down, each at its own speed.
    const speed = (30 + noise(across) * 16) * unit;

    brush.color = shade;

    for (let streak = 0; streak < high; streak += 15 * unit) {
      const run = (streak + noise(across + 3) * 60 + time * speed) % high;

      brush.dot(x + across, top + run, 1, Math.min(high - run, (3 + noise(across * 3) * 4) * unit));
    }
  }

  // Spray rises where the water meets the clouds.
  for (let drop = 0; drop < 7; drop += 1) {
    const life = (time * 0.5 + noise(drop)) % 1;
    const radius = Math.round((1 + life * 3.4) * unit * (1 - life * 0.5));

    brush.disc(
      Math.round(x + wide * noise(drop + 5) + (noise(drop + 9) - 0.5) * life * 12 * unit),
      Math.round(top + high - life * 7 * unit),
      radius,
      drop % 2 ? colors.cloud : colors.shade,
    );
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
  const tones = [blend(colors.nearLit, colors.near, 0.3), colors.near, colors.nearDark] as const;
  const middle = wide / 2;

  for (let y = ground; y < height; y += 1) {
    const down = (y - ground) / scale;
    const ledge = noise(Math.floor(down / 8 + (at < middle ? 0 : 0.5)) + seed * 17);
    const rough = noise(Math.floor(down / 1.6) + seed * 5 + (at < middle ? 0 : 40));
    const half = middle - Math.min(1, down / 3) * (0.6 + ledge * 4.6 + rough * 1.5);
    const across = (at - middle) / half;

    if (Math.abs(across) > 1) continue;

    const isShaded = down < 5 || (down < 8 && ((x + y) & 1) === 0);

    context.fillStyle =
      tones[Math.min(2, stoneAt(across, at, down, seed * 7 + 3) + (isShaded ? 1 : 0))]!;
    context.fillRect(x, y, 1, 1);
  }

  const turf = blend(colors.near, colors.ground, 0.25);
  const vine = vineAt(x, Math.max(4, Math.round(2.4 * scale)), seed);

  context.fillStyle = turf;

  if (vine > 0 && at > 2 && at < wide - 2) {
    context.fillRect(x, ground, 1, Math.round(vine * 13 * scale));
  }

  // Pointed blades stand on the edge, and others hang over it.
  const high = bladeAt(x, 3, seed) * 4.6 * scale;
  const hangs = bladeAt(x + 1, 4, seed + 5) * 5 * scale;

  context.fillRect(x, Math.round(ground - high), 1, Math.round(high + 2 * scale + hangs));
  context.fillStyle = blend(colors.nearLit, colors.near, 0.2);
  context.fillRect(x, Math.round(ground - high), 1, high > 2 * scale ? 2 : 1);
}

/** How high a blade is in the column X, from 0 to 1, where each is WIDE columns across. */
function bladeAt(x: number, wide: number, seed: number) {
  const blade = Math.floor(x / wide);
  const across = (x - blade * wide + 0.5) / wide;

  return (0.25 + noise(blade * 7 + seed) * 0.75) * (1 - Math.abs(across * 2 - 1) * 0.75);
}

/** How long the vine in the column X is, from 0 to 1. Each hangs to a point, and not every place has one. */
function vineAt(x: number, wide: number, seed: number) {
  const vine = Math.floor(x / wide);
  const own = noise(vine * 3 + seed);

  if (own < 0.5) return 0;

  const out = Math.abs(x - vine * wide - (wide - 1) / 2) / (wide / 2);

  return own * Math.max(0, 1 - out * 1.15);
}
