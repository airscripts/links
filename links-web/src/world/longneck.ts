import { clamp, mix } from "./math";
import { colorAnimal, type Toned, toneAnimal } from "./raptor";
import { DARKEST, flat, light, limb, type Part, shade } from "./raptor/parts";
import { type Coat, EMPTY, ink, LINE, palette } from "./raptor/skins";
import { type Joint, oval } from "./shapes";
import { createCanvas } from "./stamp";
import type { View } from "./view";

const COAT: Coat = {
  pink: ["#f0dcff", "#b18be8", "#8a5fd0", "#6a43b0", "#4b2c8a", "#1c0c42"],
  violet: ["#a07ae0", "#7248bd", "#58359f", "#432683", "#301866", "#1c0c42"],
  cream: ["#fff3f8", "#ffd9ea", "#f4b6d8", "#cf8cc4", "#94609f", "#1c0c42"],
};

/** The stage on which it stands is the one of Pyro, and this is where the raptor code puts its ground,
 * with the room above. Its back lies at the height 0. */
const STAGE = { left: -40, top: -40 };

/** Where Pyro stands on its back, and where its neck ends, on the stage. */
export const SEAT = 46;
export const REACH = 140;

/** The neck from the shoulders to the head, at rest and raised. */
const REST: readonly Joint[] = [
  [64, 30, 27],
  [88, 25, 17.5],
  [109, 20, 11.5],
  [124, 9, 9.4],
  [127, -4, 8.2],
  [121, -13, 7.4],
];

const RAISED: readonly Joint[] = [
  [64, 30, 27],
  [88, 23, 17.5],
  [109, 14, 11.5],
  [124, 0, 9.4],
  [128, -14, 8.2],
  [122, -25, 7.4],
];

/** In how many steps the neck rises. Each is painted once. */
const STEPS = 14;

/** Skin with a pale belly, and broad stripes that begin at the back. */
const hide =
  (apart = 0, belly = 0.56) =>
  (...[at, dither]: Parameters<Parameters<typeof limb>[2]>) => {
    if (at.out > 1) return EMPTY;

    if (at.normalY > belly) {
      const tone = shade(at.normalY * 0.93 - at.normalX * 0.3 - 0.42, dither);

      return ink("cream", tone);
    }

    const tone = light(at, dither);

    if (!apart) return ink("pink", tone);

    const stripe = Math.floor(at.distance / apart);
    const deep = [0.1, -0.35, -0.1][stripe % 3]!;
    const wide = 0.25 * clamp((deep - at.normalY) / (deep + 1));

    return Math.abs(at.distance / apart - stripe - 0.5) < wide
      ? ink("violet", Math.min(DARKEST, tone + 1))
      : ink("pink", tone);
  };

/** Its body without the neck. Treetops hide what lies below. */
function body(): Part[] {
  const leg = (x: number, top: number, wide: number) =>
    limb(
      [
        [x + 2, top, wide * 0.8],
        [x, top + 14, wide],
        [x - 2, top + 30, wide * 0.76],
        [x - 1, top + 46, wide * 0.56],
      ],
      30,
      hide(0, 2),
      { casts: true, outlined: true },
    );

  return [
    limb(
      [
        [6, 28, 27],
        [-10, 25, 17],
        [-22, 29, 10],
        [-31, 38, 6.4],
        [-36, 50, 3.6],
      ],
      40,
      hide(15),
    ),
    limb(
      [
        [-4, 32, 25],
        [12, 34, 32],
        [32, 34.5, 34.5],
        [54, 34, 34],
        [70, 34, 31],
        [82, 35, 24],
      ],
      60,
      hide(15),
      { casts: true },
    ),
    leg(4, 26, 15),
    leg(70, 32, 13),
  ];
}

