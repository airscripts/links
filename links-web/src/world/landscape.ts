import { backAt, LongNeck, REACH, SEAT, WALK } from "./longneck";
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
const PLACE: Fitting = { wide: 0.6, narrow: 0.42 };

/** How much of the long-neck is above the treetops, and above the lower edge, in its units. */
const SHOWS = 33;
const STANDS = 52;

/** How high above its back its raised head is, with some air. */
const TALL = 78;

/** Where its face is at rest: from here on, and so high above its back. */
const FACE = { left: 100, top: 61, bottom: 39 } as const;

/** How large Pyro is at most, compared with it. */
const PYRO = 0.66;

/** Its raised head needs the picture to be so many of its units high. */
const HIGH = 130;

type Measure = Pick<Easel, "width" | "height" | "narrow">;

/** Screen cells for each unit of Pyro, where nothing is in the way. */
const pyroAt = ({ width, height, narrow }: Measure) =>
  Math.min(3.2, (height * 0.27) / 66, (width * (narrow ? 0.6 : 0.34)) / 142);

/** Screen cells for each unit of the long-neck, whose nose ends at the edge of the picture. */
const giantAt = ({ width, height, narrow }: Measure) =>
  Math.min(height / HIGH, (width * (1 - (narrow ? PLACE.narrow : PLACE.wide))) / (REACH - SEAT));

/** The world of Pyro: a valley full of trees, and a long-neck that rests in it. */
export class Landscape {
  readonly view: View;
  readonly longneck = new LongNeck();
  readonly particles = new Particles();
  private readonly strips = new Strips();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  /** Painted anew for each size and each light. */
  private sky: HTMLCanvasElement | undefined;

  /** Where the links stand. */
  private links: Area | undefined;

  /** Screen cells for each unit of the long-neck. */
  private giant = 1;

  /** Screen cells for each unit of Pyro. */
  scale = 1;

  /** The treetops in front, which hide the feet of the long-neck. */
  private front: Row = ROWS[0]!;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
  }

  /** Whole screen pixels for each pixel of the picture, so that each is a perfect square. No face hides
   * behind LINKS: where they stand above it, both animals are small enough for the room below. */
  fit(cell: number, links?: Area) {
    const frame = this.view.canvas.parentElement;

    if (!frame) return;

    const width = Math.max(40, Math.ceil(frame.clientWidth / cell));
    const height = Math.max(40, Math.ceil(frame.clientHeight / cell));

    const { view } = this;

    if (width === view.width && height === view.height && cell === view.cell) {
      if (links?.right === this.links?.right && links?.bottom === this.links?.bottom) return;
    }

    const measure = { width, height, narrow: width < 260 };
    const widest = giantAt(measure);
    const seat = width * (measure.narrow ? PLACE.narrow : PLACE.wide);
    const isBeside = !links || links.right < seat + (FACE.left - SEAT) * widest;
    const giant = isBeside ? widest : Math.min(widest, (height - links.bottom) / (STANDS + TALL));

    this.links = links;
    this.giant = giant;
    this.scale = Math.min(pyroAt(measure), giant * PYRO);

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

  /** Where the back of the long-neck is highest, across the picture. */
  get seat() {
    return Math.round(this.view.width * this.view.choose(PLACE));
  }

  /** Where the head of the long-neck is while it rests, in cells. */
  get face(): Area {
    const { view, seat } = this;
    const { giant } = this;

    return {
      left: seat + (FACE.left - SEAT) * giant,
      top: view.ground - FACE.top * giant,
      right: seat + (REACH - SEAT) * giant,
      bottom: view.ground - FACE.bottom * giant,
    };
  }

  /** From where to where Pyro can walk on the back, in cells from the seat. */
  get walk(): readonly [number, number] {
    const { giant } = this;

    return [(WALK[0] - SEAT) * giant, (WALK[1] - SEAT) * giant];
  }

  /** How far below the seat the back is, so many cells AWAY from it. */
  slopeAt(away: number) {
    const { giant } = this;

    return backAt(SEAT + away / giant) * giant;
  }

  /** How much the back sinks at TIME while the giant breathes, in whole cells. */
  sinkAt(time: number) {
    return Math.round((1 + Math.sin(time * 1.1)) * 0.5 * this.giant);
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

    return strips.warm(view, [...ROWS, this.front]) || longneck.warm(view, this.giant);
  }

  update(step: number, time: number) {
    this.longneck.update(step, time);
  }

  /** What lies behind Pyro. */
  drawBehind(time: number, still: boolean) {
    const { view, strips, seat } = this;

    this.light();
    view.context.drawImage(this.sky!, 0, 0);
    drawLights(view, this.lights, time);

    for (const row of ROWS) strips.draw(view, row);

    this.longneck.draw(view, seat, view.ground + this.sinkAt(time), this.giant, time, still);
  }

  /** What lies in front: the nearest treetops, and all that flies. */
  drawInFront(time: number) {
    this.strips.draw(this.view, this.front);
    this.particles.draw(this.view, time);
  }
}
