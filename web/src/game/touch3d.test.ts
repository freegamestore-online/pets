import { beforeEach, describe, expect, it } from "vitest";
import { CALMED, CAUGHT, FREE, ON_FINGER, RUNS, SCARED, tagLines } from "./free";
import { allLines } from "./lines";
import { CATCH, Outing } from "./outing";
import * as S from "./sim";
import { KINDS, type Kind } from "./species";
import { Stage } from "./stage";

/* eslint-disable @typescript-eslint/no-explicit-any */
beforeEach(() => localStorage.clear());

function home(kind: Kind, more: Partial<S.Pet> = {}) {
  localStorage.setItem("pets-tab", JSON.stringify({ ...S.fresh(undefined, kind), kind, adopted: true, name: "Pip", food: 90, water: 90, fun: 80, clean: 95, health: 100, clock: 0.4, guided: true, seen: Date.now(), ...more }));
  const s = new Stage() as any;
  const said: string[] = [];
  const say = s.say.bind(s);
  s.say = (t: string, n?: number) => (said.push(t), say(t, n));
  const run = (secs: number, each?: () => void) => {
    for (let i = 0; i < secs * 30; i++) {
      s.step(1 / 30);
      each?.();
    }
  };
  /** Where her middle is now. */
  const spot = () => {
    const d = s.den, y0 = d.y + s.at.y;
    return [s.at.x, kind === "fish" ? y0 : y0 - 40 * d.size] as const;
  };
  const tap = (held = 0.1) => {
    const [x, y] = spot();
    s.pressed(x, y);
    s.held = held;
    s.lifted(x, y, 0);
  };
  return { s, said, run, tap };
}

const runners = KINDS.filter((k) => k !== "tortoise");
const caught = KINDS.filter((k) => !["tortoise", "fish", "budgie", "parrot"].includes(k));

describe("touching a pet at home", () => {
  it.each(runners)("a quick touch makes a %s move off", (kind) => {
    const { s, run, tap } = home(kind);
    run(1);
    tap();
    let most = 0;
    const x = s.at.x;
    run(2.5, () => (most = Math.max(most, Math.abs(s.at.x - x))));
    expect(most).toBeGreaterThan(30);
  });
  it.each(caught)("a %s runs, and is caught at the fourth touch", (kind) => {
    const { s, said, run, tap } = home(kind);
    run(1);
    for (let i = 1; i < CATCH; i++) {
      tap();
      run(0.5);
    }
    expect(said).toContain(RUNS);
    expect(said).not.toContain(CAUGHT);
    expect(said).not.toContain(SCARED);
    tap();
    run(4);
    expect(said).toContain(kind === "dog" ? CAUGHT : SCARED);
    expect(s.lap).toBeNull();
    expect(s.at.y).toBe(0);
    expect(s.pose.turn).toBeUndefined();
  });
  it("a cat that was caught calms down when she's stroked", () => {
    const { s, said, run, tap } = home("cat");
    run(1);
    for (let i = 0; i < CATCH; i++) {
      tap();
      run(0.4);
    }
    run(1.5);
    expect(s.tag.held).toBeGreaterThan(0);
    const { size, top, y } = s.den;
    for (let i = 0; i < 80 && s.tag.held > 0; i++) {
      s.stroke(s.at.x + s.dir * (18 + (i % 2) * 6), y - top * 0.85, 6 * size);
      run(1 / 30);
    }
    expect(said).toContain(CALMED);
  });
  it("a hand that rests on her doesn't set her off", () => {
    const { s, run, tap } = home("dog");
    run(1);
    tap(0.9);
    expect(s.lap).toBeNull();
  });
  it("a tortoise pulls her head in", () => {
    const { s, said, run, tap } = home("tortoise");
    run(1);
    const x = s.at.x;
    tap();
    run(1);
    expect(said).toContain(FREE.tortoise.chase);
    expect(Math.abs(s.at.x - x)).toBeLessThan(3);
    expect(s.tag.held).toBeGreaterThan(0);
  });
  it.each(["dog", "cat", "budgie"] as Kind[])("a %s that is ill or asleep stays where she is", (kind) => {
    for (const how of ["ill", "asleep"]) {
      const { s, run, tap } = home(kind);
      run(1);
      s.hop = null;
      s.lap = null;
      s.pet[how] = how === "ill" ? "cold" : true;
      const x = s.at.x;
      for (let i = 0; i < 5; i++) tap();
      expect(s.lap).toBeNull();
      expect(s.hop).toBeNull();
      expect(s.at.x).toBe(x);
    }
  });
  it("starting to clean stops the run and puts her back on the floor", () => {
    const { s, run, tap } = home("dog", { clean: 40 });
    run(1);
    tap();
    run(0.6);
    expect(s.lap).not.toBeNull();
    s.startClean();
    run(0.3);
    expect(s.lap).toBeNull();
    expect(s.at.y).toBe(0);
  });
  it("records every new line, with words that fit a boy as well", () => {
    const spoken = new Set(allLines());
    for (const k of KINDS)
      for (const t of tagLines(k)) {
        expect(spoken.has(t), t).toBe(true);
        expect(t).not.toMatch(/\b(she|her|hers|he|him|his)\b/i);
      }
  });
});

