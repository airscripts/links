import type { Landscape } from "../world/landscape";
import { clamp } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { Walk } from "../world/walk";

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** How long Pyro enjoys the view before it walks on, in seconds. */
const STAYS = 4.5;

/** Where Pyro goes one after the other, from 0, towards the tail, to 1, towards the neck. */
const STOPS = [1, 0.35, 0.8, 0] as const;

/** Nobody runs on somebody's back. */
const PACE = 6;
const STEPS = 0.42;

/** Pyro, who walks up and down the back of a long-neck, enjoys the view, and watches the pointer. */
export class Pyro {
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;

  /** The way from the seat, in units of Pyro. */
  private walk = new Walk(0, PACE, STEPS);
  private stop = 0;
  private rested = 0;
  private now = 0;

  /** 1 when it looks to the right, and -1 to the left. */
  heading = 1;

  constructor(private readonly landscape: Landscape) {}

  get x() {
    return Math.round(this.landscape.seat + this.walk.at * this.scale);
  }

  get scale() {
    return this.landscape.scale;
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
    this.walk = new Walk(0, PACE, STEPS);
    this.heading = 1;
  }

  /** Ducks, as whoever remembers a falling star would. */
  duck() {
    this.scare = 1;
  }

  update(step: number) {
    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
    this.now += step;
    this.stroll(step);
  }

  /** From one stop to the next, with a look around at each. */
  private stroll(step: number) {
    const [from, to] = this.landscape.walk;
    const goal = (from + (to - from) * STOPS[this.stop]!) / this.scale;
    const isBusy = this.scare > 0 || this.leap > 0;

    if (this.rested < STAYS || isBusy) {
      if (!isBusy) this.rested += step;

      this.walk.to(this.walk.at, this.now);

      return;
    }

    this.heading = goal < this.walk.at ? -1 : 1;
    this.walk.to(goal, this.now);

    if (this.walk.stride !== 0) return;

    this.stop = (this.stop + 1) % STOPS.length;
    this.rested = 0;
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, pointer: number | undefined) {
    const { view } = this.landscape;
    const { scale, x } = this;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;

    let target = isScared ? 1.2 : Math.sin(time * 0.7) * 0.5;

    if (pointer !== undefined && !isScared) {
      target = clamp((pointer * view.width - x) / (view.width * 0.4), -1, 1) * this.heading;
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      stride: isInAir ? 0.5 : Math.abs(this.walk.stride),
      // However it goes, the legs turn to where it looks.
      phase: isInAir ? 0.9 : this.walk.phase * this.heading,
      look: this.look,
      jaw: this.jaw,
      flap: isInAir ? 0.55 + Math.sin(time * 22) * 0.45 : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared ? 0.5 : 0,
    };

    const slope = this.landscape.slopeAt(this.walk.at * scale);
    const feet = Math.round(view.ground + slope + this.landscape.sinkAt(time) + 2 - this.lift);

    drawRaptor(view.context, x, feet, scale, pose, {
      night: view.night,
      flip: this.heading < 0,
    });
  }
}
