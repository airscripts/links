import { describe, expect, it } from "vitest";

import { Landscape } from "./landscape";

/** How far the tail of Pyro reaches behind its middle, in its own units. */
const BEHIND = 63;

const LIGHTS = { lights: { wide: 0.47, narrow: 0.56 } };

/** A picture of WIDTH by HEIGHT pixels, in which LINKS end so far from the left and the top. */
function landscapeOf(width: number, height: number, links: { right: number; bottom: number }) {
  const canvas = {
    getContext: () => ({}),
    parentElement: { clientWidth: width, clientHeight: height },
    style: {},
  };

  const landscape = new Landscape(canvas as unknown as HTMLCanvasElement, LIGHTS);

  landscape.fit(1, { left: 0, top: 0, ...links });

  return landscape;
}

describe("the animals", () => {
  it.each([
    ["a small tablet", 342, 236, { right: 197, bottom: 220 }],
    ["a tablet", 367, 246, { right: 205, bottom: 200 }],
    ["a laptop", 427, 246, { right: 224, bottom: 200 }],
    ["a very wide screen", 860, 340, { right: 460, bottom: 300 }],
  ])("stand beside the links on %s, wherever Pyro walks", (_, width, height, links) => {
    const landscape = landscapeOf(width, height, links);
    const { seat, walk, scale, face } = landscape;

    expect(seat + walk[0] - BEHIND * scale).toBeGreaterThanOrEqual(links.right - 1);
    expect(face.left).toBeGreaterThan(links.right);
    expect(face.right).toBeLessThanOrEqual(width + 1);
  });

  it("stand below the links on a phone", () => {
    const landscape = landscapeOf(195, 420, { right: 187, bottom: 270 });

    expect(landscape.face.top).toBeGreaterThan(270);
    expect(landscape.view.ground - 66 * landscape.scale).toBeGreaterThan(270);
  });

  it("are as large as ever where nothing is in their way", () => {
    const free = landscapeOf(427, 246, { right: 224, bottom: 0 });
    const wide = landscapeOf(427, 246, { right: 120, bottom: 200 });

    expect(free.scale).toBe(wide.scale);
    expect(free.seat).toBe(wide.seat);
  });
});
