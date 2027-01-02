import { clamp, mix, spline } from "./math";
import { colorAnimal, type Frame, type Toned, toneAnimal } from "./raptor";
import { DARKEST, flat, limb, type Part, shade } from "./raptor/parts";
import { type Coat, EMPTY, ink, LINE, palette } from "./raptor/skins";
import { type Joint, oval } from "./shapes";
import { createCanvas } from "./stamp";
import type { View } from "./view";

const COAT: Coat = {
  pink: ["#f0dcff", "#b18be8", "#8a5fd0", "#6a43b0", "#4b2c8a", "#1c0c42"],
  violet: ["#a07ae0", "#7248bd", "#58359f", "#432683", "#301866", "#1c0c42"],
  cream: ["#fff3f8", "#ffd9ea", "#f4b6d8", "#cf8cc4", "#94609f", "#1c0c42"],
};

/** Its back lies at the height 0, and it looks to the right. Pyro stands here when nothing moves. */
export const SEAT = 50;

/** How far its nose reaches. */
export const REACH = 139;

/** From here to there Pyro can walk on its back. */
export const WALK = [38, 61] as const;

/** From the tip of the tail to its root. */
const TAIL: readonly Joint[] = [
  [-82, 5, 0.6],
  [-79, 11.5, 1.3],
  [-69, 17.5, 2.1],
  [-54, 21, 3.1],
  [-38, 22.5, 4.3],
  [-22, 22, 6],
  [-6, 21.5, 8.6],
  [9, 20.5, 12.6],
];

const TRUNK: readonly Joint[] = [
  [24, 21.5, 18.5],
  [42, 24, 23.6],
  [60, 23, 22.4],
  [75, 16.5, 16],
];

/** From the shoulders up and over the head to the nose, so the head is the end of the neck. */
const NECK: readonly Joint[] = [
  [87, 5, 11],
  [95, -9, 8],
  [99, -23, 6.5],
  [102, -36, 5.8],
  [105.5, -46, 6.6],
  [112.5, -50.6, 8.4],
  [119, -48.9, 8],
  [123.5, -47.2, 7],
  [126.4, -46.4, 6.2],
];

/** How many of those belong to the head. */
const HEAD = 5;

/** Left and right of these the body never moves, so it is painted once. */
const TAIL_CUT = 4;
const NECK_CUT = 56;

const FRAMES = {
  tail: { left: -90, top: -16, width: TAIL_CUT + 90, height: 70 },
  body: { left: TAIL_CUT, top: -16, width: NECK_CUT - TAIL_CUT, height: 70 },
  neck: { left: NECK_CUT, top: -72, width: 84, height: 126 },
} as const satisfies Record<string, Frame>;

/** Each part is painted so many cells wider than it is shown, because its outline needs neighbors. */
const MARGIN = 2;

/** FRAME on whole cells at SCALE, an even number of them from the seat, so that all checkerboards meet. */
function fitted({ left, top, width, height }: Frame, scale: number): Frame {
  const even = (value: number) => Math.round((value * scale) / 2) * 2;
  const [fromX, toX] = [even(left) - MARGIN, even(left + width) + MARGIN];
  const [fromY, toY] = [even(top) - MARGIN, even(top + height) + MARGIN];

  return {
    left: fromX / scale,
    top: fromY / scale,
    width: (toX - fromX) / scale,
    height: (toY - fromY) / scale,
  };
}

/** In how many steps the neck rises and the tail swings. Each is painted once. */
const RISES = 12;
const SWINGS = 8;

/** How a part of it is held: all from 0 to 1. */
interface Hold {
  /** How high it holds its head. */
  up?: number;
  /** Where the tail is in its swing. */
  swing?: number;
  blinks?: boolean;
}

/** The whole animal, from the tip of its tail to its nose. */
function jointsOf({ up = 0, swing = 0.5 }: Hold): Joint[] {
  const tail = TAIL.map(([x, y, radius], index): Joint => {
    const far = Math.max(0, 1 - index / 5) ** 1.6;

    return [x + (swing - 0.5) * far * 5, y - (swing - 0.5) * far * 11, radius];
  });

  const neck = NECK.map(([x, y, radius], index): Joint => {
    const far = clamp(index / (NECK.length - HEAD)) ** 1.4;
    const nose = clamp((index - (NECK.length - HEAD)) / (HEAD - 1));

    return [x - far * up * 3, y - far * up * 9 - nose * up * 4, radius];
  });

  return [...tail, ...TRUNK, ...neck];
}

