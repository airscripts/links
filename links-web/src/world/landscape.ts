import { LongNeck, REACH, SEAT } from "./longneck";
import { clamp } from "./math";
import { Particles } from "./particles";
import { drawLights, type Lights, paintSky, placeLights } from "./sky";
import { type Row, Strips } from "./strip";
import { woodRow } from "./valley";
import { type Area, type Easel, type Fitting, View } from "./view";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
}

/** The woods of the valley, from the farthest to the nearest. */
const WOODS = [
  {
    name: "far",
    layer: "far",
    top: 0.63,
    hills: 0.045,
    length: 64,
    crown: 17,
    speed: 0.05,
    haze: 0.5,
    seed: 3,
  },
  {
    name: "hill",
    layer: "hill",
    top: 0.74,
    hills: 0.035,
    length: 46,
    crown: 13,
    speed: 0.14,
    haze: 0.25,
    seed: 8,
  },
  {
    name: "wood",
    layer: "wood",
    top: 0.85,
    hills: 0.025,
    length: 34,
    crown: 11,
    speed: 0.3,
    haze: 0,
    seed: 5,
  },
] as const;

const ROWS = WOODS.map(woodRow);

/** Where Pyro stands, as a part of the width. */
const PLACE: Fitting = { wide: 0.6, narrow: 0.4 };

/** How much of the long-neck is above the treetops, and above the lower edge, in its units. */
const SHOWS = 40;
const STANDS = 54;

/** How fast the land goes by, in units a second. */
const PACE = 11;

type Measure = Pick<Easel, "width" | "height" | "narrow">;

/** Screen cells for each unit of Pyro. */
export const scaleOf = ({ width, height, narrow }: Measure) =>
  Math.min(3.2, (height * 0.3) / 66, (width * (narrow ? 0.64 : 0.38)) / 142);

/** Screen cells for each unit of the long-neck, whose neck ends at the edge of the picture. */
const giantOf = ({ width, height, narrow }: Measure) =>
  Math.min(height * 0.0084, (width * (1 - (narrow ? PLACE.narrow : PLACE.wide))) / (REACH - SEAT));

/** The world of Pyro: a valley full of trees, and a long-neck that carries Pyro through it. */
export class Landscape {
  readonly view: View;
  readonly longneck = new LongNeck();
  readonly particles = new Particles();
  private readonly strips = new Strips();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  /** Painted anew for each size and each light. */
  private sky: HTMLCanvasElement | undefined;

  /** The treetops in front, which hide the feet of the long-neck. */
  private front: Row = ROWS[0]!;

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

    if (width === view.width && height === view.height && cell === view.cell) return;

    const giant = giantOf({ width, height, narrow: width < 260 });
    const ground = height - Math.round(STANDS * giant);

    view.resize({ cell, width, height, unit: clamp(height / 150, 1, 2.6), ground });

    this.front = woodRow({
      name: "front",
      layer: "near",
      top: (ground + SHOWS * giant) / height,
      hills: 0.012,
      length: 40,
      crown: 12,
      speed: 1,
      haze: 0,
      seed: 2,
    });
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
  }

  /** Where Pyro stands across the picture. */
  get seat() {
    return Math.round(this.view.width * this.view.choose(PLACE));
  }

  /** Where the head of the long-neck is while it rests, in cells. */
  get face(): Area {
    const { view, seat } = this;
    const giant = giantOf(view);

    return {
      left: seat + (98 - SEAT) * giant,
      top: view.ground - 26 * giant,
      right: seat + (REACH - SEAT) * giant,
      bottom: view.ground + 10 * giant,
    };
  }

  /** How much the back sinks at TIME while the giant walks, in whole cells. */
  sinkAt(time: number) {
    return Math.round((1 + Math.sin(time * 1.5)) * 0.8 * giantOf(this.view));
  }

  /** Brings the colors up to date. */
  private light() {
    this.view.prepare(() => {
      this.sky = paintSky(this.view);
    });
  }

  /** Paints one thing that was never seen at this size, and tells whether there was one, so that a page
   * can begin without one long pause. */
  warm(): boolean {
    const { view, strips, longneck } = this;

    this.light();

    return strips.warm(view, [...ROWS, this.front]) || longneck.warm(view, giantOf(view));
  }

  update(step: number) {
    this.view.offset += step * PACE * this.view.unit;
    this.longneck.update(step);
  }

  /** What lies behind Pyro. */
  drawBehind(time: number) {
    const { view, strips, seat } = this;

    this.light();
    view.context.drawImage(this.sky!, 0, 0);
    drawLights(view, this.lights, time);

    for (const row of ROWS) strips.draw(view, row);

    this.longneck.draw(view, seat, view.ground + this.sinkAt(time), giantOf(view), time);
  }

  /** What lies in front: the nearest treetops, and all that flies. */
  drawInFront(time: number) {
    this.strips.draw(this.view, this.front);
    this.particles.draw(this.view, time);
  }
}
