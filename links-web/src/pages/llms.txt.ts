import type { APIRoute } from "astro";

import { type Entry, shelves } from "../data/shelves";
import { site } from "../data/site";

const line = ({ name, text, url }: Entry, page: string) => `- [${name}](${url ?? page}): ${text}`;

/** All links in plain words, for assistants that answer questions about them. */
export const GET: APIRoute = ({ site: home }) => {
  const parts = [
    `# ${site.title} ${site.name}`,
    `> ${site.description}`,
    `- [Website](${site.home}): Who Airscript is, with a story and a game.`,
  ];

  for (const { slug, name, text, entries } of shelves) {
    const page = new URL(`/${slug}/`, home).href;

    parts.push(`## [${name}](${page})`, text, entries.map((entry) => line(entry, page)).join("\n"));
  }

  return new Response(`${parts.join("\n\n")}\n`);
};
