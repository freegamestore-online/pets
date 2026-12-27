/** What the budgie and the parrots share: bones, body, real feathers on wings and tail, beak, feet, and how they perch and fly. */
import type { Pose } from "../game/art";
import { type Animal, type Eye, type Paint, painted } from "./body";
import { glance, way, type Posed } from "./four";
import { type Coat, type FurLook, lathe, orb, type Solid, solid, tube } from "./gl";
import { add, at, clamp, cross, dot, grow, len, type M4, mix, mix3, move, mul, norm, smooth, sub, times, turn, type V3 } from "./math";
import { ball, field, limb, type Lump, type Skin, skin, type Spot } from "./sculpt";

/** Each wing is carried by five bones: two under the long arm feathers, three that fan the hand feathers. */
export const BONES = ["body", "chest", "neck", "nape", "head", "jaw", "crest", "tail", "tailL", "tailR",
  "w0L", "w1L", "w2L", "w3L", "w4L", "w0R", "w1R", "w2R", "w3R", "w4R",
  "thighL", "shankL", "footL", "thighR", "shankR", "footR"];
export const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<string, number>;

/** The line down her back, from the neck to the tail, and the way out of her back. */
const D: V3 = [-0.5, -0.866, 0];
const N: V3 = [-0.866, 0.5, 0];
const Z: V3 = [0, 0, 1];
export const axis = (s: number): V3 => [15 + D[0] * s, 107 + D[1] * s, 0];
const RAD = Math.PI / 180;

export type Part = "hand" | "arm" | "cover" | "under" | "mantle" | "tail" | "crest";
/** One point of a feather: which one it is (0 to 1 along its row), its row, how far along and across, and if it is the underside. */
export interface Barb {
  part: Part;
  i: number;
  row: number;
  t: number;
  v: number;
  back: boolean;
  p: V3;
}
export interface Plume {
  /** Root, tip and the way its flat side faces, on the left side of her head. */
  from: V3;
  to: V3;
  face: V3;
  wide: number;
  curl: number;
}

export interface Build {
  /** Head: how big, and moved from the usual place. */
  head: number;
  crown: number;
  cheek: number;
  bulk: number;
  size: number;
  /** Beak: how big, how deep the hook, how wide. */
  beak: number;
  hook: number;
  beakWide: number;
  /** Where it grows out of the face, and how far its tip tucks back, both in heads. */
  beakAt: [number, number];
  tuck: number;
  /** How much of the lower half shows. */
  jaw: number;
  /** How thick her neck is under her head. */
  nape: number;
  beakCol: [V3, V3, V3];
  cere?: V3;
  tail: { long: number; wide: number; step: number; point: number };
  eye: Pick<Eye, "iris" | "iris2" | "pupil" | "lid" | "rim">;
  eyeR: number;
  ring: V3;
  feet: V3;
  claw: V3;
  wear?: string;
  crest?: Plume[];
  fur: Partial<FurLook>;
  headFur: number;
  /** How fine the skin of her head is made. */
  fine: number;
  paint: (s: Spot, h: { eye: V3; eyeR: number; head: V3; r: number }) => Paint;
  barb: (b: Barb) => V3;
}

function lumps(b: Build, young: boolean) {
  const w = b.bulk * (young ? 1.05 : 1), r = 22 * b.head * (young ? 1.13 : 1);
  const h: V3 = [21, 138 + (b.head - 1) * 9 - (young ? 5 : 0), 0];
  const nk = 19 * mix(1, b.head, 0.7) * b.nape * (young ? 1.06 : 1);
  const on = (x: number, y: number, z: number): V3 => [h[0] + x * r, h[1] + y * r, z * r];
  const off = (s: number, v: number, z = 0): V3 => { const a = axis(s); return [a[0] - N[0] * v, a[1] - N[1] * v, z]; };
  const down: V3 = [D[0], D[1], 0];
  const body: Lump[] = [
    limb("chest", off(14, 0.8, 2), off(31, 2.2, 2), 23.4 * w, 24.6 * w, { part: "breast", melt: 12, comb: down }),
    limb("body", off(44, 1.8, 2), off(74, -0.5, 1), 23.2 * w, 13.5 * w, { part: "belly", melt: 14, comb: down }),
    limb("body", off(76, 0, 0), off(100, -0.5, 0), 12.5 * w, 6, { part: "vent", melt: 12, comb: down }),
    limb("tail", off(98, 0, 0), off(122, 0, 0), 6.5, 2.6, { part: "vent", melt: 7, flat: 0.6, face: N, comb: down }),
    limb("neck", off(7, 0), [h[0] - 4, h[1] - 20, 0], 20.5 * w, nk, { part: "neck", melt: 12, comb: [-0.35, -1, 0] }),
    limb("thighL", [-6, 47, 9.5], [-12, 20, 9], 9.4 * w, 3.8, { part: "thigh", melt: 10, comb: [-0.2, -1, 0] }),
  ];
  const back: V3 = [-1, -0.25, 0];
  const head: Lump[] = [
    limb("neck", off(5, 0), [h[0] - 4, h[1] - 20, 0], 20 * w, nk * 1.01, { part: "neck", melt: 10, comb: [-0.35, -1, 0] }),
    limb("nape", [h[0] - 5, h[1] - 20, 0], [h[0] - 3, h[1] - 10, 0], nk, nk, { part: "neck", melt: 9, comb: [-0.35, -1, 0] }),
    limb("head", on(-0.2, 0, 0), on(0.1, 0.02, 0), r * 0.94, r * 0.92, { part: "skull", melt: 7, comb: back }),
    ball("head", on(0.4, 0.24 * b.crown, 0), r * 0.6, { part: "skull", melt: 8, comb: [-0.7, 0.6, 0] }),
    ball("head", on(0.14, -0.34, 0.3), r * 0.66 * b.cheek, { part: "cheek", melt: 8, comb: [-0.6, -0.8, 0] }),
    ball("head", on(0.52, -0.38, 0.05), r * 0.42, { part: "cheek", melt: 6, comb: [-0.3, -1, 0] }),
  ];
  return { body, head, h, r, on };
}

