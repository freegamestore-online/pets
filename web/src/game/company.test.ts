import { expect, it } from "vitest";
import { stroll, place, together } from "./company";
import * as S from "./sim";
import { KINDS } from "./species";

const never = () => 1;
const trio = (kind: (typeof KINDS)[number], over: Partial<S.Pet> = {}) => {
  const p: S.Pet = { ...S.fresh(undefined, kind), adopted: true, name: "Ann", food: 100, water: 100, fun: 100, clean: 100, rest: 100, ...over };
  for (const name of ["Bea", "Cam"]) S.befriend(p, { name, colour: p.colour, style: p.style });
  Object.assign(p, { food: 100, water: 100 });
  return p;
};

it("lets three live together and no more", () => {
  const p = trio("cat");
  expect(S.names(p)).toBe("Ann, Bea and Cam");
  expect(S.befriend(p, { name: "Dot", colour: p.colour, style: p.style })).toBe(false);
  S.swap(p, 1);
  expect(p.name).toBe("Cam");
  expect(S.names(p)).toBe("Ann, Bea and Cam");
});

it("keeps everyone through a save, whoever is being looked after", () => {
  const p = trio("dog");
  S.swap(p, 0);
  S.save(p);
  const q = S.load();
  expect(q.name).toBe("Bea");
  expect(S.names(q)).toBe("Ann, Bea and Cam");
});

it("doesn't save someone who is only being looked at", () => {
  const p = trio("dog");
  p.mates[1]!.trial = true;
  expect(S.names(p)).toBe("Ann and Bea");
  S.save(p);
  expect(S.names(S.load())).toBe("Ann and Bea");
});

it.each(KINDS)("three of a %s live well when they're looked after, and get hungry sooner than one", (kind) => {
  const p = trio(kind);
  p.split = kind !== "fish"; // some of them need a wall to live in peace
  const one = { ...trio(kind), mates: [] };
  S.live(p, 0.2, false, never);
  S.live(one, 0.2, false, never);
  expect(p.food).toBeLessThan(one.food);
  for (let i = 0; i < 60; i++) {
    S.live(p, 0.1, false, never);
    Object.assign(p, { food: 95, water: 95, clean: 95, rest: 95 });
    S.each(p, () => (p.fun = 90));
  }
  expect(p.alive).toBe(true);
  expect(Math.min(...S.everyone(p).map((m) => m.health))).toBeGreaterThan(80);
});

it("goes on with the others after a loss", () => {
  const p = trio("rabbit");
  p.mates[0]!.health = 1;
  p.food = p.water = 0;
  for (let i = 0; i < 40 && p.alive; i++) S.live(p, 0.05, false, never);
  expect(p).toMatchObject({ alive: false, name: "Bea" });
  expect(S.nextMate(p)).toBe(true);
  expect(p.alive).toBe(true);
  expect(S.names(p)).toBe("Ann and Cam");
  expect(p.past[0]!.name).toBe("Bea");
});

it.each(KINDS)("what a %s does with a friend stays inside its home, in order", (kind) => {
  for (let n = 0; n < 200; n++) {
    const reach = 60 + Math.random() * 45;
    const nose = 20 + Math.random() * 50;
    const at = () => (Math.random() * 2 - 1) * reach;
    const beats = together(kind, { a: at(), b: at(), c: n % 2 ? at() : undefined, nose, reach, walk: (d) => d / 60 }, Math.random);
    expect(beats.length).toBeGreaterThan(1);
    beats.forEach((b, i) => {
      if (b.go !== undefined) expect(Math.abs(b.go)).toBeLessThanOrEqual(reach + nose * 1.1);
      if (i) expect(b.t).toBeGreaterThanOrEqual(beats[i - 1]!.t);
      if (b.who === 2) expect(n % 2).toBe(1);
      expect(b.t).toBeLessThan(40);
    });
  }
});

it("never lets a bird walk through its neighbour", () => {
  for (let n = 0; n < 300; n++) {
    const x = stroll("budgie", 0, [-50, 50], 100, 30, Math.random);
    expect(Math.abs(x)).toBeLessThanOrEqual(20);
  }
  expect([0, 1, 2].map((l) => place(l, 3, 100))).toEqual([-86, 0, 86]);
});
