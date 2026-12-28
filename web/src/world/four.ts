/** The bones of every animal on four legs, and how she stands, walks, sits and lies down. */
import type { Pose } from "../game/art";
import { at, clamp, type M4, mix, move, smooth, times, turn, type V3 } from "./math";

export const BONES = ["hips", "spine", "chest", "neck", "head", "jaw", "earL", "earR", "tail1", "tail2", "tail3", "tail4", "tail5",
  "armL", "foreL", "pawL", "armR", "foreR", "pawR", "thighL", "shinL", "hockL", "toeL", "thighR", "shinR", "hockR", "toeR", "tipL", "tipR"];
export const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<string, number>;

/** Where the joints are when she stands still. Only the left side; the right one is its mirror. */
export interface Frame {
  hips: V3;
  spine: V3;
  chest: V3;
  neck: V3;
  head: V3;
  jaw: V3;
  ear: V3;
  tail: V3[]; // five joints
  arm: V3;
  elbow: V3;
  wrist: V3;
  paw: V3;
  thigh: V3;
  knee: V3;
  hock: V3;
  toe: V3;
}

type P2 = [number, number];
/** One way of standing. Angles are turns away from standing still, in radians; up is positive. */
export interface Stance {
  /** Hips moved. */
  x: number;
  y: number;
  /** Turn of the back at the hips and at the chest. */
  rump: number;
  chest: number;
  neck: number;
  head: number;
  jaw: number;
  /** Head turned to us, and tilted. */
  look: number;
  tilt: number;
  /** Ears laid back 0 to 1. */
  ears: number;
  /** Lift of each tail joint and how far it swings to the side. */
  tail: number[];
  sway: number;
  curl: number;
  /** Feet: moved from where they stand. Left fore, right fore, left hind, right hind. */
  feet: P2[];
  /** How far the wrist folds, and how flat the hind foot lies (1 = heel on the floor). */
  wrist: P2;
  heel: P2;
  /** Legs spread to the side. */
  splay: number;
}

export const STILL: Stance = {
  x: 0, y: 0, rump: 0, chest: 0, neck: 0, head: 0, jaw: 0, look: 0, tilt: 0, ears: 0, tail: [0, 0, 0, 0, 0], sway: 0, curl: 0,
  feet: [[0, 0], [0, 0], [0, 0], [0, 0]], wrist: [0, 0], heel: [0, 0], splay: 0,
};
export const stance = (s: Partial<Stance>): Stance => ({ ...STILL, ...s });

export function blend(a: Stance, b: Stance, k: number): Stance {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = {} as Record<string, unknown>;
  for (const key of Object.keys(a) as (keyof Stance)[]) {
    const x = a[key], y = b[key];
    o[key] = typeof x === "number" ? mix(x, y as number, k) : (x as (number | P2)[]).map((v, i) => {
      const w = (y as (number | P2)[])[i]!;
      return typeof v === "number" ? mix(v, w as number, k) : [mix(v[0], (w as P2)[0], k), mix(v[1], (w as P2)[1], k)];
    });
  }
  return o as unknown as Stance;
}

const flip = (p: V3): V3 => [p[0], p[1], -p[2]];
const ang = (a: V3, b: V3) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const far = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Puts joint `j` of the resting animal at `p`, turned. */
const put = (p: V3, r: M4, j: V3) => times(times(move(...p), r), move(-j[0], -j[1], -j[2]));
const pz = (a: number) => turn(0, 0, a);

/** Bends a leg of two bones from s to e. `way` is the side the middle joint sticks out to. */
function bend(s: V3, e: V3, a: number, b: number, way: number): { mid: V3; end: V3 } {
  let dx = e[0] - s[0], dy = e[1] - s[1];
  let d = Math.hypot(dx, dy) || 1e-3;
  const m = clamp(d, Math.abs(a - b) + 0.4, (a + b) * 0.998);
  dx *= m / d;
  dy *= m / d;
  d = m;
  const u = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * way + Math.atan2(dy, dx);
  return { mid: [s[0] + Math.cos(u) * a, s[1] + Math.sin(u) * a, s[2]], end: [s[0] + dx, s[1] + dy, e[2]] };
}

