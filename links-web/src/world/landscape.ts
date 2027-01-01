import { clamp } from "./math";
import { Particles } from "./particles";
import { type Forest, drawBlades, drawMeadow, drawPalms, forestRow, paintPalm } from "./plants";
import { drawLights, type Lights, paintSky, type Place, placeLights } from "./sky";
import { Strips } from "./strip";
import { type Easel, type Fitting, View } from "./view";
import { paintVolcano, Volcano } from "./volcano";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
  /** How far across the volcano stands, as a part of the width. */
  volcano: Fitting;
}

/** The three rows of hills, from the farthest to the nearest. */
const FORESTS = {
  hill: {
    layer: "hill",
    base: 0.8,
    hills: 0.035,
    length: 40,
    speed: 0.16,
    seed: 1,
    crown: 9,
  },
  wood: {
    layer: "wood",
    base: 0.86,
    hills: 0.03,
    length: 30,
    speed: 0.32,
    seed: 4,
    crown: 13,
  },
  near: {
    layer: "near",
    base: 0.95,
    hills: 0.012,
    length: 22,
    speed: 0.55,
    seed: 7,
    crown: 8,
  },
} as const satisfies Record<string, Forest>;

/** How to paint each picture that only changes with the size and the light. */
const PAINTERS = {
  sky: paintSky,
  mountain: paintVolcano,
  "palm 0": (easel: Easel) => paintPalm(easel, 0),
  "palm 1": (easel: Easel) => paintPalm(easel, 1),
  "palm 2": (easel: Easel) => paintPalm(easel, 2),
};

type Name = keyof typeof PAINTERS;

const PALMS = ["palm 0", "palm 1", "palm 2"] as const;

type Pictures = Map<Name, HTMLCanvasElement>;

/** The world behind the raptor: sky, sun and moon, a volcano, forests, and a meadow. */
export class Landscape {
  readonly view: View;
  readonly volcano: Volcano;
  readonly particles = new Particles();
  private readonly strips = new Strips();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  /** Each picture is painted when it is seen for the first time. */
  private readonly painted: Pictures = new Map();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
    this.volcano = new Volcano(options.volcano);
  }

  /** Whole screen pixels for each pixel of the picture, so that each is a perfect square. */
  fit(cell: number) {
    const frame = this.view.canvas.parentElement;

    if (!frame) return;

    const width = Math.max(40, Math.ceil(frame.clientWidth / cell));
    const height = Math.max(40, Math.ceil(frame.clientHeight / cell));

    const { view } = this;

    if (width !== view.width || height !== view.height || cell !== view.cell) this.painted.clear();

    view.resize({
      cell,
      width,
      height,
      unit: clamp(height / 150, 1, 2.6),
      ground: height - Math.round(height * 0.1),
    });
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
  }

  get crater(): Place {
    return this.volcano.crater(this.view, this.picture("mountain"));
  }

  /** Brings the colors up to date. */
  private light() {
    this.view.prepare(() => this.painted.clear());
  }

  private picture(name: Name): HTMLCanvasElement {
    const canvas = this.painted.get(name) ?? PAINTERS[name](this.view);

    this.painted.set(name, canvas);

    return canvas;
  }

  /** Paints one picture that is missing in this light, and tells whether there was one, so that a page
   * can begin without one long pause. */
  warm(): boolean {
    this.light();

    const missing = (Object.keys(PAINTERS) as Name[]).find((name) => !this.painted.has(name));

    if (missing) this.picture(missing);

    return missing !== undefined;
  }

  /** What lies behind the raptor. */
  drawBehind(time: number, moving: boolean) {
    const { view } = this;

    this.light();
    view.context.drawImage(this.picture("sky"), 0, 0);
    drawLights(view, this.lights, time);
    this.volcano.draw(view, this.picture("mountain"), moving);
    this.particles.drawStones(view);

    this.strips.draw(view, forestRow(FORESTS.hill));
    this.strips.draw(view, forestRow(FORESTS.wood));

    drawPalms(
      view,
      PALMS.map((name) => this.picture(name)),
    );

    this.strips.draw(view, forestRow(FORESTS.near));
    drawMeadow(view, this.strips);
  }

  /** What lies in front of it: the grass around its feet, and all that flies. */
  drawInFront(x: number, reach: number, time: number) {
    drawBlades(this.view, x, reach);
    this.particles.draw(this.view, time);
  }
}
