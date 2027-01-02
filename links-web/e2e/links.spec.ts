import { expect, type Page, test } from "@playwright/test";

import { shelves } from "../src/data/shelves";

test("each tile leads to a page with its links, and back", async ({ page }) => {
  for (const { slug, name, entries } of shelves) {
    await page.goto("/");
    await page.getByRole("link", { name, exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`/${slug}/$`));
    await expect(page).toHaveTitle(`Airscript | ${name}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.locator(".rows li:visible")).toHaveCount(entries.length);

    await page.getByRole("link", { name: "All Links" }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
  }
});

test("the address for email is in no page, and comes when somebody asks for it", async ({
  page,
}) => {
  for (const path of ["/", "/llms.txt", "/contact/"]) {
    await page.goto(path);
    expect(await page.content()).not.toMatch(/mailto:|@airscript\.it/);
  }

  // No mail app may open here.
  await page.route("mailto:*", (route) => route.abort());

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: (text: string) => ((document.title = text), Promise.resolve()) },
    });
  });

  const email = page.getByRole("button", { name: /^Email/ });

  await email.click();
  await expect(page).toHaveTitle(/^\S+@airscript\.it$/);
  await expect(email).toContainText("Address copied");
  await expect(email).toContainText("Opens your mail app");
});

test("the address for email can be read where it cannot be copied", async ({ page }) => {
  await page.route("mailto:*", (route) => route.abort());
  await page.goto("/contact/");

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });

  await page.getByRole("button", { name: /^Email/ }).click();
  await expect(page.locator("[data-mail] span")).toHaveText(/^\S+@airscript\.it$/);
  await expect(page.locator(".rows [role=status]")).toHaveText(/^\S+@airscript\.it$/);
});

test("without scripts every link works, and the email says what it needs", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");
  await page.getByRole("link", { name: "Contact" }).click();

  await expect(page.locator(".rows a")).toHaveCount(2);
  await expect(page.locator("[data-mail]")).toBeHidden();
  await expect(page.locator(".note")).toBeVisible();
  await expect(page.locator("#share")).toBeHidden();
  await context.close();
});

/** Puts a stand-in for the dialog of the system, which a test cannot open, and for the clipboard. */
const prepareShare = (page: Page, dialog: "none" | "accepts" | "closes" | "fails") =>
  page.addInitScript((dialog) => {
    const log: unknown[] = [];

    const share = async (data: ShareData) => {
      log.push(data);

      if (dialog === "closes") throw new DOMException("", "AbortError");
      if (dialog === "fails") throw new DOMException("", "NotAllowedError");
    };

    Object.assign(window, { log });

    Object.defineProperty(navigator, "share", {
      value: dialog === "none" ? undefined : share,
    });

    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => log.push(text) },
    });
  }, dialog);

const readLog = (page: Page) => page.evaluate(() => (window as unknown as { log: unknown[] }).log);

test.describe("the button to share", () => {
  const share = (page: Page) => page.getByRole("button", { name: "Share This Page" });
  const told = (page: Page) => page.locator("#told");

  test("answers right below itself, on a very wide screen too", async ({ page }) => {
    await prepareShare(page, "none");
    await page.setViewportSize({ width: 3440, height: 900 });
    await page.goto("/");
    await share(page).click();

    const [button, answer] = [await share(page).boundingBox(), await told(page).boundingBox()];

    expect(Math.abs(button!.x - answer!.x)).toBeLessThan(200);
  });

  test("hands the page to the system", async ({ page }) => {
    await prepareShare(page, "accepts");
    await page.goto("/projects/?from=somewhere");
    await share(page).click();

    await expect
      .poll(() => readLog(page))
      .toEqual([
        { title: "Airscript | Projects", url: expect.stringMatching(/:\d+\/projects\/$/) },
      ]);
  });

  for (const [dialog, when] of [
    ["none", "there is no such dialog"],
    ["fails", "the dialog fails"],
  ] as const) {
    test(`copies the address where ${when}`, async ({ page }) => {
      await prepareShare(page, dialog);
      await page.goto("/social/");
      await share(page).click();

      await expect(told(page)).toHaveText("Link copied");
      expect((await readLog(page)).at(-1)).toMatch(/\/social\/$/);
      await expect(told(page)).toBeEmpty();
    });
  }

  test("says nothing when somebody closes the dialog", async ({ page }) => {
    await prepareShare(page, "closes");
    await page.goto("/");
    await share(page).click();
    await expect.poll(async () => (await readLog(page)).length).toBe(1);

    await expect(told(page)).toBeEmpty();
  });
});

test("the rows of Contact stay where they first appear", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/contact/");
  await expect(page.locator("button.pyro")).toBeAttached();

  const shift = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        new PerformanceObserver((list) => {
          const shifts = list.getEntries() as (PerformanceEntry & { value: number })[];

          done(shifts.reduce((sum, { value }) => sum + value, 0));
        }).observe({ type: "layout-shift", buffered: true });

        setTimeout(() => done(0), 500);
      }),
  );

  expect(shift).toBeLessThan(0.01);
});