export function bonesOf(f: Frame, s: Stance): M4[] {
  const o: M4[] = [];
  const set = (n: string, m: M4) => (o[B[n]!] = m);
  const hipAt: V3 = [f.hips[0] + s.x, f.hips[1] + s.y, 0];
  const hips = set("hips", put(hipAt, pz(s.rump), f.hips));
  const spine = set("spine", put(at(hips, f.spine), pz(mix(s.rump, s.chest, 0.5)), f.spine));
  const chest = set("chest", put(at(spine, f.chest), pz(s.chest), f.chest));
  const neck = set("neck", put(at(chest, f.neck), times(turn(0, -s.look * 0.3, 0), pz(s.neck)), f.neck));
  const face = times(turn(0, -s.look, 0), times(pz(s.head), turn(s.tilt, 0, 0)));
  const head = set("head", put(at(neck, f.head), face, f.head));
  set("jaw", put(at(head, f.jaw), times(face, pz(-s.jaw)), f.jaw));
  set("earL", put(at(head, f.ear), times(face, turn(s.ears * 0.5, s.ears * 0.5, s.ears * 0.75)), f.ear));
  set("earR", put(at(head, flip(f.ear)), times(face, turn(-s.ears * 0.5, -s.ears * 0.5, s.ears * 0.75)), flip(f.ear)));
  let up = hips;
  for (let i = 0; i < 5; i++) up = set(`tail${i + 1}`, put(at(up, f.tail[i]!), times(turn(0, s.sway * (0.4 + i * 0.35) + s.curl * (i + 1) * 0.5, 0), pz(-s.tail[i]!)), f.tail[i]!));

  for (const side of [0, 1] as const) {
    const L = side ? "R" : "L";
    const F = (p: V3): V3 => (side ? flip(p) : p);
    const out = (side ? -1 : 1) * s.splay;
    // Fore leg.
    const sh = at(chest, F(f.arm));
    const [fx, fy] = s.feet[side]!;
    const wr = s.wrist[side]!;
    const paw: V3 = [f.paw[0] + fx, f.paw[1] + fy, F(f.paw)[2] + out];
    const wl = far(f.wrist, f.paw), wa = ang(f.paw, f.wrist) - wr;
    const wrist: V3 = [paw[0] + Math.cos(wa) * wl, paw[1] + Math.sin(wa) * wl, F(f.wrist)[2] + out];
    const a = far(f.arm, f.elbow), b = far(f.elbow, f.wrist);
    const l = bend(sh, wrist, a, b, -1);
    l.mid[2] = mix(sh[2], wrist[2], 0.6);
    l.mid[1] = Math.max(l.mid[1], 3.4);
    const limb = (p: V3, q: V3, rp: V3, rq: V3) => pz(ang(p, q) - ang(rp, rq));
    set(`arm${L}`, put(sh, limb(sh, l.mid, f.arm, f.elbow), F(f.arm)));
    set(`fore${L}`, put(l.mid, limb(l.mid, l.end, f.elbow, f.wrist), F(f.elbow)));
    const pm = set(`paw${L}`, put([l.end[0], l.end[1], wrist[2]], pz(-wr), F(f.wrist)));
    set(`tip${L}`, put(at(pm, F(f.paw)), pz(wr > 0 ? -wr * 0.8 : 0), F(f.paw)));
    // Hind leg.
    const hp = at(hips, F(f.thigh));
    const [hx, hy] = s.feet[side + 2]!;
    const flat = s.heel[side]!;
    const toe: V3 = [f.toe[0] + hx, f.toe[1] + hy, F(f.toe)[2] + out];
    const ml = far(f.hock, f.toe);
    const ma = mix(ang(f.toe, f.hock), Math.PI * 0.985, flat);
    const hock: V3 = [toe[0] + Math.cos(ma) * ml, toe[1] + Math.sin(ma) * ml, F(f.hock)[2] + out];
    const h = bend(hp, hock, far(f.thigh, f.knee), far(f.knee, f.hock), 1);
    h.mid[2] = F(f.knee)[2] + out * 0.8;
    set(`thigh${L}`, put(hp, limb(hp, h.mid, f.thigh, f.knee), F(f.thigh)));
    set(`shin${L}`, put(h.mid, limb(h.mid, h.end, f.knee, f.hock), F(f.knee)));
    const turned = ma - ang(f.toe, f.hock);
    set(`hock${L}`, put([h.end[0], h.end[1], hock[2]], pz(turned), F(f.hock)));
    const tip: V3 = at(o[B[`hock${L}`]!]!, F(f.toe));
    set(`toe${L}`, put(tip, pz(0), F(f.toe)));
  }
  return o;
}

/** Feet through one stride, 0 to 1. `gallop` 0 is a walk, 1 the bounding run. */
export function stride(phase: number, reachX: number, lift: number, gallop: number): Pick<Stance, "feet" | "wrist" | "heel"> & { bob: number; rock: number } {
  const when: P2[] = [[0.25, 0.1], [0.75, 0.2], [0, 0.55], [0.5, 0.65]];
  const duty = mix(0.62, 0.36, gallop);
  const fold: number[] = [];
  const feet = when.map(([w, g]) => {
    const p = (((phase + mix(w, g, gallop)) % 1) + 1) % 1;
    if (p < duty) {
      fold.push(0);
      return [mix(reachX, -reachX, p / duty), 0] as P2;
    }
    const q = (p - duty) / (1 - duty);
    fold.push(Math.sin(q * Math.PI));
    const e = q * q * (3 - 2 * q);
    return [mix(-reachX, reachX, e), Math.sin(q * Math.PI) * lift] as P2;
  });
  return { feet, wrist: [fold[0]! * 0.9, fold[1]! * 0.9], heel: [fold[2]! * 0.28, fold[3]! * 0.28], bob: Math.sin(phase * Math.PI * (gallop > 0.5 ? 2 : 4)), rock: Math.sin(phase * Math.PI * 2 + 0.6) * gallop };
}