describe("dirt", () => {
  const sum = (s: any) => s.mud.reduce((n: number, v: number) => n + v, 0);
  it("follows the score smoothly, there and back", () => {
    for (let c = 0; c <= 100; c += 5) expect(S.cleanOf(S.dirtOf(c))).toBeCloseTo(c, 5);
    for (let c = 1; c <= 100; c++) expect(S.dirtOf(c - 1) - S.dirtOf(c)).toBeLessThan(0.17);
  });
  it.each(KINDS)("a %s never jumps from clean to dirty", (kind) => {
    const { s, run } = home(kind, { clean: 95 });
    run(1);
    let was = sum(s), jump = 0;
    s.idleIn = 99;
    for (let c = 95; c > 40; c -= 0.5) {
      s.pet.clean = c;
      run(0.2, () => {
        jump = Math.max(jump, sum(s) - was);
        was = sum(s);
      });
    }
    expect(was).toBeGreaterThan(4);
    expect(jump).toBeLessThan(0.25);
  });
  it.each(["dog", "cat", "pony", "tortoise", "rabbit"] as Kind[])("starting to clean a %s shows no dirt that wasn't there", (kind) => {
    const { s, run } = home(kind, { clean: 55 });
    run(3);
    const was = sum(s);
    expect(was).toBeGreaterThan(3);
    s.startClean();
    expect(s.mode).toBe("clean");
    expect(sum(s) - was).toBeLessThan(0.1);
  });
  it("keeps what was washed off when you stop halfway", () => {
    const { s, run } = home("dog", { clean: 45 });
    run(3);
    const was = s.pet.clean;
    s.startClean();
    run(0.1);
    for (let i = 0; i < 12; i++) if (s.mud[i] > 0 && i === 1) {
      const m = s.messAt(i);
      for (let n = 0; n < 12; n++) s.rub(m.x, m.y, 6);
    }
    expect(s.pet.clean).toBeGreaterThan(was + 8);
    expect(s.pet.clean).toBeLessThan(100);
    const now = s.pet.clean;
    s.home();
    run(2);
    expect(s.pet.clean).toBeGreaterThan(now - 1);
    expect(sum(s)).toBeCloseTo(S.dirtOf(s.pet.clean), 0);
  });
});

describe("chasing in the room", () => {
  function room(kind: Kind) {
    let seed = 7;
    const said: string[] = [];
    let made = 0;
    const o = new Outing(
      { kind, size: 1, pet: () => {}, sfx: () => {}, rnd: () => (seed = (seed * 16807) % 2147483647) / 2147483647, toys: [] } as never,
      { say: (t: string) => said.push(t), touch: () => null, trust: () => {}, fun: () => {}, clock: 0.4, treat: "seed", grown: 1, safe: true, made: () => made++ } as never,
    ) as any;
    const run = (secs: number) => {
      for (let i = 0; i < secs * 30; i++) o.step(1 / 30);
    };
    const tap = () => {
      const [x, y, k] = o.seen();
      o.press(x, y - 30 * k);
      o.lift();
    };
    return { o, said, run, tap };
  }
  it.each(caught)("a %s runs when touched and can be caught", (kind) => {
    const { o, said, run, tap } = room(kind);
    expect(o.phase).toBe("open");
    o.letOut();
    run(6);
    expect(o.phase).toBe("out");
    const from = { ...o.at };
    tap();
    expect(o.running).toBe(true);
    run(0.8);
    expect(Math.hypot(o.at.x - from.x, o.at.z - from.z)).toBeGreaterThan(15);
    for (let i = 0; i < 6 && !said.includes(CAUGHT) && !said.includes(SCARED); i++) {
      tap();
      run(0.7);
    }
    expect(said).toContain(kind === "dog" ? CAUGHT : SCARED);
  });
  it.each(["budgie", "parrot"] as Kind[])("a %s comes to a finger that keeps still", (kind) => {
    const { o, said, run } = room(kind);
    o.letOut();
    run(25);
    expect(o.phase).toBe("out");
    o.fear = 0;
    for (let i = 0; i < 20 && !said.includes(ON_FINGER); i++) {
      o.press(180, 330);
      run(4);
      if (!said.includes(ON_FINGER)) o.lift();
    }
    expect(said).toContain(ON_FINGER);
  });
});