/** From inside a body outwards along `d`: how far the skin is. */
function reach(l: Lump[], o: V3, d: V3, max: number) {
  let t = 0;
  for (let i = 0; i < 22; i++) {
    const f = field(l, o[0] + d[0] * t, o[1] + d[1] * t, Math.abs(o[2] + d[2] * t));
    if (Math.abs(f) < 0.05 || t > max) break;
    t += -f * 0.95;
    if (t < 0) return 0;
  }
  return t;
}

/** Collects flat feathers into one skin, so that each can hang between two bones. */
class Quill {
  pos: number[] = [];
  nor: number[] = [];
  bone: number[] = [];
  hold: number[] = [];
  open: number[] = [];
  col: number[] = [];
  tris: number[] = [];

  /** One feather as a grid of points, `along` rows of `across`. Its other side is added when it can be seen. */
  add(g: V3[][], colour: (r: number, c: number, back: boolean) => V3, bones: [number, number, number], twin: [number, number], both: boolean, shade: (r: number) => number) {
    const R = g.length, C = g[0]!.length;
    for (const right of [false, true]) for (const back of both ? [false, true] : [false]) {
      const base = this.pos.length / 3;
      const m = right ? -1 : 1;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const p = g[r]![c]!;
        const a = sub(g[Math.min(R - 1, r + 1)]![c]!, g[Math.max(0, r - 1)]![c]!);
        const w = r === R - 1 ? R - 2 : Math.max(1, r);
        const e = sub(g[w]![Math.min(C - 1, c + 1)]!, g[w]![Math.max(0, c - 1)]!);
        const n = mul(norm(cross(e, a)), back ? -1 : 1);
        this.pos.push(p[0], p[1], p[2] * m);
        this.nor.push(n[0], n[1], n[2] * m);
        const [b0, b1] = right ? twin : bones;
        this.bone.push(b0, b1, 0, 0);
        const k = Math.round(bones[2] * 255);
        this.hold.push(255 - k, k, 0, 0);
        this.open.push(back ? 0.62 : shade(r / (R - 1)));
        const q = colour(r, c, back);
        for (let i = 0; i < 3; i++) this.col.push(Math.round(clamp(q[i]!) * 255));
        this.col.push(0);
      }
      const flip = right !== back;
      for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
        const a = base + r * C + c, b = a + 1, d = a + C, f = d + 1;
        if (flip) this.tris.push(a, d, b, b, d, f);
        else this.tris.push(a, b, d, b, f, d);
      }
    }
  }

  coat(): Coat {
    const n = this.pos.length / 3;
    const comb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) comb.set(D, i * 3);
    const s: Skin = { n, pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), bone: new Uint8Array(this.bone), hold: new Uint8Array(this.hold), comb, fur: new Float32Array(n), open: new Float32Array(this.open), tris: new Uint32Array(this.tris) };
    return { skin: s, col: new Uint8Array(this.col), shine: new Float32Array(n).fill(0.7) };
  }
}

const LONG = [0, 0.18, 0.42, 0.66, 0.82, 0.91, 0.965, 0.995];
const SHORT = [0, 0.3, 0.6, 0.8, 0.92, 0.995];
const ACROSS = [-1, -0.7, -0.08, 0.06, 0.7, 1];
/** Half the width of a feather along its length. */
const vane = (t: number, tip: number) => Math.min(1, 0.35 + Math.sqrt(t / 0.3) * 0.65) * (t > tip ? Math.sqrt(Math.max(0, 1 - ((t - tip) / (1 - tip)) ** 2)) : 1);

