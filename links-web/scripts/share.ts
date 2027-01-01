/**
 * Takes the pictures that other sites show beside a link, and the cover of the repository, from the real
 * pages. Run it with `pnpm share` while `pnpm preview` runs, after a change of the logo, a title, or a
 * landscape.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

import { shelves } from "../src/data/shelves.ts";
import { site } from "../src/data/site.ts";

const SIZE = { width: 1200, height: 630 };

/** GitHub asks for another size. */
const COVER = { width: 1280, height: 640 };

const share = (name: string) => `../public/images/share/${name}.png`;

const PICTURES = [
  { file: share("home"), path: "/", title: site.title, text: "All my links.", size: SIZE },
  ...shelves.map(({ slug, name, text }) => ({
    file: share(slug),
    path: `/${slug}/`,
    title: name,
    text,
    size: SIZE,
  })),
  {
    file: "../../links-assets/brand/png/links-cover.png",
    path: "/",
    title: "Links",
    text: "All of Airscript in one place.",
    size: COVER,
  },
];

/** Everything but the picture of a page goes, and what is left fills the frame. */
const STYLE = `
  .bar, .footer, .words, .bubble, .skip, .hero > button { display: none !important; }
  .hero { z-index: 9; }

  .shared { position: fixed; z-index: 99; inset: 56px auto auto 64px; }
  .shared b, .shared span { display: block; font-family: var(--font-pixel); font-weight: 400; }
  .shared b { font-size: 168px; line-height: 0.8; }
  .shared span { margin-top: 28px; font-size: 48px; line-height: 1; }
  .shared-logo { position: fixed; z-index: 99; right: 0; bottom: 0; width: 132px; }
`;

const base = process.argv[2] ?? "http://127.0.0.1:4321";
const drawing = await readFile(
  new URL("../../links-assets/brand/svg/links-app-icon.svg", import.meta.url),
  "base64",
);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

for (const { file, path, title, text, size } of PICTURES) {
  const page = await browser.newPage({
    // The page refuses styles that are not its own.
    bypassCSP: true,
    viewport: size,
    colorScheme: "light",
    reducedMotion: "reduce",
  });

  await page.goto(new URL(path, base).href);
  await page.addStyleTag({ content: STYLE });

  await page.evaluate(
    ({ title, text, drawing }) => {
      const words = document.createElement("div");
      const logo = new Image();

      words.className = "shared";
      words.innerHTML = "<b></b><span></span>";
      words.querySelector("b")!.textContent = title;
      words.querySelector("span")!.textContent = text;
      logo.className = "shared-logo";
      logo.src = `data:image/svg+xml;base64,${drawing}`;
      document.body.append(words, logo);
      dispatchEvent(new Event("resize"));

      return logo.decode();
    },
    { title, text, drawing },
  );

  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  await page.screenshot({ path: fileURLToPath(new URL(file, import.meta.url)) });

  await page.close();
}

await browser.close();
