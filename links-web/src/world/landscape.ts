import { Bridge, nearTowers } from "./bridge";
import { cloudRow, drawFall, towerRow, type Towers } from "./canyon";
import { clamp } from "./math";
import { Particles } from "./particles";
import { drawLights, type Lights, paintSky, placeLights } from "./sky";
import { Strips } from "./strip";
import { type Easel, type Fitting, View } from "./view";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
  /** How far across the waterfall stands, as a part of the width. */
  fall: Fitting;
}

/** The rows of towers, from the farthest to the nearest. */
const TOWERS = {
  far: { layer: "far", top: 0.5, differ: 0.2, gap: 52, wide: 30, speed: 0.05, seed: 3 },
  hill: { layer: "hill", top: 0.6, differ: 0.22, gap: 78, wide: 34, speed: 0.14, seed: 8 },
  wood: { layer: "wood", top: 0.72, differ: 0.2, gap: 128, wide: 40, speed: 0.3, seed: 5 },
} as const satisfies Record<string, Towers>;

/** The banks of clouds between them. */
const CLOUDS = {
  back: cloudRow("clouds back", 0.79, 0.09, 0),
  middle: cloudRow("clouds middle", 0.85, 0.2, 0.25),
  near: cloudRow("clouds near", 0.91, 0.38, 0.5),
  front: cloudRow("clouds front", 0.97, 1.15, 0.85),
} as const;

/** How to paint each picture that only changes with the size and the light. */
const PAINTERS = {
  sky: paintSky,
};

type Name = keyof typeof PAINTERS;

/** Screen cells for each unit of Pyro and of the bridge. */
export const scaleOf = ({ width, height, narrow }: Pick<Easel, "width" | "height" | "narrow">) =>
  Math.min(3.2, (height * 0.47) / 66, (width * (narrow ? 0.98 : 0.56)) / 142);

/** The world of Pyro: a canyon full of clouds, and a bridge from each tower to the next. */
export class Landscape {
  readonly view: View;
  readonly bridge = new Bridge();
  readonly particles = new Particles();
  private readonly strips = new Strips();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  /** Each picture is painted when it is seen for the first time. */
  private readonly painted = new Map<Name, HTMLCanvasElement>();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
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
      ground:
        height -
        Math.round(Math.min(height * 0.3, 36 * scaleOf({ width, height, narrow: width < 260 }))),
    });
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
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

  /** How far the left edge has come, in units of the bridge, and where Pyro stands on it. */
  private wayTo(x: number) {
    const scale = scaleOf(this.view);
    const way = Math.round(this.view.offset) / scale;

    return { scale, way, load: way + x / scale };
  }

  /** How deep the bridge lies below the ground under the place X, in cells. */
  depthAt(x: number, time: number) {
    const { scale, load } = this.wayTo(x);

    return this.bridge.depthAt(load, time, load) * scale;
  }

  /** What lies behind Pyro, who stands at X. */
  drawBehind(x: number, time: number) {
    const { view, strips } = this;
    const { scale, way, load } = this.wayTo(x);

    this.light();
    view.context.drawImage(this.picture("sky"), 0, 0);
    drawLights(view, this.lights, time);

    strips.draw(view, towerRow(TOWERS.far));
    drawFall(
      view,
      Math.round(view.width * view.choose(this.options.fall)),
      view.height * 0.5,
      time,
    );
    strips.draw(view, CLOUDS.back);
    strips.draw(view, towerRow(TOWERS.hill));
    strips.draw(view, CLOUDS.middle);
    strips.draw(view, towerRow(TOWERS.wood));
    strips.draw(view, CLOUDS.near);
    strips.draw(view, nearTowers(view, scale));

    this.bridge.drawBehind(view, way, scale, time, load);
  }

  /** What lies in front: the low rope, the nearest clouds, and all that flies. */
  drawInFront(x: number, time: number) {
    const { view, strips } = this;
    const { scale, way, load } = this.wayTo(x);

    this.bridge.drawInFront(view, way, scale, time, load);
    strips.draw(view, CLOUDS.front);
    this.particles.draw(view, time);
  }
}