/** Where feather `u` lies in the folded wing: down her back and round it from the spine, at its root and its tip. */
function folded(u: number) {
  if (u < 2) {
    const k = u / 2;
    return { s0: mix(32, 11, k), a0: mix(26, 92, k), s1: mix(82, 97, k), a1: mix(9, 46, k) };
  }
  const k = (u - 2) / 2;
  return { s0: mix(12, 24, k), a0: mix(92, 102, k), s1: mix(103, 138, k), a1: mix(40, 5, k) };
}
/** And in the open wing: out from the shoulder, back from it, and how far it points outwards. */
const SPREAD: [number, number, number][] = [[6, 21, 0.04], [32, 15, 0.14], [56, 5, 0.42], [68, 3, 0.92], [76, 0, 1.38]];

type Frame = { p: V3; f: V3; n: V3 };
const square = (p: V3, f: V3, n: V3): Frame => { const g = norm(f); return { p, f: g, n: norm(sub(n, mul(g, dot(n, g)))) }; };
const basis = (a: Frame): M4 => { const c = cross(a.f, a.n); return new Float32Array([...a.f, 0, ...a.n, 0, ...c, 0, 0, 0, 0, 1]); };
const flipM = (m: M4): M4 => { const o = new Float32Array(m); for (const i of [2, 6, 8, 9, 14]) o[i] = -o[i]!; return o; };
/** A turn about a line. */
function about(x: V3, a: number): M4 {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return new Float32Array([
    c + x[0] * x[0] * k, x[1] * x[0] * k + x[2] * s, x[2] * x[0] * k - x[1] * s, 0,
    x[0] * x[1] * k - x[2] * s, c + x[1] * x[1] * k, x[2] * x[1] * k + x[0] * s, 0,
    x[0] * x[2] * k + x[1] * s, x[1] * x[2] * k - x[0] * s, c + x[2] * x[2] * k, 0,
    0, 0, 0, 1,
  ]);
}
/** The part `k` of the way from one frame to another. */
function between(a: Frame, b: Frame, k: number, size: number): M4 {
  const A = basis(a), O = basis(b);
  const inv = new Float32Array([A[0]!, A[4]!, A[8]!, 0, A[1]!, A[5]!, A[9]!, 0, A[2]!, A[6]!, A[10]!, 0, 0, 0, 0, 1]);
  const R = times(O, inv);
  const ang = Math.acos(clamp((R[0]! + R[5]! + R[10]! - 1) / 2, -1, 1));
  const x = norm([R[6]! - R[9]!, R[8]! - R[2]!, R[1]! - R[4]!]);
  const p: V3 = mix3(a.p, b.p, k);
  return times(times(move(...p), times(about(x, ang * k), grow(size))), move(-a.p[0], -a.p[1], -a.p[2]));
}

const bez = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => {
  const q = 1 - t;
  return [0, 1, 2].map((i) => q * q * q * a[i]! + 3 * q * q * t * b[i]! + 3 * q * t * t * c[i]! + t * t * t * d[i]!) as V3;
};

