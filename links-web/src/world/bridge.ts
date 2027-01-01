import { blend } from "./color";
import { nearColors, paintNearTower } from "./canyon";
import { fraction } from "./math";
import type { Row } from "./strip";
import type { View } from "./view";

/** From one tower to the next, and how wide a tower is, in units of Pyro. */
export const SPAN = 236;
export const TOWER = 56;

/** How deep the bridge hangs, and how high its ropes are. */
const SAG = 8;
const RAIL = 21;

/** The pennants have the colors of dawn. */
const PENNANTS = ["#ffd447", "#ff9a5c", "#ff5c9f", "#7d4cc4", "#ffffff"];

/** The near towers, on which the bridges hang. */
export const nearTowers = (view: View, scale: number): Row => ({
  name: "near towers",
  speed: 1,

  colors: nearColors,

  paint: () => (x, put) => {
    const at = x / scale;
    const seed = Math.floor(at / SPAN);
    const on = at - seed * SPAN;

    if (on <= TOWER) paintNearTower(put, view, scale, { x, at: on, wide: TOWER, seed });
  },
});

/** Bridges of rope and wood that link one tower to the next. They hang, give way, and swing. */
export class Bridge {
  /** From 0, at rest, to 1, just shaken. */
  swing = 0;

  /** How deep the planks lie below the ground at the place AT of the way, in units. */
  depthAt(at: number, time: number, load?: number): number {
    const over = this.overAt(at);

    if (over === undefined) return 0;

    const hang = 4 * over * (1 - over);
    const wave = Math.sin(at * 0.085 - time * 10) * this.swing * 5;
    const press = load === undefined ? 0 : 2 * Math.exp(-(((at - load) / 26) ** 2));

    return hang * (SAG + wave + press);
  }

  /** How far over the bridge a place is, from 0 to 1, or nothing on a tower. */
  private overAt(at: number): number | undefined {
    const on = fraction(at / SPAN) * SPAN;

    return on < TOWER ? undefined : (on - TOWER) / (SPAN - TOWER);
  }

  /** Planks, and the ropes behind Pyro. WAY is how far the left edge has come, SCALE how many
   * cells a unit has, and LOAD where Pyro stands. */
  drawBehind(view: View, way: number, scale: number, time: number, load: number) {
    const { brush, width, ground, colors } = view;
    const wood = blend("#a3546b", colors.near, 0.25 + view.night * 0.35);
    const light = blend("#ffb27a", colors.near, 0.1 + view.night * 0.5);
    const rope = blend("#8a3f63", colors.near, 0.1 + view.night * 0.1);
    const under = blend("#6b2f55", colors.near, 0.25 + view.night * 0.35);

    const from = Math.floor(way / 4) * 4;
    const to = way + width / scale + 4;
    const yOf = (at: number) => ground + this.depthAt(at, time, load) * scale;
    const xOf = (at: number) => (at - way) * scale;

    this.drawRope(view, way, scale, rope, (at, over) => yOf(at) - railAt(over) * scale);

    for (let at = from; at < to; at += 4) {
      const over = this.overAt(at);

      if (over === undefined) continue;

      const number = Math.round(at / 4);

      // Every sixth plank holds the rope, and a pennant hangs between two of them.
      if (number % 6 === 0) {
        brush.color = rope;
        brush.dot(xOf(at), yOf(at) - railAt(over) * scale, 1, railAt(over) * scale);
      } else if (number % 6 === 3) {
        this.drawPennant(view, xOf(at), yOf(at) - railAt(over) * scale, scale, number, time);
      }

      brush.color = wood;
      brush.dot(xOf(at), yOf(at), 3.2 * scale, 2.4 * scale);
      brush.color = light;
      brush.dot(xOf(at), yOf(at), 3.2 * scale, 0.8 * scale);
      brush.color = under;
      brush.dot(xOf(at), yOf(at) + 1.7 * scale, 3.2 * scale, 0.7 * scale);
    }

    this.drawRope(view, way, scale, under, (at) => yOf(at) + 2.4 * scale);
    this.drawPosts(view, way, scale, wood, light);
  }

  /** The rope before Pyro hangs low, so that it hides little. */
  drawInFront(view: View, way: number, scale: number, time: number, load: number) {
    const rope = blend("#fff0cc", view.colors.near, view.night * 0.4);

    this.drawRope(
      view,
      way,
      scale,
      rope,
      (at, over) => view.ground + (this.depthAt(at, time, load) - railAt(over) * 0.36 + 2) * scale,
    );
  }

  private drawRope(
    { brush, width }: View,
    way: number,
    scale: number,
    color: string,
    yAt: (at: number, over: number) => number,
  ) {
    brush.color = color;

    let before: number | undefined;

    for (let x = 0; x < width; x += 1) {
      const at = way + x / scale;
      const over = this.overAt(at);

      if (over === undefined) {
        before = undefined;
        continue;
      }

      const y = Math.round(yAt(at, over));
      const top = Math.min(y, before ?? y);

      brush.dot(x, top, 1, Math.max(1, Math.abs(y - (before ?? y)), scale * 0.6));
      before = y;
    }
  }

  private drawPennant(
    { brush, colors, night }: View,
    x: number,
    y: number,
    scale: number,
    number: number,
    time: number,
  ) {
    const color = PENNANTS[Math.abs(Math.round(number / 6)) % PENNANTS.length]!;
    const lit = blend(color, colors.near, night * 0.25);
    const shade = blend(lit, "#5c1350", 0.28);
    const half = Math.round(2.7 * scale);
    const high = Math.round(7 * scale);
    const blow = Math.sin(time * 2.4 + number) * 1.6 * scale;

    for (let down = 0; down < high; down += 1) {
      const t = down / high;
      const reach = Math.round(half * (1 - t));
      const middle = Math.round(x + blow * t * t);

      brush.color = lit;
      brush.dot(middle - reach, y + down + 1, reach * 2 + 1);
      brush.color = shade;
      brush.dot(middle - reach, y + down + 1, reach || 1);
    }
  }

  private drawPosts(view: View, way: number, scale: number, wood: string, light: string) {
    const { brush, ground, width } = view;
    const first = Math.floor(way / SPAN);

    for (let index = first; index * SPAN < way + width / scale + SPAN; index += 1) {
      for (const at of [index * SPAN + TOWER - 2, index * SPAN + SPAN + 1]) {
        const x = (at - way) * scale;
        const top = ground - (RAIL + 4) * scale;

        brush.color = wood;
        brush.dot(x - 1.5 * scale, top, 3 * scale, (RAIL + 6) * scale);
        brush.color = light;
        brush.dot(x + 0.5 * scale, top, scale, (RAIL + 6) * scale);
        brush.dot(x - 2.2 * scale, top, 4.4 * scale, 1.6 * scale);
      }
    }
  }
}

/** The ropes come down towards the middle of a bridge. */
const railAt = (over: number) => RAIL - 4 * over * (1 - over) * 5;
