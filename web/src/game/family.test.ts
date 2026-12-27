import { expect, it } from "vitest";
import * as F from "./family";
import * as S from "./sim";
import { KINDS, type Kind } from "./species";
import { he } from "./words";

const home = (kind: Kind, sexes: string, over: Partial<S.Pet> = {}) => {
  const p: S.Pet = { ...S.fresh(undefined, kind), adopted: true, name: "Ann", sex: sexes[0] as F.Sex, age: 5, home: 9, food: 95, water: 95, ...over };
  [...sexes.slice(1)].forEach((s, i) => S.befriend(p, { name: ["Bea", "Cam"][i]!, sex: s as F.Sex, colour: p.colour, style: p.style }));
  for (const m of p.mates) Object.assign(m, { home: 9, age: 5 });
  return p;
};
/** Lives through some days with everything she needs. */
const days = (p: S.Pet, n: number, rnd: () => number = () => 0.5, away = false) => {
  for (let i = 0; i < n * 100; i++) {
    Object.assign(p, { food: 95, water: 95, clean: 95, rest: 95 });
    S.each(p, () => (p.fun = 90));
    S.live(p, 0.01, away, rnd);
  }
};

it("lets those fight who fight in real life", () => {
  const fights = (k: Kind, sexes: string, over = {}) => {
    const p = home(k, sexes, over);
    days(p, 4, () => 0.99);
    return p.fights;
  };
  expect(fights("hamster", "ff")).toBeGreaterThan(0);
  expect(fights("rabbit", "mm")).toBeGreaterThan(0);
  expect(fights("tortoise", "mm")).toBeGreaterThan(0);
  expect(fights("cat", "mm")).toBeGreaterThan(0);
  expect(fights("parrot", "ff")).toBeGreaterThan(0);
  expect(fights("guinea", "mmm")).toBeGreaterThan(0);
  expect(fights("dog", "ff")).toBe(0);
  expect(fights("cat", "ff")).toBe(0);
  expect(fights("guinea", "ff")).toBe(0);
  expect(fights("budgie", "fm")).toBe(0);
  expect(fights("fish", "mmm")).toBe(0);
  expect(fights("pony", "ff")).toBe(0);
});

it("warns before a fight, hurts nobody badly, and a wall keeps them safe", () => {
  const p = home("hamster", "mm");
  let warned = false;
  for (let i = 0; i < 300 && !p.fights; i++) {
    days(p, 0.01, () => 0.99);
    if (!p.fights) warned ||= F.tense(p);
  }
  expect(warned).toBe(true);
  expect(p.fights).toBe(1);
  expect(S.everyone(p).filter((m) => m.ill?.kind === "bite")).toHaveLength(1);
  expect(Math.min(...S.everyone(p).map((m) => m.health))).toBeGreaterThan(50);
  p.split = true;
  days(p, 3, () => 0.99);
  expect(p.fights).toBe(1);
  expect(p.strife).toBe(0);
});

it("has no fights while the game is closed", () => {
  const p = home("hamster", "mm");
  days(p, 5, () => 0.99, true);
  expect(p.fights).toBe(0);
  expect(p.strife).toBeLessThanOrEqual(70);
});

it.each(KINDS)("a girl and a boy %s can have babies, and two of the same can't", (kind) => {
  for (const same of ["ff", "mm"]) {
    const p = home(kind, same);
    for (let i = 0; i < 1000; i++) {
      p.strife = 0;
      F.brood(p, 0.01, () => 0);
    }
    expect(p.litter).toBeUndefined();
  }
  const p = home(kind, "fm");
  const y = F.YOUNG[kind];
  p.strife = 0;
  F.brood(p, 0.01, () => 0);
  expect(p.due).toBe(y.wait);
  let t = 0;
  while (!p.litter && t++ < 2000) F.brood(p, 0.01, () => 0.5);
  expect(p.litter!.size).toBeGreaterThanOrEqual(y.few);
  expect(p.litter!.size).toBeLessThanOrEqual(y.many);
  expect(F.rehome(p)).toBe(false);
  while (!F.grown(p) && t++ < 4000) F.brood(p, 0.01, () => 0.5);
  const n = p.litter!.size;
  for (let i = 0; i < n; i++) expect(F.rehome(p)).toBe(true);
  expect(p.litter).toBeUndefined();
  expect(p.homed).toBe(n);
});

it("has no babies after the operation, or with the wall up", () => {
  for (const change of [{ fixed: true }, { split: true }]) {
    const p = home("rabbit", "fm", change);
    for (let i = 0; i < 1000; i++) {
      p.strife = 0;
      F.brood(p, 0.01, () => 0);
    }
    expect(p.due).toBeUndefined();
  }
});

it("keeps a pet from before as a girl, with everything she had", () => {
  const { sex: _, split: __, strife: ___, ...old } = home("cat", "ff", { colour: "ginger", bond: 40 });
  localStorage.setItem("pets-tab", JSON.stringify({ ...old, v: 1, seen: Date.now(), mates: old.mates.map(({ sex: _s, home: _h, ...m }) => m) }));
  const p = S.load();
  expect(p).toMatchObject({ sex: "f", colour: "ginger", bond: 40, split: false, strife: 0 });
  expect(p.mates[0]!.sex).toBe("f");
});

it("speaks of a boy", () => {
  expect(he("m", "She's full. Give her different foods in her bowl. Stroke her.")).toBe("He's full. Give him different foods in his bowl. Stroke him.");
  expect(he("f", "She's full.")).toBe("She's full.");
});

it("never calls a pet he or she by the sex of another", () => {
  // The screen words each message for the pet in the lead, so one about a friend can't say he or she.
  for (const kind of KINDS) {
    const p = home(kind, "fm", { food: 95, water: 95, clean: 95, rest: 95 });
    const [bea] = p.mates;
    for (const state of [{ ill: { kind: "cold" as const, doses: 0, wait: 0 } }, { health: 20 }, { fun: 5 }]) {
      Object.assign(bea!, { ill: null, health: 100, fun: 90 }, state);
      const said = S.plea(p);
      expect(said).toContain("Bea");
      expect(he("m", said)).toBe(said);
    }
  }
});