/** The ways one kind of animal holds herself. `rear` is up on her hind legs, `dip` is her nose in the bowl. */
export interface Ways {
  stand: Stance;
  sit: Stance;
  lie: Stance;
  rear: Stance;
  dip: Stance;
  /** Length of a step, how high she lifts her feet, and how much she bounds when she runs, 0 to 1. */
  step: [number, number, number];
  /** Where a lifted paw goes. */
  wave: P2;
  /** Neck and head when she sleeps, chin on the floor. */
  nap?: P2;
}

export interface Posed {
  bones: M4[];
  /** Puts her in the room: her place, the way she faces, rolling over. */
  place: M4;
  open: number;
  puff: number;
}

/** The way she faces: 1 is right, -1 left, and she turns past us in between. */
export const facing = (face: number, slant = 0.6) => -(slant + (Math.acos(clamp(face, -1, 1)) / Math.PI) * (Math.PI - 2 * slant));

/** Which way a pose looks. */
export const way = (p: Pose) => p.turn ?? facing(p.face);

/** How far her head is turned to us, whichever side she faces. */
export const glance = (p: Pose) => (p.look ?? 0) * clamp(p.face * 2, -1, 1) * (1 - clamp(p.dip));

export function hold(f: Frame, w: Ways, p: Pose, t: number, size: number, height: number): Posed {
  let s = blend(w.stand, w.dip, clamp(p.dip));
  s = blend(s, w.sit, clamp(p.sit));
  s = blend(s, w.rear, clamp(p.rear));
  s = blend(s, w.lie, clamp(p.lie));
  const down = Math.max(clamp(p.sit), clamp(p.lie), clamp(p.rear));
  const o: Stance = { ...s, feet: s.feet.map((q) => [...q] as P2), tail: [...s.tail], wrist: [...s.wrist], heel: [...s.heel] };
  const run = clamp(p.run) * (1 - down);
  if (run > 0.01) {
    const g = smooth(0.55, 1, run) * w.step[2];
    const k = stride(p.step / (Math.PI * 2), w.step[0] * mix(0.7, 1.25, run), w.step[1] * mix(0.8, 1.5, run), g);
    const on = smooth(0, 0.25, run);
    for (let i = 0; i < 4; i++) o.feet[i] = [o.feet[i]![0] + k.feet[i]![0] * on, o.feet[i]![1] + k.feet[i]![1] * on];
    for (let i = 0; i < 2; i++) {
      o.wrist[i] = o.wrist[i]! + k.wrist[i]! * on;
      o.heel[i] = o.heel[i]! + k.heel[i]! * on;
    }
    o.y += k.bob * (0.5 + g * 3) * on;
    o.rump += k.rock * 0.16 * on;
    o.chest -= k.rock * 0.16 * on;
    o.neck += k.rock * 0.08 * on;
  }
  if (p.foot > 0.01) {
    // One paw off the floor, to wave or to wash.
    o.feet[1] = [mix(o.feet[1]![0], w.wave[0], clamp(p.foot)), mix(o.feet[1]![1], w.wave[1], Math.min(1.2, p.foot))];
    o.wrist[1] = mix(o.wrist[1]!, 0.5, clamp(p.foot));
  }
  const breath = Math.sin(t * 1.9);
  o.y += breath * 0.25;
  o.chest += breath * 0.006;
  o.neck -= p.head * 0.35 + p.hy * 0.012;
  o.head -= p.head * 0.9 + p.hy * 0.008;
  o.neck -= p.hx * 0.006;
  o.look += glance(p);
  const doze = clamp(p.doze ?? 0) * clamp(p.lie);
  o.neck = mix(o.neck, w.nap?.[0] ?? -1.25, doze);
  o.head = mix(o.head, w.nap?.[1] ?? -0.08, doze);
  o.tilt += doze * 0.12;
  o.jaw += p.beak * 0.55;
  o.sway += p.tail;
  o.x += p.hx * 0.25;
  o.y -= p.squash * 0.8;
  const spin = p.roll > 0.01 && p.roll < 0.99 ? p.roll * Math.PI * 2 : 0;
  // On her back she lies flat, head on the floor too.
  const over = spin ? (1 - Math.cos(spin)) / 2 : 0;
  o.neck = mix(o.neck, -1.12, over);
  o.head = mix(o.head, 0.25, over);
  const axis = height * mix(0.42, 0.24, clamp(p.lie));
  let place = times(move(p.x, -p.y, 0), turn(0, way(p), 0));
  if (spin) place = times(place, times(move(0, axis, 0), times(turn(spin, 0, 0), move(0, -axis, 0))));
  if (p.lean) place = times(place, turn(0, 0, -p.lean * 0.35));
  place = times(place, new Float32Array([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, 0, 0, 0, 1]));
  return { bones: bonesOf(f, o), place, open: clamp(p.eye), puff: clamp(p.fluff) };
}
