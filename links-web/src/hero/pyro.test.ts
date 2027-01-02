import { expect, it, vi } from "vitest";

import type { Landscape } from "../world/landscape";
import { backAt, SEAT, WALK } from "../world/longneck";
import type { Pose } from "../world/raptor";
import { Pyro } from "./pyro";

const drawRaptor = vi.hoisted(() => vi.fn());

vi.mock("../world/raptor", async (original) => ({
  ...(await original<typeof import("../world/raptor")>()),
  drawRaptor,
}));

const FRAME = 1 / 60;
const SECONDS = 60;

it("walks up and down the back with its legs ahead, and its feet on the skin", () => {
  const view = { width: 400, height: 240, unit: 1, ground: 150, night: 0, pace: 1, narrow: false };

  const landscape = {
    view,
    seat: 200,
    scale: 0.55,
    walk: [WALK[0] - SEAT, WALK[1] - SEAT],
    slopeAt: (away: number) => backAt(SEAT + away),
    sinkAt: () => 0,
  };

  const pyro = new Pyro(landscape as unknown as Landscape);
  const ways = new Set<number>();
  let before: { phase: number; heading: number } | undefined;

  for (let time = 0; time < SECONDS; time += FRAME) {
    pyro.update(FRAME);
    pyro.draw(time, false, undefined);

    const [, x, feet, , pose] = drawRaptor.mock.lastCall!;
    const { phase, stride } = pose as Required<Pose>;
    const place = SEAT + x - landscape.seat;

    expect(place).toBeGreaterThan(WALK[0] - 2);
    expect(place).toBeLessThan(WALK[1] + 2);
    expect(Math.abs(feet - view.ground - 2 - backAt(place))).toBeLessThan(1.5);

    if (stride > 0.3) {
      if (before?.heading === pyro.heading) expect(phase).toBeGreaterThan(before.phase);

      ways.add(pyro.heading);
      before = { phase, heading: pyro.heading };
    } else {
      before = undefined;
    }
  }

  expect(ways).toEqual(new Set([1, -1]));
});