/** The hooked beak: the upper half on her head, the lower one on her jaw. */
function beak(s: Solid, b: Build, on: (x: number, y: number, z: number) => V3, r: number): V3 {
  const k = b.beak, h = b.hook;
  const q = (x: number, y: number) => on(b.beakAt[0] + x * k, b.beakAt[1] + y * k, 0);
  const top = [q(-0.02, 0.36), q(0.44, 0.42), q(0.68, -0.1), q(0.5 - b.tuck, -0.78 * h)] as const;
  const low = [q(-0.14, -0.34), q(0.22, -0.34), q(0.4, -0.34), q(0.48 - b.tuck, -0.78 * h)] as const;
  const wide = 0.33 * r * k * b.beakWide;
  const rings: V3[][] = [];
  const n = 13;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) ** 0.85;
    const a = bez(...top, t), c = bez(...low, t);
    const m = mix3(a, c, 0.5), u = mul(sub(a, c), 0.5);
    const w = wide * Math.pow(1 - t, 0.62) + 0.35;
    rings.push(Array.from({ length: 18 }, (_, j) => {
      const g = (j / 18) * Math.PI * 2, cg = Math.cos(g);
      return add(add(m, mul(u, cg)), [0, 0, Math.sin(g) * w * (cg > 0 ? 1 - cg * 0.18 : 1)]);
    }));
  }
  const [pale, mid, dark] = b.beakCol;
  lathe(s, rings, (i, j) => mix3(mix3(pale, mid, smooth(0.1, 0.7, i / n)), dark, smooth(0.55, 1, i / n) * 0.7 + (Math.cos((j / 18) * 6.283) < -0.4 ? 0.3 : 0)), 0.55, B.head!);
  const hinge = q(-0.2, -0.36), low1 = (x: number, y: number) => q(-0.2 + (x + 0.2) * b.jaw, -0.36 + (y + 0.36) * b.jaw);
  const cup: V3[][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const a = bez(low1(-0.2, -0.3), low1(0, -0.3), low1(0.2, -0.3), low1(0.36, -0.36), t), c = bez(low1(-0.2, -0.62), low1(0, -0.86 * mix(1, h, 0.5)), low1(0.26, -0.8 * mix(1, h, 0.5)), low1(0.37, -0.4), t);
    const m = mix3(a, c, 0.5), u = mul(sub(a, c), 0.5), w = wide * 0.84 * Math.sqrt(1 - t * t * 0.96);
    cup.push(Array.from({ length: 14 }, (_, j) => { const g = (j / 14) * Math.PI * 2; return add(add(m, mul(u, Math.cos(g))), [0, 0, Math.sin(g) * w]); }));
  }
  lathe(s, cup, (i) => mix3(mid, dark, 0.25 + i * 0.05), 0.45, B.jaw!);
  // Dark inside, and a blunt tongue.
  orb(s, q(0.0, -0.36), [0.2 * r * k, 0.16 * r * k, wide * 0.72], [0.24, 0.1, 0.1], 0.2, B.head!, 0.5, 8);
  orb(s, q(0.14, -0.36), [0.16 * r * k, 0.07 * r * k, wide * 0.42], [0.5, 0.32, 0.33], 0.4, B.jaw!, 0.8, 8);
  for (const z of [1, -1]) {
    const c = q(0.05, 0.37);
    if (b.cere) {
      // Bare, swollen skin over the beak, with a nostril in each half.
      const e = r * k * 0.32, g = q(0.06, 0.29);
      if (z > 0) orb(s, [g[0] - e * 0.1, g[1], 0], [e * 1.05, e * 0.76, e * 0.9], b.cere, 0.4, B.head!, 1, 12);
      orb(s, [g[0], g[1], z * e * 0.46], [e * 0.95, e * 0.74, e * 0.86], b.cere, 0.4, B.head!, 1, 12);
      const n = norm([0.9, 0.1, z * 0.36]);
      orb(s, add([g[0], g[1], z * e * 0.46], [n[0] * e * 0.87, n[1] * e * 0.68, n[2] * e * 0.79]), [e * 0.13, e * 0.13, e * 0.13], mix3(b.cere, [0.1, 0.05, 0.05], 0.85), 0.1, B.head!, 0.6, 7);
    } else orb(s, [c[0] + 0.02 * r, c[1] - 0.02 * r, z * 0.15 * r * k], [0.05 * r, 0.05 * r, 0.05 * r], mix3(mid, [0.05, 0.03, 0.03], 0.75), 0.1, B.head!, 0.6, 6);
  }
  return hinge;
}

const HIP: V3 = [-7, 41, 9.5], HEEL: V3 = [-12.5, 18, 9], SOLE: V3 = [-1, 3.2, 9];
const NECK: V3 = [11, 105, 0], TAIL: V3 = axis(96), PIVOT: V3 = [0, 58, 0];

function feet(s: Solid, b: Build, thick: number) {
  const c = b.feet, dark = mix3(c, [0.25, 0.18, 0.17], 0.35);
  const scaly = (r: number) => (r % 2 ? c : mix3(c, dark, 0.55));
  for (const [L, m] of [["L", 1], ["R", -1]] as const) {
    const z = (p: V3): V3 => [p[0], p[1], p[2] * m];
    const leg = Array.from({ length: 9 }, (_, i) => mix3([-12, 20, 9], SOLE, i / 8));
    tube(s, leg.map(z), leg.map((_, i) => (2.7 - Math.sin((i / 8) * Math.PI) * 0.5) * thick), scaly, 0.25, B[`shank${L}`]!, 9);
    orb(s, z([SOLE[0], SOLE[1] - 0.3, SOLE[2]]), [3.4 * thick, 2.6 * thick, 3.2 * thick], c, 0.2, B[`foot${L}`]!, 1, 8);
    // Two toes forward, two back, bent over the perch.
    for (const [a, l] of [[0.24, 1.15], [-0.32, 0.92], [Math.PI - 0.38, 0.72], [Math.PI + 0.3, 0.98]] as const) {
      const w = (k: number, y: number): V3 => z([SOLE[0] + Math.cos(a) * 13 * l * k, y, SOLE[2] + Math.sin(a) * 13 * l * k]);
      const line = [w(0, 3), w(0.2, 3.4), w(0.4, 3.2), w(0.6, 2.8), w(0.8, 2), w(1, 0.8)];
      tube(s, line, [2.2, 2.3, 1.95, 2.1, 1.75, 1.2].map((v) => v * thick), scaly, 0.25, B[`foot${L}`]!, 8);
      tube(s, [w(0.96, 1), w(1.1, 0.9), w(1.2, -0.8), w(1.2, -2.6)], [1.05 * thick, 0.95 * thick, 0.6 * thick, 0.08], b.claw, 0.6, B[`foot${L}`]!, 7);
    }
  }
  if (b.wear) {
    const n = parseInt(b.wear.slice(1), 16);
    const w: V3 = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    const on = (k: number) => mix3([-12, 20, 9], SOLE, k), e = 3.5 * thick;
    tube(s, [0.44, 0.46, 0.5, 0.6, 0.64, 0.66].map(on), [2.2, e * 0.95, e, e, e * 0.95, 2.2], w, 0.8, B.shankL!, 18);
  }
}

