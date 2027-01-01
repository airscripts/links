import { type Landscape, scaleOf } from "../world/landscape";
import { clamp } from "../world/math";
import { drawRaptor } from "../world/raptor";

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** Pyro, who rides on the back of a long-neck, enjoys the view, and watches the pointer. */
export class Pyro {
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;

  constructor(private readonly landscape: Landscape) {}

  get x() {
    return this.landscape.seat;
  }

  get scale() {
    return scaleOf(this.landscape.view);
  }

  /** How high above the ground the feet are. */
  get lift() {
    return Math.sin(clamp(this.leap) * Math.PI) * 13 * this.landscape.view.unit;
  }

  jump() {
    if (this.leap <= 0) this.leap = 1;

    this.jaw = 1;
  }

  /** Stands still at once, for whoever asks for less motion. */
  rest() {
    this.leap = 0;
    this.scare = 0;
    this.jaw = 0;
  }

  /** Ducks, as whoever remembers a falling star would. */
  duck() {
    this.scare = 1;
  }

  update(step: number) {
    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, pointer: number | undefined) {
    const { view } = this.landscape;
    const { scale, x } = this;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;

    let target = isScared ? 1.2 : Math.sin(time * 0.7) * 0.5;

    if (pointer !== undefined && !isScared) {
      target = clamp((pointer * view.width - x) / (view.width * 0.4), -1, 1);
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      stride: isInAir ? 0.5 : 0,
      phase: isInAir ? 0.9 : 0,
      look: this.look,
      jaw: this.jaw,
      flap: isInAir ? 0.55 + Math.sin(time * 22) * 0.45 : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared ? 0.5 : 0,
    };

    const feet = view.ground + this.landscape.sinkAt(time) + 2 - this.lift;

    drawRaptor(view.context, x, feet, scale, pose, { night: view.night });
  }
}
