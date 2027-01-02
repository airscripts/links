import { pack, parse } from "./color";
import { createCanvas } from "./stamp";

/** A picture made of a few numbered tones. What has which tone is worked out once, and a new light only
 * gives the tones other colors, which is quick enough to do between two frames. A place without a tone
 * shows what lies behind. */
export class Tones {
  readonly context: CanvasRenderingContext2D;
  private readonly tones: Uint8Array;
  private readonly pixels: ImageData;
  /** The pixel that shows each tone. */
  private readonly colors = new Uint32Array(256);
  private readonly cells: Uint32Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.context = createCanvas(width, height);
    this.tones = new Uint8Array(width * height);
    this.pixels = this.context.createImageData(width, height);
    this.cells = new Uint32Array(this.pixels.data.buffer);
  }

  /** Gives the first tone the first of COLORS, and so on. */
  light(colors: readonly string[]) {
    colors.forEach((color, tone) => {
      this.colors[tone + 1] = pack(parse(color));
    });
  }

  /** Paints a column of HIGH cells. What lies outside of the picture is left out. */
  put(x: number, y: number, high: number, tone: number) {
    const end = Math.min(this.height, y + high);

    for (let at = Math.max(0, y); at < end; at += 1) this.tones[at * this.width + x] = tone + 1;
  }

  /** Shows everything in the colors of this light. */
  show() {
    const { tones, cells, colors } = this;

    for (let at = 0; at < tones.length; at += 1) cells[at] = colors[tones[at]!]!;

    this.context.putImageData(this.pixels, 0, 0);
  }
}