/** Where on the whole line the joint INDEX of the neck lies, from 0 to 1. */
const alongNeck = (index: number) =>
  (TAIL.length + TRUNK.length + index) / (TAIL.length + TRUNK.length + NECK.length - 1);

const THROAT = alongNeck(2);
const JAW = alongNeck(4.6);

/** Skin in one piece: broad stripes that begin at the back, and a pale belly, which ends at the throat
 * and begins again below the jaw. */
function skin(hold: Hold): Part {
  return limb(
    jointsOf(hold),
    190,
    ({ along, across, distance, out, normalX, normalY }, dither) => {
      if (out > 1) return EMPTY;

      const isHead = along > JAW;
      const tone = shade(normalY * 0.93 - normalX * (isHead ? 0.1 : 0.3), dither);

      // Below the curve, however it turns. Towards the throat the pale skin gets narrow.
      const low = -across;
      const narrow = clamp((along - THROAT + 0.14) / 0.2);
      const jaw = mix(1.02, 0.44, clamp((along - JAW) / 0.09));
      const belly = isHead ? jaw : mix(0.58, 1.02, narrow);

      if (low > belly) return ink("cream", shade(low * 0.5 - normalX * 0.2 + 0.02, dither));
      if (isHead) return ink("pink", tone);

      const at = distance / 10.5;
      const stripe = Math.floor(at);
      const deep = [0.05, -0.4, -0.15][stripe % 3]!;
      const wide = 0.24 * clamp((deep - low) / (deep + 1));
      const fades = along > alongNeck(3.4);

      return !fades && Math.abs(at - stripe - 0.5) < wide
        ? ink("violet", Math.min(DARKEST, tone + 1))
        : ink("pink", tone);
    },
    { casts: true },
  );
}

/** A folded leg, of which the trees show no more than the upper end. */
const thigh = (x: number, top: number, wide: number) =>
  limb(
    [
      [x, top, wide],
      [x + 9, top + 9, wide * 1.02],
      [x + 15, top + 32, wide * 0.9],
    ],
    14,
    ({ out, normalX, normalY }, dither) =>
      out > 1 ? EMPTY : ink("pink", shade(normalY * 0.5 - normalX * 0.34 + 0.08, dither)),
    { outlined: true },
  );

/** Large eyes, a blush, and a smile, on a head whose line runs through JOINTS. */
function face(joints: readonly Joint[], blinks: boolean): Part[] {
  const [, crown, cheek, muzzle, nose] = joints.slice(-HEAD) as [Joint, Joint, Joint, Joint, Joint];

  const smile = limb(
    [
      [nose[0] + 4.8, nose[1] + 1.4, 0.45],
      [muzzle[0] - 0.5, muzzle[1] + 3.3, 0.5],
      [cheek[0] - 1.5, cheek[1] + 3.6, 0.5],
      [cheek[0] - 5, cheek[1] + 1.2, 0.5],
    ],
    60,
    ({ out }) => (out > 1 ? EMPTY : ink("violet", LINE)),
  );

  const blush = flat("cream", 2, oval(crown[0] - 0.6, crown[1] + 4, 2, 1.1));
  const eyeX = crown[0] + 3.2;
  const eyeY = crown[1] - 1.9;

  const closed = limb(
    [
      [eyeX - 2.4, eyeY + 0.2, 0.5],
      [eyeX, eyeY + 1.6, 0.55],
      [eyeX + 2.4, eyeY + 0.2, 0.5],
    ],
    20,
    ({ out }) => (out > 1 ? EMPTY : ink("violet", LINE)),
  );

  const eye = blinks
    ? [closed]
    : [
        flat("violet", LINE, oval(eyeX, eyeY, 2.7, 2.9)),
        flat("eye", 2, oval(eyeX + 0.1, eyeY + 0.2, 2, 2.1)),
        flat("violet", LINE, oval(eyeX + 0.3, eyeY + 0.1, 1.4, 1.9)),
        flat("eye", 0, oval(eyeX + 0.8, eyeY - 0.9, 0.8, 0.8)),
      ];

  return [smile, blush, ...eye, flat("violet", LINE, oval(nose[0] + 1.4, nose[1] - 2.6, 0.9, 0.6))];
}

