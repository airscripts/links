import { Tones } from "./tones";
import type { Easel, View } from "./view";

/** Paints HIGH cells from Y down in one of the tones of a row. */
type Put = (y: number, high: number, tone: number) => void;

/** Paints the column X of a land. */
type PaintColumn = (x: number, put: Put) => void;

/** A row of the land, painted once for its size. Another light only gives it other colors. */
class Strip {
  private readonly tones: Tones;

  constructor(
    width: number,
    height: number,
    /** Where it begins, from the upper edge of the picture. */
    private readonly top: number,
    paint: PaintColumn,
  ) {
    this.tones = new Tones(width, height);

    for (let x = 0; x < width; x += 1) {
      paint(x, (y, high, tone) => this.tones.put(x, y - top, high, tone));
    }
  }

  light(colors: readonly string[]) {
    this.tones.light(colors);
    this.tones.show();
  }

  draw(context: CanvasRenderingContext2D) {
    context.drawImage(this.tones.context.canvas, 0, this.top);
  }
}

/** Something that stands all along the picture. */
export interface Row {
  name: string;
  /** Between which parts of the height it stays, because what is empty takes time to copy too. */
  band?: readonly [top: number, bottom: number];
  /** The color of each of its tones in this light. */
  colors(easel: Easel): readonly string[];
  /** Says where each tone goes. The light has no say in that. */
  paint(easel: Easel): PaintColumn;
}

function stripFor(view: View, { band: [from, to] = [0, 1], paint }: Row): Strip {
  const { width, height } = view;
  const top = Math.floor(height * from);

  return new Strip(width, Math.ceil(height * to) - top, top, paint(view));
}

interface Known {
  strip: Strip;
  /** The light that it was last shown in. */
  light: string;
}

/** All rows of a landscape, in the light of this moment. */
export class Strips {
  private readonly known = new Map<string, Known>();
  private size = "";

  /** Paints ROW if it was never seen at this size, and puts it where it stands. */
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
      light: "",
    };

    if (known.light !== view.light) known.strip.light(row.colors(view));

    known.light = view.light;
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
