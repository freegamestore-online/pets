import { expect, it } from "vitest";
import * as S from "./sim";
import { type Kind, KINDS, SPECIES } from "./species";

const never = () => 1; // no chance illness
const adopted = (over: Partial<S.Pet> = {}, kind: Kind = "dog"): S.Pet => ({ ...S.fresh(undefined, kind), adopted: true, food: 100, water: 100, fun: 100, clean: 100, rest: 100, ...over });

/** Days until she dies if nobody looks after her. */
const lasts = (away: boolean, kind: Kind) => {
  const p = adopted({}, kind);
  let d = 0;
  while (p.alive && d < 20) {
    S.live(p, 0.02, away, never);
    d += 0.02;
  }
  return d;
};

it.each(KINDS)("a %s survives a missed day but not being forgotten", (kind) => {
  const p = adopted({}, kind);
  S.live(p, 1, true, never);
  expect(p.alive).toBe(true);
  expect(p.health).toBeGreaterThan(60);
  expect(lasts(true, kind)).toBeGreaterThan(2);
  expect(lasts(true, kind)).toBeLessThan(5);
  expect(lasts(false, kind)).toBeLessThan(5);
});

it.each(KINDS)("a %s lives happily for weeks with good care", (kind) => {
  const p = adopted({}, kind);
  const good = SPECIES[kind].foods.filter((f) => !f.bad);
  for (let i = 0; i < 90; i++) {
    S.live(p, 1 / 3, true, never);
    S.feed(p, good[i % good.length]!);
    S.pour(p, 0.8);
    S.scrub(p);
    S.amuse(p, 60);
  }
  expect(p.alive).toBe(true);
  expect(p.health).toBeGreaterThan(95);
  expect(S.bondLevel(p)).toBeGreaterThan(5);
});

it("gets ill from the wrong food and better with two doses", () => {
  const p = adopted();
  S.feed(p, SPECIES.dog.foods.find((f) => f.bad)!);
  expect(p.ill?.kind).toBe("tummy");
  expect(S.refuses(p, true)).toContain("ill");
  S.dose(p);
  expect(S.dose(p)).toContain("too soon");
  S.live(p, 0.25, false, never);
  expect(S.dose(p)).toContain("better");
  expect(p.ill).toBeNull();
});

it("can die of an illness nobody treats, and is remembered", () => {
  const p = adopted();
  S.catchIll(p, "cold");
  p.health = 1;
  S.live(p, 0.2, false, never);
  expect(p.alive).toBe(false);
  expect(p.cause).toContain("kennel cough");
  const next = S.fresh(p);
  expect(next.past[0]!.name).toBe(SPECIES.dog.name);
  expect(next.alive).toBe(true);
});

it("learns with good timing and only then performs well", () => {
  const p = adopted();
  expect(S.lesson(p, "paw", 1)).toBe(0);
  expect(S.lesson(p, "paw", 5)).toBe(1);
  for (let i = 0; i < 9; i++) S.lesson(p, "paw", 5);
  expect(p.tricks.paw).toBe(5);
  expect(S.willDo(p, "paw", () => 0.95)).toBe(true);
});

it("keeps coins and toys for the next one, who is the same kind", () => {
  const p = adopted({ coins: 50 }, "cat");
  const toy = SPECIES.cat.toys[0]!;
  expect(S.buy(p, toy)).toBe(true);
  expect(S.buy(p, { ...toy, id: "x", cost: 99 })).toBe(false);
  const next = S.fresh(p);
  expect(next).toMatchObject({ kind: "cat", owned: [toy.id], coins: 50 - toy.cost });
});