export function makeBird(b: Build, young: boolean): Animal {
  const { body, head, h, r, on } = lumps(b, young);
  // The eye sits a little sunk in the side of her head.
  const look = norm([0.42, 0.17, 0.88]);
  const eyeR = b.eyeR * (young ? 1.1 : 1);
  const eyeAt = add(h, mul(look, reach(head, h, look, 60) - eyeR * 0.78));
  const paint = (s: Spot): Paint => {
    const o = b.paint(s, { eye: eyeAt, eyeR, head: h, r });
    const d = len(sub([s.p[0], s.p[1], Math.abs(s.p[2])], eyeAt));
    return { ...o, long: (o.long ?? 1) * mix(0.15, 1, smooth(eyeR + 0.6, eyeR + 5, d)) * (s.p[0] > h[0] + r * 0.6 ? mix(1, 0.3, smooth(h[0] + r * 0.6, h[0] + r * 0.9, s.p[0])) : 1) };
  };
  const fur: FurLook = { layers: 9, length: 3, lay: 0.9, droop: 0, dense: 1.75, curl: 0, ...b.fur };
  const coats: Animal["coats"] = [
    { coat: painted(skin(body, BONES, 2.7, 7), paint), look: fur },
    { coat: painted(skin(head, BONES, b.fine, 5), paint), look: { ...fur, length: fur.length * b.headFur, dense: 2.1 } },
  ];

  // How far her sides are from the line down her back, measured once.
  const SS = 36, AA = 22;
  const far: number[] = [];
  for (let i = 0; i <= SS; i++) for (let j = 0; j <= AA; j++) {
    const s = i * 4, a = j * 6 * RAD;
    const d = add(mul(N, Math.cos(a)), mul(Z, Math.sin(a)));
    const inside = s < 112 ? reach(body, axis(s), d, 60) : 0;
    const least = mix(12, 4.4, smooth(70, 122, s));
    far.push(Math.max(inside, least) + 0.9 * smooth(0, 6, inside - least) + 0.3);
  }
  const wide = (s: number, a: number) => {
    const x = clamp(s / 4, 0, SS - 0.001), y = clamp(Math.abs(a) / 6, 0, AA - 0.001), i = Math.floor(x), j = Math.floor(y);
    const v = (p: number, q: number) => far[p * (AA + 1) + q]!;
    return mix(mix(v(i, j), v(i, j + 1), y - j), mix(v(i + 1, j), v(i + 1, j + 1), y - j), x - i);
  };
  const lay = (s: number, a: number, off: number): V3 => {
    // The front edge of the wing goes in under the feathers of her breast and shoulder.
    const w = wide(s, a) + off - 3.4 * smooth(86, 108, a) - 6 * smooth(7, -6, s);
    return add(axis(s), add(mul(N, Math.cos(a * RAD) * w), mul(Z, Math.sin(a * RAD) * w)));
  };

  const quill = new Quill();
  const wing = (u: number): [number, number, number, [number, number]] => {
    const i = Math.min(3, Math.floor(u));
    return [B[`w${i}L`]!, B[`w${i + 1}L`]!, clamp(u - i), [B[`w${i}R`]!, B[`w${i + 1}R`]!]];
  };
  /** A feather that lies along her side from (s0, a0) to (s1, a1). */
  const flat = (part: Part, i: number, row: number, u: number, q: { s0: number; a0: number; s1: number; a1: number }, w: number, off: number, tilt: number, tip: number, both: boolean) => {
    const T = both ? LONG : SHORT;
    const g = T.map((t) => {
      const s = mix(q.s0, q.s1, t), a = mix(q.a0, q.a1, Math.pow(t, 1.15));
      const half = w * vane(t, tip);
      const turnBy = Math.max(9, wide(s, a));
      return ACROSS.map((v) => lay(s, a - (v * half) / turnBy / RAD, off + v * tilt + (1 - v * v) * 0.3 - t * 0.2 - 1.3 * smooth(0.28, 0, t)));
    });
    const [b0, b1, k, tw] = wing(u);
    quill.add(g, (r0, c, back) => b.barb({ part, i, row, t: T[r0]!, v: ACROSS[c]!, back, p: g[r0]![c]! }), [b0, b1, k], tw, both, (t) => mix(0.5, 1, smooth(0, 0.6, t)));
  };
  const HANDS = 9, ARMS = 9;
  for (let i = 0; i < HANDS; i++) {
    const u = 4 - (i / HANDS) * 2;
    flat("hand", 1 - i / (HANDS - 1), 0, u, folded(u), 6.8, 0.1 + i * 0.1, 0.12, 0.7, true);
  }
  for (let i = 0; i < ARMS; i++) {
    const u = 1.95 - (i / (ARMS - 1)) * 1.95;
    flat("arm", i / (ARMS - 1), 0, u, folded(u), 7.4, 1.1 + i * 0.12, 0.14, 0.72, true);
  }
  // The small feathers that cover the roots, in rows, smallest at the shoulder.
  const rows = 6;
  for (let j = 0; j < rows; j++) {
    const n = j ? 9 : 10;
    for (let i = 0; i < n; i++) {
      const k = clamp((i + (j % 2) * 0.5) / (n - 0.5));
      const u = 2.15 * k;
      const q = folded(Math.min(u, 1.999));
      const up = j * mix(6.4, 2.6, k);
      const long = mix(29, 11, Math.min(1, j / 4)) * mix(1, 0.92, k);
      const s0 = q.s0 - up - 3;
      const a0 = q.a0 + j * mix(3.2, 1.2, k);
      const s1 = s0 + long + 4;
      flat("cover", k, j, u, { s0, a0, s1, a1: mix(a0, q.a1, (long + 4) / (q.s1 - q.s0)) }, mix(7.4, 5.6, j / 5), 2.3 + j * 0.22, 0.2, 0.45, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    const u = 2.1 + (i / 7) * 1.85, q = folded(u);
    flat("cover", 1, 0, u, { ...q, s1: q.s0 + 34, a1: mix(q.a0, q.a1, 0.24) }, 5.8, 2.1 - i * 0.1, 0.15, 0.5, false);
  }
  // Under the wing, seen only when it is open.
  for (let i = 0; i < 12; i++) {
    const u = (i / 11) * 3.6, q = folded(u), ahead = mix(32, 10, clamp(u / 2.15));
    const g = SHORT.map((t) => ACROSS.map((v) => lay(q.s0 - ahead + t * (31 + ahead), mix(q.a0, q.a1, t * 0.5) + (v * 9 * vane(t, 0.45)) / 22 / RAD, -1.6 + v * 0.3)));
    const [b0, b1, k, tw] = wing(u);
    quill.add(g, (r0, c) => b.barb({ part: "under", i: i / 11, row: 0, t: SHORT[r0]!, v: ACROSS[c]!, back: true, p: g[r0]![c]! }), [b0, b1, k], tw, false, () => 0.75);
  }
  // Across her shoulders, between the wings.
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
    const a = (i + (j % 2 ? 0.5 : 0)) * 13, s0 = -4 + j * 6;
    const g = SHORT.map((t) => ACROSS.map((v) => lay(Math.max(0, s0 + t * 17), a - (v * 6.6 * vane(t, 0.45)) / 25 / RAD, 1 + j * 0.04 + v * 0.15 + t * 0.9 + (s0 + t * 17 < 0 ? (s0 + t * 17) * 0.4 : 0))));
    const c0 = B.chest!;
    quill.add(g, (r0, c) => b.barb({ part: "mantle", i: a / 50, row: j, t: SHORT[r0]!, v: ACROSS[c]!, back: false, p: g[r0]![c]! }), [c0, c0, 0], [c0, c0], false, (t) => mix(0.55, 1, t));
  }
  // Tail: the two longest in the middle on top, shorter ones to the sides.
  const tl = b.tail;
  for (let i = 5; i >= 0; i--) {
    const long = tl.long * (1 - i * tl.step) * (young ? 0.72 : 1), side = 0.05 + i * 0.022;
    const g = LONG.map((t) => ACROSS.map((v) => {
      const w = v * tl.wide * vane(t, tl.point);
      const c = add(axis(86 + long * t), mul(N, 3.2 - i * 0.45 - t * 1.4 - Math.abs(w) * 0.05 + (1 - v * v) * 0.4));
      return [c[0], c[1], c[2] + 1.4 + i * 1.5 + side * long * t * 0.6 - w * 1] as V3;
    }));
    quill.add(g, (r0, c, back) => b.barb({ part: "tail", i: i / 5, row: 0, t: LONG[r0]!, v: ACROSS[c]!, back, p: g[r0]![c]! }), [B.tail!, B.tailL!, i / 5], [B.tail!, B.tailR!], true, (t) => mix(0.6, 1, t));
  }
  b.crest?.forEach((q, i) => {
    const move0 = (p: V3): V3 => on(...p);
    const a = move0(q.from), e = move0(q.to), f = norm(sub(e, a)), side = norm(cross(f, q.face)), out = norm(cross(side, f));
    const L = len(sub(e, a));
    const g = SHORT.map((t) => ACROSS.map((v) => add(add(add(a, mul(f, L * t)), mul(out, q.curl * r * t * t + (1 - v * v) * 0.5)), mul(side, v * q.wide * r * vane(t, 0.5)))));
    quill.add(g, (r0, c, back) => b.barb({ part: "crest", i: i / b.crest!.length, row: i, t: SHORT[r0]!, v: ACROSS[c]!, back, p: g[r0]![c]! }), [B.crest!, B.crest!, 0], [B.crest!, B.crest!], true, (t) => mix(0.7, 1, t));
  });
  coats.push({ coat: quill.coat(), look: { ...fur, layers: 0, length: 0 } });

  const s = solid();
  const hinge = beak(s, b, on, r);
  feet(s, b, b.bulk > 1.05 ? 1.2 : 1);
  // The ring of bare skin round each eye.
  const out = Math.atan2(look[2], look[0]) * 0.94;
  const side = norm([Math.cos(out), 0.08, Math.sin(out)]);
  const u = norm(cross([0, 1, 0], side)), v = cross(side, u);
  for (const m of [1, -1]) {
    const line = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2 * m;
      const p = add(add(eyeAt, mul(side, eyeR * 0.7)), add(mul(u, Math.cos(a) * eyeR * 0.75), mul(v, Math.sin(a) * eyeR * 0.75)));
      return [p[0], p[1], p[2] * m] as V3;
    });
    tube(s, line, line.map(() => eyeR * 0.1), b.ring, 0.25, B.head!, 7);
  }
  const e: Eye = { bone: B.head!, p: eyeAt, r: eyeR, out, up: 0.08, top: 1.02, low: 0.98, ...b.eye };
  const eyes = [e, { ...e, p: [eyeAt[0], eyeAt[1], -eyeAt[2]] as V3, out: -out }];

  // The wings: each bone from its place in the folded wing to its place in the open one.
  const rest: Frame[] = [0, 1, 2, 3, 4].map((k) => {
    const q = folded(k), p = lay(q.s0, q.a0, 0), t = lay(mix(q.s0, q.s1, 0.8), mix(q.a0, q.a1, 0.8), 0);
    const a = mix(q.a0, q.a1, 0.3) * RAD;
    return square(p, sub(t, p), add(mul(N, Math.cos(a)), mul(Z, Math.sin(a))));
  });
  const joint = add(add(axis(12), mul(N, 9)), mul(Z, 13 * b.bulk));
  const size = b.size * (young ? 0.74 : 1);
  const crestAt = on(0, 0.7, 0);

  const pose = (p: Pose, t: number): Posed => {
    const o: M4[] = BONES.map(() => move(0, 0, 0));
    const set = (n: string, m: M4) => (o[B[n]!] = m);
    const put = (q: V3, m: M4, j: V3) => times(times(move(...q), m), move(-j[0], -j[1], -j[2]));
    const fluff = clamp(p.fluff), open = clamp(p.open), eye = clamp(p.eye);
    const asleep = smooth(0.7, 0.88, fluff) * smooth(8, 10.5, p.hy) * smooth(-2, -5, p.hx) * smooth(0.3, 0, eye);
    const preen = smooth(-6, -12, p.hx) * (1 - asleep);
    const air = smooth(0.4, 0.75, open) * Math.max(smooth(0.25, 0.45, p.lean), smooth(-14, -26, p.y));
    const breath = Math.sin(t * 2.4);

    // Body: tips over her feet; her legs have to reach the perch.
    const tip = turn(0, 0, -p.lean);
    let mid: V3 = [PIVOT[0], PIVOT[1] - p.squash * 2.4 - fluff * 3.5 * (1 - air), 0];
    const hip = (m: V3) => at(put(m, tip, PIVOT), HIP);
    const far0 = sub(hip(mid), SOLE), d0 = Math.hypot(far0[0], far0[1]), most = 39.5;
    if (d0 > most) mid = sub(mid, mul([far0[0], far0[1], 0], ((d0 - most) / d0) * (1 - air)));
    const full = 1 + fluff * 0.12 + p.squash * 0.02;
    const body0 = put(mid, tip, PIVOT);
    const thick = times(times(move(...axis(50)), grow(full, mix(1, full, 0.4), full)), move(...mul(axis(50), -1)));
    const bodyM = set("body", times(body0, thick));
    const chest = set("chest", times(bodyM, put(axis(20), grow(1 + breath * 0.006), axis(20))));

    // Head and neck. She can turn it all the way round to her back.
    const yaw = asleep * 2.75 + preen * 1.5 - glance(p) * (1 - asleep) * (1 - preen);
    const nod = p.head * (1 - asleep * 0.4) + asleep * 0.12;
    const hx = p.hx * (1 - asleep * 0.5) + asleep * -3, hy = p.hy + fluff * 3;
    const part = (j: V3, k: number, w: number) => {
      const q: V3 = at(body0, [j[0] + hx * k, j[1] - hy * k, 0]);
      const bow = Math.sin(nod * w) * (j[1] - NECK[1]);
      const down0 = (1 - Math.cos(nod * w)) * (j[1] - NECK[1]);
      const shift = at(tip, [bow * 0.9, -down0 * 0.9, 0]);
      return put(add(q, shift), times(tip, times(turn(0, yaw * w, 0), turn(0, 0, -nod * w))), j);
    };
    const grown = (m: M4, k: number) => times(m, times(times(move(...NECK), grow(1 + fluff * k)), move(...mul(NECK, -1))));
    set("neck", grown(part([NECK[0] + 2, NECK[1] + 3, 0], 0.3, 0.33), 0.06));
    set("nape", grown(part([h[0] - 5, h[1] - 20, 0], 0.7, 0.68), 0.04));
    const face = set("head", part([h[0] - 3, h[1] - 10, 0], 1, 1));
    set("jaw", times(face, put(add(hinge, [-p.beak * 0.6, -p.beak * 1, 0]), turn(0, 0, -p.beak * 0.5), hinge)));
    const perk = clamp(Math.max(p.beak * 0.5, open * 0.9, -p.head * 1.6));
    set("crest", times(face, put(crestAt, turn(0, 0, -perk * 0.55 + 0.1), crestAt)));

    // Tail.
    const tail = set("tail", times(bodyM, put(TAIL, times(turn(0, Math.sin(t * 1.3) * 0.02, 0), turn(0, 0, -p.tail * 0.8 + breath * 0.008 + open * 0.05)), TAIL)));
    const fan = 0.02 + open * 0.16;
    for (const m of [1, -1]) set(m > 0 ? "tailL" : "tailR", times(tail, put(TAIL, about(N, -fan * m), TAIL)));

    // Wings.
    const k = open * open * (3 - 2 * open);
    const lift = 0.14 - p.flap * 0.78;
    rest.forEach((f, i) => {
      const [span, backBy, angle] = SPREAD[i]!;
      const bow = lift * (i > 1 ? 1.12 + (i - 2) * 0.06 : 1) - (i > 1 ? 0.07 : 0);
      const S = (a: number) => add(mul(Z, Math.cos(a)), mul(N, Math.sin(a)));
      const root = add(add(joint, mul(S(lift), Math.min(span, 56) * 0.86)), add(mul(S(bow), Math.max(0, span - 56) * 0.86), mul(D, backBy)));
      const f1 = add(mul(D, Math.cos(angle)), mul(S(bow), Math.sin(angle)));
      const n1 = add(mul(N, Math.cos(bow)), mul(Z, -Math.sin(bow)));
      const wingM = between(f, square(root, f1, n1), k, mix(1, 0.86, k));
      set(`w${i}L`, times(chest, wingM));
      set(`w${i}R`, times(chest, flipM(wingM)));
    });

    // Legs.
    const near = p.face >= 0 ? 1 : -1;
    for (const m of [1, -1]) {
      const L = m > 0 ? "L" : "R";
      const z = (q: V3): V3 => [q[0], q[1], q[2] * m];
      const h0 = at(body0, z(HIP));
      const up = m === near ? clamp(p.foot, 0, 1.2) : 0;
      const tuck = at(body0, z([4, 26, 8]));
      const goal = mix3([SOLE[0] + up * 27, SOLE[1] + up * 37, SOLE[2] * m], tuck, air);
      const a = Math.hypot(HEEL[0] - HIP[0], HEEL[1] - HIP[1]), c = Math.hypot(SOLE[0] - HEEL[0], SOLE[1] - HEEL[1]);
      const dx = goal[0] - h0[0], dy = goal[1] - h0[1];
      const raw = Math.hypot(dx, dy) || 1, d = clamp(raw, Math.abs(a - c) + 0.6, a + c - 0.1);
      const way = Math.atan2(dy, dx), g = way - Math.acos(clamp((a * a + d * d - c * c) / (2 * a * d), -1, 1));
      const heel: V3 = [h0[0] + Math.cos(g) * a, h0[1] + Math.sin(g) * a, mix(h0[2], goal[2], 0.55)];
      const sole: V3 = [h0[0] + Math.cos(way) * d, h0[1] + Math.sin(way) * d, goal[2]];
      set(`thigh${L}`, put(h0, turn(0, 0, g - Math.atan2(HEEL[1] - HIP[1], HEEL[0] - HIP[0])), z(HIP)));
      const sh = Math.atan2(sole[1] - heel[1], sole[0] - heel[0]) - Math.atan2(SOLE[1] - HEEL[1], SOLE[0] - HEEL[0]);
      set(`shank${L}`, put(heel, turn(0, 0, sh), z(HEEL)));
      set(`foot${L}`, put(sole, turn(0, 0, mix(up * 0.5, -p.lean - 1.1, air)), z(SOLE)));
    }
    const place = times(times(move(p.x, -p.y, 0), turn(0, way(p), 0)), grow(size));
    return { bones: o, place, open: eye, puff: fluff * 0.7 };
  };
  return { coats, solids: [{ s }], eyes, size, pose };
}
