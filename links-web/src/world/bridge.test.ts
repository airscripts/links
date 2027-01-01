import { expect, test } from "vitest";

import { Bridge } from "./bridge";

/** One tower and one bridge, in units of Pyro. */
const SPAN = 236;
const TOWER = 56;
const MIDDLE = TOWER + (SPAN - TOWER) / 2;

test("the ground is flat on a tower, whatever the bridge does", () => {
  const bridge = new Bridge();

  bridge.swing = 1;

  for (let at = 0; at < TOWER; at += 1) expect(bridge.depthAt(at, 3, at)).toBe(0);
});

test("a bridge hangs deepest in its middle, and deeper below somebody", () => {
  const bridge = new Bridge();

  expect(bridge.depthAt(MIDDLE, 0)).toBeGreaterThan(bridge.depthAt(MIDDLE - 40, 0));
  expect(bridge.depthAt(MIDDLE, 0, MIDDLE)).toBeGreaterThan(bridge.depthAt(MIDDLE, 0));
});

test("no step is higher than the feet can follow, not even while it swings", () => {
  const bridge = new Bridge();

  bridge.swing = 1;

  for (let time = 0; time < 2; time += 0.1) {
    for (let at = 0; at < SPAN * 2; at += 1) {
      const step = Math.abs(bridge.depthAt(at + 1, time, at + 1) - bridge.depthAt(at, time, at));

      expect(step).toBeLessThan(1);
    }
  }
});

test("only a shaken bridge moves with time", () => {
  const bridge = new Bridge();

  expect(bridge.depthAt(MIDDLE, 1)).toBe(bridge.depthAt(MIDDLE, 1.2));

  bridge.swing = 1;

  expect(bridge.depthAt(MIDDLE, 1)).not.toBe(bridge.depthAt(MIDDLE, 1.2));
});
