import { clamp } from "../world/math";
import { type Landscape, scaleOf } from "../world/landscape";
import { drawRaptor } from "../world/raptor";
import { STEP } from "../world/raptor/leg";

/** How many turns of its legs Pyro makes in a second at full speed, in radians. */
const PACE = 7.4;

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** Pyro, who runs over the bridges, stops now and then, and watches the pointer. */
export class Pyro {
  private phase = 0;
  private speed = 1;
  private wanted = 1;
  private changesIn = 7;
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;
  private steps = 0;
  /** For how many more seconds it keeps its balance. */
  private holds = 0;

  constructor(private readonly landscape: Landscape) {}

  get x() {
    const { view } = this.landscape;

    return Math.round(view.width * (view.narrow ? 0.62 : 0.7));
  }

  get scale() {
    return scaleOf(this.landscape.view);
  }

  /** How high above the ground the feet are. */
  get lift() {
    return Math.sin(clamp(this.leap) * Math.PI) * 15 * this.landscape.view.unit;
  }

  stopFor(seconds: number) {
    this.wanted = 0;
    this.changesIn = seconds;
  }

  runFor(seconds: number) {
    this.wanted = 1;
    this.changesIn = seconds;
  }

  jump() {
    if (this.leap <= 0) this.leap = 1;

    this.jaw = 1;
  }

  /** Opens the arms and holds on while the bridge swings. */
  balance(seconds: number) {
    this.stopFor(seconds);
    this.holds = seconds;
  }

  /** Stands still at once, for whoever asks for less motion. */
  rest() {
    this.leap = 0;
    this.holds = 0;
    this.scare = 0;
    this.jaw = 0;
  }

  /** Stops and ducks, as whoever remembers a falling star would. */
  duck() {
    this.stopFor(2.6);
    this.scare = 1;
  }

  /** TIME is the moment of this picture, and STEP how many seconds passed since the last. */
  update(time: number, step: number) {
    this.changesIn -= step;

    if (this.changesIn < 0) {
      if (this.wanted) this.stopFor(2 + Math.random() * 1.6);
      else this.runFor(7 + Math.random() * 6);
    }

    this.speed += (this.wanted - this.speed) * Math.min(1, step * 4.5);

    if (Math.abs(this.wanted - this.speed) < 0.02) this.speed = this.wanted;

    const slowest = this.speed > 0 ? 0.25 : 0;
    const turn = step * PACE * Math.max(this.speed, slowest);

    this.phase += turn;
    this.landscape.view.offset += ((turn * STEP) / Math.PI) * this.scale * this.speed;

    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.holds = Math.max(0, this.holds - step);
    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
    this.kickDust(time);
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, pointer: number | undefined) {
    const { view } = this.landscape;
    const holdsOn = this.holds > 0;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;

    let target = 0;

    if (holdsOn) target = Math.sin(time * 4);
    else if (isScared) target = 1.2;
    else if (pointer !== undefined) {
      target = clamp((pointer * view.width - this.x) / (view.width * 0.4), -1, 1);
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      phase: this.phase,
      stride: isInAir ? 0.7 : this.speed,
      look: this.look,
      jaw: this.jaw,
      flap: isInAir
        ? 0.55 + Math.sin(time * 22) * 0.45
        : holdsOn
          ? 0.6 + Math.sin(time * 9) * 0.3
          : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared || holdsOn ? 0.3 : 0,
    };

    const { scale, x } = this;
    const deep = this.landscape.depthAt(x, time);

    // Planks slope and give way, and each foot stands on its own.
    const floor = (across: number) =>
      (this.landscape.depthAt(x + across * scale, time, x) - deep) / scale;

    const feet = view.ground + deep + 1 - this.lift;

    drawRaptor(view.context, x, feet, scale, { ...pose, floor }, { night: view.night });
  }

  private kickDust(time: number) {
    const steps = Math.floor(this.phase / Math.PI);

    if (steps === this.steps || this.speed <= 0.5 || this.leap > 0) return;

    const { view, particles } = this.landscape;

    this.steps = steps;
    const x = this.x + 8 * this.scale;

    particles.kick(x, view.ground + this.landscape.depthAt(x, time, this.x) - 1);
  }
}
