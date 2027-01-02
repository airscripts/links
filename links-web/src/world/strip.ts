import { Tones } from "./tones";
import type { Easel, View } from "./view";

/** Paints HIGH cells from Y down in one of the tones of a row. */
type Put = (y: number, high: number, tone: number) => void;

/** Paints the column X of a land, at its own place along the way. */
type PaintColumn = (x: number, put: Put) => void;

/** The parts of a ring of WIDE columns that hold the columns FROM to TO of the way. */
export function piecesOf(from: number, to: number, wide: number) {
  const pieces: { from: number; to: number; base: number }[] = [];

  for (let start = from; start < to;) {
    const base = Math.floor(start / wide) * wide;
    const end = Math.min(to, base + wide);

    pieces.push({ from: start, to: end, base });
    start = end;
  }

  return pieces;
}

/** So many columns stay after they have left, because a fall can throw the picture back a little. */
const BEHIND = 12;

/** Which columns a ring of WIDE columns holds. */
export class Reach {
  private low = 0;
  private high = 0;

  constructor(private readonly wide: number) {}

  /** Tells which columns are missing for the picture between FROM and TO, and counts them as there. */
  extend(from: number, to: number): { from: number; to: number } {
    const isNear = from >= this.low && from < this.high;
    const start = isNear ? Math.min(to, this.high) : from;

    if (!isNear) this.low = from;

    this.high = isNear ? Math.max(this.high, to) : to;
    this.low = Math.max(this.low, this.high - this.wide);

    return { from: start, to };
  }
}

/** A row of the land that moves by. What is seen stays painted, and only the columns that come into
 * sight are new. The canvas is a ring: each new column takes the place of one that has left. */
class Strip {
  private readonly tones: Tones;
  private readonly wide: number;
  private readonly held: Reach;
  private from = 0;

  constructor(
    private readonly width: number,
    height: number,
    /** Where it begins, from the upper edge of the picture. */
    private readonly top = 0,
  ) {
    this.wide = width + BEHIND;
    this.held = new Reach(this.wide);
    this.tones = new Tones(this.wide, height);
  }

  /** Shows what it holds in other COLORS. */
  light(colors: readonly string[]) {
    this.tones.light(colors);
    this.tones.show(0, this.wide);
  }

  /** Paints what is missing of the picture that begins at the column SHIFT. */
  reach(shift: number, paint: PaintColumn) {
    const { tones, width, wide, top } = this;
    const missing = this.held.extend(shift, shift + width);

    this.from = shift;

    for (const { from, to, base } of piecesOf(missing.from, missing.to, wide)) {
      tones.clear(from - base, to - base);

      for (let x = from; x < to; x += 1) {
        paint(x, (y, high, tone) => tones.put(x - base, y - top, high, tone));
      }

      tones.show(from - base, to - base);
    }
  }

  /** Copies the picture that was reached last. */
  draw(context: CanvasRenderingContext2D) {
    const { width, wide, top, from } = this;
    const { height } = this.tones;
    const { canvas } = this.tones.context;

    for (const { from: start, to, base } of piecesOf(from, from + width, wide)) {
      const across = to - start;

      context.drawImage(canvas, start - base, 0, across, height, start - from, top, across, height);
    }
  }
}

/** Something that stands all along the way, and looks the same whenever one comes by. */
export interface Row {
  name: string;
  /** How fast it moves, compared with the ground. */
  speed: number;
  /** Between which parts of the height it stays, because what is empty takes time to copy too. */
  band?: readonly [top: number, bottom: number];
  /** The color of each of its tones in this light. */
  colors(easel: Easel): readonly string[];
  /** Says where each tone goes. The light has no say in that. */
  paint(easel: Easel): PaintColumn;
}

const shiftOf = ({ offset }: View, { speed }: Row) => Math.round(offset * speed);

function stripFor({ width, height }: View, { band: [from, to] = [0, 1] }: Row): Strip {
  const top = Math.floor(height * from);

  return new Strip(width, Math.ceil(height * to) - top, top);
}

interface Known {
  strip: Strip;
  paint: PaintColumn;
  /** The light that it was last shown in. */
  light: string;
}

/** All rows of a landscape, in the light of this moment. */
export class Strips {
  private readonly known = new Map<string, Known>();
  private size = "";

  /** Paints what is missing of ROW, and puts it where it stands now. */
  draw(view: View, row: Row) {
    this.ready(view, row).draw(view.context);
  }

  /** Paints the first of ROWS that was never seen at this size, and tells whether there was one. */
  warm(view: View, rows: readonly Row[]): boolean {
    this.measure(view);

    const missing = rows.find(({ name }) => !this.known.has(name));

    if (missing) this.ready(view, missing);

    return missing !== undefined;
  }

  private ready(view: View, row: Row): Strip {
    this.measure(view);

    const known = this.known.get(row.name) ?? {
      strip: stripFor(view, row),
      paint: row.paint(view),
      light: "",
    };

    if (known.light !== view.light) known.strip.light(row.colors(view));

    known.light = view.light;
    known.strip.reach(shiftOf(view, row), known.paint);
    this.known.set(row.name, known);

    return known.strip;
  }

  /** What was painted for another size is of no use. */
  private measure({ width, height, unit, ground }: View) {
    const size = `${width} ${height} ${unit} ${ground}`;

    if (size !== this.size) this.known.clear();

    this.size = size;
  }
}
