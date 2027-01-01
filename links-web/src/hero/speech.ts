/** Where the links end, to the right and below. */
interface Edges {
  right: number;
  bottom: number;
}

/** The room between the bubble and the edge of the screen, and between it and a link. */
const MARGIN = 8;
const GAP = 4;

/** The bubble above Pyro, and the same words for people who listen to the page. */
export class Speech {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private place: { x: number; y: number; links?: Edges | undefined } = { x: 0, y: 0 };

  constructor(
    private readonly bubble: HTMLElement,
    private readonly status: HTMLElement,
  ) {}

  /** Says TEXT for so many SECONDS. */
  say(text: string, seconds = 1.8) {
    this.bubble.textContent = text;
    this.bubble.classList.add("on");
    // A longer text needs more room from the edge of the screen.
    this.moveTo(this.place.x, this.place.y, this.place.links);

    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.bubble.classList.remove("on"), seconds * 1000);
  }

  /** Answers something the visitor did, which a screen reader announces too. */
  answer(text: string, seconds?: number) {
    this.status.textContent = text;
    this.say(text, seconds);
  }

  /** Puts the end of the bubble at X and Y, or beside or below LINKS where it would cover one. */
  moveTo(x: number, y: number, links?: Edges) {
    this.place = { x, y, links };

    const { offsetWidth: width, offsetHeight: height } = this.bubble;
    const half = width / 2;
    const last = innerWidth - half - MARGIN;

    let left = Math.max(half + MARGIN, Math.min(last, x));
    let bottom = y;

    if (links && y - height < links.bottom + GAP && left - half < links.right + GAP) {
      const beside = links.right + GAP + half;

      if (x > links.right && beside <= last) left = beside;
      else bottom = links.bottom + GAP + height;
    }

    this.bubble.style.left = `${left}px`;
    this.bubble.style.top = `${bottom}px`;
  }
}
