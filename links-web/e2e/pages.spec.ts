import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { shelves } from "../src/data/shelves";

const KINDS = shelves.map(({ slug }) => `/${slug}/`);
const PAGES = ["/", ...KINDS, "/offline/", "/not-here/"];
const WIDTHS = [320, 390, 768, 1024, 1440, 2560];

for (const path of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${path} has no WCAG 2.2 AA violations in ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto(path);

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();

      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual(
        [],
      );
    });
  }

  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });

      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("a page below 320 pixels scrolls and is not squeezed", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 640 });
  await page.goto("/");

  const box = await page.locator("body").boundingBox();

  expect(box?.width).toBe(320);
});

/** The different sizes of the boxes that SELECTOR finds. */
const sizesOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((boxes) => [
    ...new Set(
      boxes.map((box) => {
        const { width, height } = box.getBoundingClientRect();

        return `${Math.round(width)}x${Math.round(height)}`;
      }),
    ),
  ]);

test("tiles share one size and so do rows, whatever they hold", async ({ page }) => {
  for (const [path, box] of [
    ["/", ".tile"],
    ["/projects/", ".row"],
    ["/contact/", ".row"],
  ] as const) {
    await page.goto(path);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      expect(await sizesOf(page, box), `${path} at ${width}px`).toHaveLength(1);
    }
  }
});

test("a row is as high on every page", async ({ page }) => {
  for (const width of [320, 360, 390, 1280]) {
    const sizes = new Set<string>();

    await page.setViewportSize({ width, height: 800 });

    for (const path of KINDS) {
      await page.goto(path);
      (await sizesOf(page, ".row")).forEach((size) => sizes.add(size));
    }

    expect([...sizes], `${width}px`).toHaveLength(1);
  }
});

test("no line of tiles has a hole", async ({ page }) => {
  await page.goto("/");

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });

    const lines = await page.locator(".tile").evaluateAll((tiles) => {
      const counts = new Map<number, number>();

      for (const tile of tiles) {
        const top = Math.round(tile.getBoundingClientRect().top);

        counts.set(top, (counts.get(top) ?? 0) + 1);
      }

      return [...counts.values()];
    });

    expect(lines, `${width}px`).toEqual(width < 640 ? [2, 2, 2] : [3, 3]);
  }
});

test("nothing in the picture covers a link", async ({ page }) => {
  for (const [width, height] of [
    [320, 640],
    [390, 780],
    [844, 390],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/projects/");

    for (const row of await page.locator(".row").all()) await row.click({ trial: true });
  }
});

test("the links leave Pyro in sight on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });

  for (const path of ["/", "/projects/"]) {
    await page.goto(path);

    const pyro = page.locator("button.pyro");

    await expect(pyro).toBeVisible();

    const top = (await pyro.boundingBox())!.y;
    const last = (await page.locator(".tile, .row").last().boundingBox())!;

    expect(top, path).toBeGreaterThan(last.y + last.height);
  }
});

test("every control is large enough for a finger", async ({ page }) => {
  for (const path of ["/", "/contact/"]) {
    await page.goto(path);

    const small = await page
      .locator("main a:visible, main button:visible, .bar a:visible, .bar button, .footer a")
      .evaluateAll((controls) =>
        controls
          .filter((control) => {
            const { width, height } = control.getBoundingClientRect();

            return height < 44 || (width < 44 && control.closest("p") === null);
          })
          .map((control) => control.textContent?.trim() || control.id || control.className),
      );

    expect(small, path).toEqual([]);
  }
});

test("the theme follows the system until the visitor chooses, and then stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const root = page.locator("html");

  await expect(root).toHaveAttribute("data-theme", "night");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await expect(root).toHaveAttribute("data-theme", "day");

  await page.getByRole("button", { name: "Switch To Night" }).click();
  await expect(root).toHaveAttribute("data-theme", "night");

  await page.goto("/social/");
  await expect(root).toHaveAttribute("data-theme", "night");
  await expect(page.getByRole("button", { name: "Switch To Day" })).toBeVisible();
});

test("the browser blocks nothing that the pages need", async ({ page }) => {
  const problems: string[] = [];

  page.on("pageerror", ({ message }) => problems.push(message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  for (const path of ["/", "/projects/", "/contact/"]) {
    await page.goto(path);
    await expect(page.locator("button.pyro")).toBeVisible();
  }

  expect(problems).toEqual([]);
});
