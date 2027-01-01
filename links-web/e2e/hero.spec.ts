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

test("the volcano erupts and calms down again", async ({ page }) => {
  // A page with few rows, where nothing stands in front of it.
  await page.goto("/support/");
  await page.getByRole("button", { name: "Wake The Volcano" }).press("Enter");

  await expect(page.getByRole("status").last()).toHaveText(/fire thief/, { timeout: 15_000 });
  await expect(page.locator(".bubble")).toHaveText("Worth it.", { timeout: 15_000 });
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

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
