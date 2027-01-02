import { expect, test } from "@playwright/test";

const theme = "html[data-theme]";

test.use({ colorScheme: "light" });

test("Pyro answers when it is poked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();

  await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
  await expect(page.getByRole("status").last()).toHaveText("Hey there! I'm Pyro.");

  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Meep.");
});

test("the page follows the sun only once it has set", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch To Night" }).click();

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 9000 });

  await page.reload();
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night");
});

test("a second click calls the sun back", async ({ page }) => {
  await page.goto("/");

  const button = page.getByRole("button", { name: "Switch To Night" });

  await button.click();
  await button.click();
  await page.waitForTimeout(2500);

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
});

test("less motion during a sunset ends it at once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch To Night" }).click();
  await page.waitForTimeout(300);
  await page.emulateMedia({ reducedMotion: "reduce" });

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 1500 });
});

test("the long-neck looks up when one calls it", async ({ page }) => {
  // A page with few rows, where nothing stands in front of it.
  await page.goto("/support/");
  await page.getByRole("button", { name: "Call The Long-Neck" }).press("Enter");

  await expect(page.getByRole("status").last()).toHaveText("It likes you.");
  await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
});

test.describe("a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const [name, path, link] of [
    ["tile", "/", ".tile"],
    ["row", "/projects/", ".row"],
  ] as const) {
    test(`presses a ${name} down`, async ({ page }) => {
      await page.goto(path);

      const pressed = page.locator(link).nth(1);

      await pressed.hover();
      await page.mouse.down();
      await expect(pressed).toHaveCSS("translate", "0px 2px");

      // Letting go elsewhere opens nothing.
      await page.mouse.move(0, 0);
      await page.mouse.up();
    });
  }
});

test("no browser lays a colored box over what one touches", async ({ page }) => {
  await page.goto("/");

  const color = await page
    .locator(".tile")
    .first()
    .evaluate((tile) => getComputedStyle(tile).getPropertyValue("-webkit-tap-highlight-color"));

  // Only some browsers know this at all.
  expect(["", "rgba(0, 0, 0, 0)"]).toContain(color);
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the picture follows when a late font changes the height of the page", async ({ page }) => {
    await page.route("**/*.woff2", async (route) => {
      await new Promise((done) => setTimeout(done, 900));
      await route.continue();
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/projects/");
    await page.evaluate(() => document.fonts.ready);

    const heights = () =>
      page.evaluate(() => {
        const heightOf = (name: string) => document.querySelector(name)!.clientHeight;

        return Math.abs(heightOf(".landscape") - heightOf(".hero"));
      });

    // The picture ends with a whole pixel of its own, which is two of the screen.
    await expect.poll(heights).toBeLessThanOrEqual(2);
  });

  test("the picture stands still and the theme changes at once", async ({ page }) => {
    await page.goto("/");

    // The buttons in the picture come with it.
    await expect(page.locator("button.pyro")).toBeVisible();

    const canvas = page.locator("canvas.landscape");
    const picture = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
    const before = await picture();

    await page.waitForTimeout(400);
    expect(await picture()).toBe(before);

    await page.getByRole("button", { name: "Switch To Night" }).click();
    await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 500 });
    expect(await picture()).not.toBe(before);
  });
});

test("what a link covers cannot be reached by the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/projects/");

  await expect(page.locator("button.pyro")).toBeVisible();
  await expect(page.locator("button.light")).toBeHidden();

  await page.goto("/support/");
  await expect(page.locator("button.light")).toBeVisible();
});

test("the keyboard keeps its place while the light changes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const light = page.locator("button.light");

  // It comes with the picture, and a key press does not wait for that.
  await expect(light).toBeVisible();
  await light.press("Enter");
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 9000 });
  await expect(light).toBeFocused();
});

test("the bubble over Pyro covers no link", async ({ page }) => {
  test.slow();

  for (const [width, height] of [
    [320, 640],
    [390, 780],
    [768, 1024],
    [667, 375],
    [844, 390],
    [932, 430],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });

    for (const path of ["/", "/projects/"]) {
      await page.goto(path);

      // Each press says something else, and the fifth is the longest.
      for (let press = 0; press < 5; press += 1) {
        await page.locator("button.pyro").dispatchEvent("click");
        await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
        await page.waitForTimeout(300);

        const covered = await page.evaluate(() => {
          const bubble = document.querySelector(".bubble")!.getBoundingClientRect();

          return [...document.querySelectorAll(".tile, .row")]
            .filter((link) => {
              const { left, right, top, bottom } = link.getBoundingClientRect();
              const isBeside = bubble.left >= right || bubble.right <= left;

              return !isBeside && bubble.top < bottom && bubble.bottom > top;
            })
            .map((link) => link.textContent!.trim());
        });

        expect(covered, `${path} at ${width}px`).toEqual([]);
      }
    }
  }
});

test("no link covers the face of the long-neck, on any screen", async ({ page }) => {
  const sizes = [
    [320, 568],
    [360, 640],
    [412, 915],
    [768, 1024],
    [844, 390],
    [1024, 700],
    [1920, 1080],
  ] as const;

  for (const path of ["/", "/projects/"]) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.goto(path);

      const face = page.locator("button.longneck");

      await expect(face).toBeVisible();

      const [animal, links] = [
        await face.boundingBox(),
        await page.locator("main ul").first().boundingBox(),
      ];
      const isBeside = animal!.x >= links!.x + links!.width;
      const isBelow = animal!.y >= links!.y + links!.height;

      expect(isBeside || isBelow, `${path} at ${width} by ${height}`).toBe(true);
      // The last pixel of the picture, up to 4 of the screen wide, may stick out.
      expect(animal!.x + animal!.width).toBeLessThan(width + 4);
    }
  }
});
