import type { Kind } from "./species";

/**
 * Two or three of the same pet in one home: how big each is drawn, where each belongs, and what
 * they do together when nobody asks anything of them. Lanes are counted in the order they moved in.
 */

const bird = (k: Kind) => k === "budgie" || k === "parrot";
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** With more of them in the room, each is a little smaller, so that all of them fit. */
export function shrink(k: Kind, n: number): number {
  const by: [number, number] = k === "budgie" ? [0.96, 0.92] : k === "parrot" ? [0.82, 0.72] : k === "fish" ? [0.9, 0.82] : k === "hamster" || k === "tortoise" ? [0.86, 0.78] : [0.82, 0.72];
  return n < 2 ? 1 : by[n === 2 ? 0 : 1];
}

/** How far back or forward a lane is. Birds share one perch, and fish hang in the water. */
export function depth(k: Kind, lane: number, n: number, split = false): number {
  if (n < 2 || bird(k)) return 0;
  if (k === "fish") return n === 2 ? [-34, 26][lane]! : [-44, 34, -4][lane]!;
  // With a wall between them, each has a strip of the floor to herself.
  if (split) return n === 2 ? [-32, 12][lane]! : [-46, 14, -16][lane]!;
  const deep = k === "hamster" || k === "tortoise" ? 0.6 : 1;
  return (n === 2 ? [-12, 8][lane]! : [-22, 8, -8][lane]!) * deep;
}

/** Where each one rests. `reach` is how far from the middle there is room. */
export function place(lane: number, n: number, reach: number): number {
  if (n < 2) return 0;
  return Math.round((n === 2 ? [-0.55, 0.55][lane]! : [-0.86, 0, 0.86][lane]!) * reach);
}

/** Somewhere new to go, away from the others. On a perch nobody can walk through a neighbour. */
export function stroll(k: Kind, x: number, others: number[], reach: number, gap: number, rnd: () => number): number {
  let lo = -reach, hi = reach;
  if (bird(k))
    for (const o of others) {
      if (o < x) lo = Math.max(lo, o + gap);
      else hi = Math.min(hi, o - gap);
    }
  if (hi <= lo) return x;
  let best = x, far = -1;
  for (let i = 0; i < 5; i++) {
    const at = lo + rnd() * (hi - lo);
    const free = Math.min(gap, ...others.map((o) => Math.abs(o - at)));
    if (free > far + 1) [best, far] = [at, free];
  }
  return Math.round(best);
}

/** One thing one of them does at a moment: `who` is 0 or 1 for the two who began it, 2 for the third. */
export interface Beat {
  t: number;
  who: 0 | 1 | 2;
  go?: number;
  y?: number;
  fast?: number;
  face?: 1 | -1;
  act?: [name: string, secs: number];
  hearts?: number;
}
/** What is known about the two who meet: where they are, how long one is from middle to nose, how much room there is. */
export interface Meeting {
  a: number;
  b: number;
  c?: number;
  nose: number;
  reach: number;
  walk: (d: number) => number;
}