const PARTS: Record<keyof typeof FRAMES, (hold: Hold) => Part[]> = {
  tail: (hold) => [skin(hold)],
  body: (hold) => [skin(hold), thigh(18, 30, 13)],
  neck: (hold) => [skin(hold), thigh(68, 34, 9), ...face(jointsOf(hold), hold.blinks ?? false)],
};

/** How high its back is at X: 0 on top, and more below. */
export function backAt(x: number): number {
  const joints = jointsOf({});
  let high = Infinity;

  for (let at = 1; at < joints.length - 2; at += 0.05) {
    const index = Math.floor(at);
    const four = joints.slice(index - 1, index + 3);

    const value = (part: 0 | 1 | 2) =>
      spline(four.map((joint) => joint[part]) as [number, number, number, number], at - index);

    const wide = x - value(0);
    const radius = value(2);

    if (Math.abs(wide) < radius) {
      high = Math.min(high, value(1) - Math.sqrt(radius * radius - wide * wide));
    }
  }

  return high;
}

/** A giant that rests among the trees. */
export class LongNeck {
  /** From 0, at rest, to 1, with its head raised. */
  private up = 0;
  private raisedFor = 0;

  /** What was painted at this size, and the same in this light. */
  private readonly toned = new Map<string, Toned>();
  private readonly painted = new Map<string, HTMLCanvasElement>();
  private size = 0;
  private light = "";

  /** Raises its head for so many SECONDS. */
  raise(seconds: number) {
    this.raisedFor = seconds;
  }

  rest() {
    this.up = 0;
    this.raisedFor = 0;
  }

  /** At rest its head sways a little with its breath. */
  update(step: number, time: number) {
    this.raisedFor -= step;

    const goal = this.raisedFor > 0 ? 1 : 0.17 - Math.cos(time * 0.55) * 0.17;

    this.up = clamp(this.up + clamp((goal - this.up) * 2.5, -1, 1) * step * 1.2);
  }

  /** Paints what the first picture needs, and tells whether anything was missing. */
  warm(view: View, scale: number): boolean {
    this.follow(view, scale);

    const missing = (["body", "tail", "neck"] as const).find(
      (part) => !this.painted.has(nameOf(part, {})),
    );

    if (missing) this.picture(view, scale, missing, {});

    return missing !== undefined;
  }

  /** X is where its seat is, and GROUND how high that is. */
  draw(view: View, x: number, ground: number, scale: number, time: number, still: boolean) {
    this.follow(view, scale);

    const swing = still ? 0.5 : 0.5 + Math.sin(time * 0.8) * 0.5;

    const holds = {
      tail: { swing: Math.round(swing * SWINGS) / SWINGS },
      body: {},
      neck: { up: Math.round(this.up * RISES) / RISES, blinks: !still && time % 4.1 < 0.16 },
    };

    for (const part of ["tail", "body", "neck"] as const) {
      const { left, top } = fitted(FRAMES[part], scale);
      const picture = this.picture(view, scale, part, holds[part]);

      const [wide, high] = [picture.width - MARGIN * 2, picture.height - MARGIN * 2];
      const toX = Math.round(x - SEAT * scale) + Math.round(left * scale) + MARGIN;
      const toY = ground + Math.round(top * scale) + MARGIN;

      // Each begins where the one beside it ends.
      view.context.drawImage(picture, MARGIN, MARGIN, wide, high, toX, toY, wide, high);
    }
  }

  /** Forgets what was painted for another size or another light. */
  private follow(view: View, scale: number) {
    if (scale !== this.size) this.toned.clear();
    if (scale !== this.size || view.light !== this.light) this.painted.clear();

    this.size = scale;
    this.light = view.light;
  }

  private picture(view: View, scale: number, part: keyof typeof FRAMES, hold: Hold) {
    const name = nameOf(part, hold);
    const known = this.painted.get(name);

    if (known) return known;

    const toned =
      this.toned.get(name) ?? toneAnimal(PARTS[part](hold), scale, fitted(FRAMES[part], scale));
    const context = createCanvas(toned.width, toned.height);

    context.putImageData(colorAnimal(toned, palette(view.night, COAT)), 0, 0);

    this.toned.set(name, toned);
    this.painted.set(name, context.canvas);

    return context.canvas;
  }
}

const nameOf = (part: string, { up = 0, swing = 0.5, blinks = false }: Hold) =>
  [part, up, swing, blinks].join(" ");
