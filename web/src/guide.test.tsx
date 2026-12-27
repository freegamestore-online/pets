import { expect, it } from "vitest";
import { GUIDES, pageOf, tipFor, TOPICS } from "./game/guides";
import { KINDS, SPECIES } from "./game/species";

it.each(KINDS)("has a full care guide for a %s", (kind) => {
  const g = GUIDES[kind];
  for (const { id } of TOPICS) {
    expect(pageOf(kind, id).length).toBeGreaterThanOrEqual(2);
    // Short enough for a child, and for the card over the scene.
    for (const line of pageOf(kind, id)) expect(line.length).toBeLessThanOrEqual(96);
    const seen = pageOf(kind, id).map((_, i) => tipFor(kind, id, i));
    expect(new Set(seen).size).toBe(pageOf(kind, id).length);
  }
  expect(g.never.join(" ").length).toBeGreaterThan(20);
  expect(g.vet.length).toBeGreaterThan(10);
});

it("warns about every harmful food that the game offers", () => {
  const word: Record<string, string> = { "raw potato": "potato", "lawn clippings": "grass", sprayed: "sprayed" };
  for (const kind of KINDS)
    for (const f of SPECIES[kind].foods.filter((x) => x.bad)) {
      const text = (GUIDES[kind].never.join(" ") + " " + GUIDES[kind].food.join(" ")).toLowerCase();
      const names = (word[f.name.toLowerCase()] ?? f.name.toLowerCase()).split(" ");
      expect(names.some((n) => text.includes(n.replace(/s$/, ""))), `${kind}: ${f.name}`).toBe(true);
    }
});
