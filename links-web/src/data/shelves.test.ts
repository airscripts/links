import { describe, expect, it } from "vitest";

import { shelves } from "./shelves";

describe("the links", () => {
  const entries = shelves.flatMap((shelf) => shelf.entries);

  it("lead to other sites over a secure connection", () => {
    for (const { name, url } of entries) if (url) expect(url, name).toMatch(/^https:\/\//);
  });

  it("have one button that knows the address for email, and it is in Contact", () => {
    const hidden = shelves.flatMap(({ slug, entries }) =>
      entries.filter(({ url }) => !url).map(({ name }) => `${slug}: ${name}`),
    );

    expect(hidden).toEqual(["contact: Email"]);
  });

  it("have names and texts that fit in one line of a phone", () => {
    for (const { name, text } of entries) {
      expect(name.length, name).toBeLessThanOrEqual(20);
      expect(text.length, name).toBeLessThanOrEqual(30);
    }
  });

  it("stand on each page only once", () => {
    for (const { slug, entries } of shelves) {
      expect(new Set(entries.map(({ name }) => name)).size, slug).toBe(entries.length);
    }
  });
});
