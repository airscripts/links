/** The bubble above Pyro, and the same words for people who listen to the page. */
export class Speech {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private place = { x: 0, y: 0, highest: 0 };

  constructor(
    private readonly bubble: HTMLElement,
    private readonly status: HTMLElement,
  ) {}

  /** Says TEXT for so many SECONDS. */
  say(text: string, seconds = 1.8) {
    this.bubble.textContent = text;
    this.bubble.classList.add("on");
    // A longer text needs more room from the edge of the screen.
    this.moveTo(this.place.x, this.place.y, this.place.highest);

    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.bubble.classList.remove("on"), seconds * 1000);
  }

  /** Answers something the visitor did, which a screen reader announces too. */
  answer(text: string, seconds?: number) {
    this.status.textContent = text;
    this.say(text, seconds);
  }

  /** Puts the end of the bubble at X and Y. Its upper edge stays below HIGHEST, so it covers no link. */
  moveTo(x: number, y: number, highest: number) {
    this.place = { x, y, highest };

    const half = this.bubble.offsetWidth / 2 + 8;
    const left = Math.max(half, Math.min(innerWidth - half, x));

    this.bubble.style.left = `${left}px`;
    this.bubble.style.top = `${Math.max(y, highest + this.bubble.offsetHeight + 4)}px`;
  }
}
