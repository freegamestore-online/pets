import { describe, expect, it } from "vitest";
import { FREE, freeWords } from "./free";
import { allLines } from "./lines";
import { Outing } from "./outing";
import { KINDS } from "./species";
import { type Part, Strokes, taste } from "./touch";

const PARTS: Part[] = ["head", "ears", "neck", "back", "rump", "belly", "tail", "legs"];
const roamers = KINDS.filter((k) => k !== "fish");

function outing(kind: (typeof KINDS)[number], part?: Part | null) {
  let seed = 7;
  const said: string[] = [];
  let trust = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const o = new Outing(
    { kind, size: 1, pet: () => {}, sfx: () => {}, rnd, toys: [] } as never,
    { say: (t) => said.push(t), touch: () => part, trust: (n) => (trust += n), fun: () => {}, clock: 0.4, treat: "seed", grown: 1 },
  );
  const run = (s: number) => {
    for (let i = 0; i < s * 30; i++) o.step(1 / 30);
  };
  const safe = () => o.risks.forEach((r) => o.fix(r.id));
  return { o, said, run, safe, trust: () => trust };
}

describe("strokes", () => {
  it.each(KINDS)("a %s has a place it likes, except a fish, and one it doesn't", (kind) => {
    expect(PARTS.some((p) => taste(kind, p) > 0)).toBe(kind !== "fish");
    expect(PARTS.some((p) => taste(kind, p) < 0)).toBe(true);
  });
  it.each(roamers)("a %s gets cross when a sore spot is rubbed, and calms down", (kind) => {
    const s = new Strokes(), bad = PARTS.find((p) => taste(kind, p) < 0)!;
    let cross = false;
    for (let i = 0; i < 200; i++) cross ||= s.feel(kind, bad, 10) === "cross";
    expect(cross).toBe(true);
    for (let i = 0; i < 1200; i++) s.step(1 / 30);
    expect(s.cross).toBeLessThan(0.05);
  });
});

describe("free time", () => {
  it.each(roamers)("a %s stays in until it is safe, and comes home again", (kind) => {
    const { o, run, safe, said, trust } = outing(kind, null);
    o.letOut();
    run(1);
    expect(o.phase).toBe("safe");
    safe();
    run(1);
    o.letOut();
    run(14);
    expect(o.phase).toBe("out");
    run(30);
    o.callHome();
    run(70);
    expect(o.phase).toBe("over");
    expect(o.over).toBe(true);
    expect(trust()).toBeGreaterThan(0);
    // Each risk is explained, in a line that the voice can read.
    const spoken = new Set(allLines());
    for (const r of FREE[kind].risks) expect(said).toContain(r.done);
    for (const t of said) expect(spoken.has(t), t).toBe(true);
  });
  it("records every line about touch and free time", () => {
    const spoken = new Set(allLines());
    for (const k of KINDS) for (const t of freeWords(k)) expect(spoken.has(t), t).toBe(true);
  });
});