/** Its neck and its head, which looks back at who stands on it. */
function neck(up: number, isBlinking: boolean): Part[] {
  const joints = REST.map((rest, index): Joint => {
    const raised = RAISED[index]!;

    return [mix(rest[0], raised[0], up), mix(rest[1], raised[1], up), rest[2]];
  });

  const [headX, headY] = joints.at(-1)!;
  const tilt = mix(0.02, -0.16, up);

  /** A place on the head, where AHEAD runs to the nose. */
  const at = (ahead: number, down: number): [number, number] => [
    headX - ahead * Math.cos(tilt) + down * Math.sin(tilt),
    headY + down * Math.cos(tilt) + ahead * Math.sin(tilt),
  ];

  const joint = (ahead: number, down: number, radius: number): Joint => [
    ...at(ahead, down),
    radius,
  ];

  const skull = limb(
    [
      joint(-4, 0.6, 6.6),
      joint(2, -2.2, 8),
      joint(8, -1.6, 7),
      joint(15, 1, 5),
      joint(22, 1.6, 4.6),
    ],
    30,
    ({ out, normalX, normalY }, dither) =>
      out > 1 ? EMPTY : ink("pink", shade(normalY * 0.93 + normalX * 0.2, dither)),
    { casts: true, outlined: true },
  );

  const chin = limb(
    [joint(0, 4.6, 4), joint(9, 6, 4), joint(17, 6.4, 3.4), joint(22, 6, 2.6)],
    20,
    ({ out, normalY }, dither) =>
      out > 1 ? EMPTY : ink("cream", shade(normalY * 0.9 - 0.3, dither)),
  );

  // The corner of its mouth goes up, because it is a friendly one.
  const smile = limb(
    [joint(25, 4.6, 0.9), joint(16, 4.8, 0.9), joint(8, 3.6, 0.9), joint(4.6, 1.6, 0.8)],
    70,
    ({ out }) => (out > 1 ? EMPTY : ink("violet", LINE)),
  );

  const [eyeX, eyeY] = at(7, -3);

  const eye = isBlinking
    ? [flat("violet", LINE, oval(eyeX, eyeY + 0.6, 2.6, 0.6))]
    : [
        flat("violet", LINE, oval(eyeX, eyeY, 2.9, 2.7)),
        flat("eye", 2, oval(eyeX, eyeY, 2.1, 1.9)),
        flat("violet", LINE, oval(eyeX - 0.5, eyeY, 1.1, 1.8)),
        flat("eye", 0, oval(eyeX + 0.5, eyeY - 0.8, 0.7, 0.7)),
      ];

  return [
    limb(joints, 60, hide(13), { casts: true }),
    chin,
    skull,
    smile,
    ...eye,
    flat("violet", LINE, oval(...at(21, -0.6), 0.9, 0.7)),
  ];
}

/** The giant that carries Pyro over the valley. */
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

  update(step: number) {
    this.raisedFor -= step;

    const goal = this.raisedFor > 0 ? 1 : 0;

    this.up = clamp(this.up + clamp((goal - this.up) * 2, -1, 1) * step * 1.3);
  }

  /** Paints what the first picture needs, and tells whether anything was missing. */
  warm(view: View, scale: number): boolean {
    this.follow(view, scale);

    if (!this.painted.has("body")) {
      this.picture(view, scale, "body", body);

      return true;
    }

    if (this.painted.has("neck 0")) return false;

    this.picture(view, scale, "neck 0", () => neck(0, false));

    return true;
  }

  /** X is where Pyro stands on its back, and GROUND how high that is. */
  draw(view: View, x: number, ground: number, scale: number, time: number) {
    this.follow(view, scale);

    const step = Math.round(this.up * STEPS);
    const isBlinking = time % 4.1 < 0.16;
    const name = `neck ${step}${isBlinking ? " blinking" : ""}`;
    const left = Math.round(x + (STAGE.left - SEAT) * scale);
    const top = Math.round(ground + STAGE.top * scale);

    for (const picture of [
      this.picture(view, scale, name, () => neck(step / STEPS, isBlinking)),
      this.picture(view, scale, "body", body),
    ]) {
      view.context.drawImage(picture, left, top);
    }
  }

  /** Forgets what was painted for another size or another light. */
  private follow(view: View, scale: number) {
    if (scale !== this.size) this.toned.clear();
    if (scale !== this.size || view.light !== this.light) this.painted.clear();

    this.size = scale;
    this.light = view.light;
  }

  private picture(view: View, scale: number, name: string, parts: () => Part[]) {
    const known = this.painted.get(name);

    if (known) return known;

    const toned = this.toned.get(name) ?? toneAnimal(parts(), scale);
    const context = createCanvas(toned.width, toned.height);

    context.putImageData(colorAnimal(toned, palette(view.night, COAT)), 0, 0);

    this.toned.set(name, toned);
    this.painted.set(name, context.canvas);

    return context.canvas;
  }
}