/** What they do together. It's different for each animal, as it is in real life. */
export function together(k: Kind, m: Meeting, rnd: () => number): Beat[] {
  const { reach, nose, walk } = m;
  const left = m.a <= m.b ? 0 : 1;
  const [l, r] = left === 0 ? ([0, 1] as const) : ([1, 0] as const);
  const [xl, xr] = [Math.min(m.a, m.b), Math.max(m.a, m.b)];
  const out: Beat[] = [];
  /** They come nose to nose, or side by side, and it's the moment they are both there. */
  const meet = (gap: number) => {
    const mid = clamp((xl + xr) / 2, Math.max(0, reach - gap / 2));
    const to: [number, number] = [mid - gap / 2, mid + gap / 2];
    out.push({ t: 0, who: l, go: to[0] }, { t: 0, who: r, go: to[1] });
    const t = Math.max(walk(Math.abs(to[0] - xl)), walk(Math.abs(to[1] - xr))) + 0.1;
    out.push({ t, who: l, face: 1 }, { t, who: r, face: -1 });
    return { t, mid, to };
  };
  const side = rnd() < 0.5 ? 1 : -1;

  if (k === "dog") {
    // One asks for a game with a bow. Then they run after each other.
    const { t } = meet(nose * 2.1);
    out.push({ t: t + 0.1, who: 0, act: ["bow", 1.3] }, { t: t + 0.9, who: 1, act: ["happy", 0.9] });
    let at = t + 1.9;
    for (let i = 0; i < 3; i++) {
      const x = side * (i % 2 ? -1 : 1) * reach;
      out.push({ t: at, who: 0, go: x, fast: 2.4 }, { t: at + 0.3, who: 1, go: x * 0.55, fast: 2.2 });
      at += walk(reach * 2) / 2.2 + 0.25;
    }
    out.push({ t: at, who: 0, act: ["happy", 1] }, { t: at + 0.2, who: 1, act: ["happy", 1], hearts: 2 });
  } else if (k === "cat") {
    // A nose touch says hello. One washes the other, or both have had enough and go their own way.
    const { t } = meet(nose * 1.75);
    out.push({ t: t + 0.1, who: 0, act: ["boop", 1.1] }, { t: t + 0.2, who: 1, act: ["boop", 1.1] });
    if (rnd() < 0.6) out.push({ t: t + 1.5, who: 0, act: ["groom", 2.4] }, { t: t + 1.6, who: 1, act: ["sit", 2.4], hearts: 2 });
    else out.push({ t: t + 1.6, who: 0, go: left === 0 ? -reach : reach }, { t: t + 1.6, who: 1, act: ["look", 1.8] });
  } else if (k === "rabbit") {
    // Friends wash each other's faces, then lie down side by side.
    const { t } = meet(nose * 1.7);
    out.push({ t: t + 0.1, who: 0, act: ["groom", 1.8] }, { t: t + 0.2, who: 1, act: ["down", 1.8], hearts: 2 });
    out.push({ t: t + 2.2, who: 0, act: ["flop", 2.8] }, { t: t + 2.5, who: 1, act: ["flop", 2.6] });
  } else if (k === "guinea") {
    // They trot in a line, and jump for joy.
    let at = 0;
    for (const x of [side * reach, -side * reach * 0.7]) {
      const s = Math.sign(x);
      out.push({ t: at, who: 0, go: x, fast: 1.5 }, { t: at + 0.25, who: 1, go: x - s * nose * 1.7, fast: 1.5 });
      if (m.c !== undefined) out.push({ t: at + 0.5, who: 2, go: x - s * nose * 3.2, fast: 1.5 });
      at += walk(reach * 2) / 1.5 + 0.5;
    }
    out.push({ t: at, who: 0, act: ["happy", 1.1] }, { t: at + 0.3, who: 1, act: ["happy", 1.1], hearts: 2 }, { t: at + 1.5, who: 1, act: ["speak", 1] });
  } else if (k === "fish") {
    let at = 0;
    for (const x of [side * reach, -side * reach]) {
      const y = -30 + rnd() * 40;
      out.push({ t: at, who: 0, go: x, y, fast: 1.3 }, { t: at + 0.35, who: 1, go: x - Math.sign(x) * nose * 1.6, y: y + 16, fast: 1.3 });
      if (m.c !== undefined) out.push({ t: at + 0.7, who: 2, go: x - Math.sign(x) * nose * 3, y: y - 12, fast: 1.3 });
      at += walk(reach * 2) / 1.3 + 0.5;
    }
  } else if (bird(k)) {
    // Close together on the perch: one tidies the other's head feathers. Then they sing.
    const { t } = meet(nose * 1.25);
    out.push({ t: t + 0.2, who: 0, act: ["preen", 2.4] }, { t: t + 0.3, who: 1, act: ["enjoy", 2.4], hearts: 2 });
    out.push({ t: t + 3, who: 1, act: ["sing", 1.8] }, { t: t + 3.3, who: 0, act: ["sing", 1.8] });
    out.push({ t: t + 5.4, who: l, go: xl }, { t: t + 5.4, who: r, go: xr });
  } else if (k === "pony") {
    // Nibbling each other's necks is how ponies make friends.
    const { t } = meet(nose * 1.7);
    out.push({ t: t + 0.1, who: 0, act: ["boop", 2.4] }, { t: t + 0.4, who: 1, act: ["boop", 2.4], hearts: 2 });
  } else if (k === "hamster") {
    // They sniff, and want nothing to do with each other.
    const { t } = meet(nose * 1.9);
    out.push({ t: t + 0.1, who: 0, act: ["look", 0.9] }, { t: t + 0.3, who: 1, act: ["stand", 1.1] });
    out.push({ t: t + 1.5, who: l, go: -reach, fast: 2 }, { t: t + 1.5, who: r, go: reach, fast: 2 });
  } else {
    // Tortoises hardly notice each other.
    out.push({ t: 0, who: 0, go: clamp(-m.a, reach) }, { t: 1, who: 1, act: ["look", 2] });
  }
  const room = Math.max(reach, nose * 1.1);
  for (const b of out) if (b.go !== undefined) b.go = clamp(b.go, room);
  return out.sort((p, q) => p.t - q.t);
}

/** Said the first time they do it, with their names in front. */
export const TOGETHER: Record<Kind, string> = {
  dog: "are playing chase.",
  cat: "say hello, nose to nose.",
  rabbit: "are washing each other.",
  hamster: "don't want to be friends.",
  guinea: "are running in a line.",
  fish: "are swimming together.",
  tortoise: "each go their own way.",
  budgie: "are cuddling up on the perch.",
  parrot: "are tidying each other's feathers.",
  pony: "are nibbling each other's necks.",
};
/** Those who are glad of the company. */
export const glad = (k: Kind) => k !== "hamster" && k !== "tortoise";
