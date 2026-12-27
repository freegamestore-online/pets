/** The goldfish: a bending body in shining scales, see-through fins that trail after her. Her middle is at 0, 0. */
import { FISH } from "../game/fish";
import type { Pose } from "../game/art";
import type { Dress } from "../game/looks";
import { type Animal, type Eye, rgb } from "./body";
import { way, type Posed } from "./four";
import { type Coat, orb, type Solid, solid } from "./gl";
import { along, at, clamp, cross, grow, hash, light, type M4, mix, mix3, move, mul, noise, norm, smooth, sub, times, turn, type V3 } from "./math";
import type { Skin } from "./sculpt";

/** x, top, bottom, half width: from her lips to where the tail begins. */
type Cut = [number, number, number, number];

interface Shape {
  cuts: Cut[];
  eye: { x: number; y: number; r: number; pop: number };
  /** The rear edge of the gill cover: its x in the middle, and half its height. */
  gill: [number, number];
  /** Tail: length, half height, how deep the fork is, how far the two halves of a double tail open. */
  tail: { long: number; tall: number; fork: number; open: number; sink: number };
  /** Back fin: from, to, height. */
  back: [number, number, number];
  low: number;
  wen: number;
  rows: number;
}

const SLIM: Cut[] = [
  [65, -4.6, -5.4, 0.4], [64.2, 0.4, -9.8, 5], [60, 6.4, -14, 8.8], [52, 13.4, -18, 12], [42, 19.4, -21.6, 14.4], [30, 24, -25, 15.8], [16, 28, -27.5, 16.6], [1, 28.6, -27.5, 15.8],
  [-14, 25, -24, 13.2], [-28, 18.5, -17, 9.6], [-41, 12.2, -10.6, 6.2], [-51, 10, -8.4, 3.8], [-57, 11, -9.4, 2.1], [-60, 10.4, -9, 0.4],
];
const ROUND: Cut[] = [
  [62, -5.6, -6.4, 0.4], [61, -1, -11, 4.6], [56.5, 6.4, -16, 9.6], [49, 15, -22.5, 14], [39.5, 24, -29, 18], [27, 33, -35.5, 21.4], [13, 39, -39.5, 23.4], [-2, 39.5, -39.5, 22.8],
  [-16, 33.5, -34, 19], [-28, 25, -23.5, 13.4], [-38, 18.5, -11.6, 8.2], [-46, 16, -5.6, 5], [-51, 16, -4.6, 2.4], [-54, 15, -4, 0.4],
];

function shapeOf(breed: string, long: boolean, young: boolean): Shape {
  const l = (long ? 1.42 : 1) * (young ? 0.8 : 1);
  const e = young ? 1.16 : 1;
  const s: Shape =
    breed === "fantail" ? { cuts: ROUND, eye: { x: 45.5, y: 4.5, r: 6.1 * e, pop: 0 }, gill: [23, 25], tail: { long: 50 * l, tall: 37 * mix(1, l, 0.5), fork: 0.36, open: 0.62, sink: 3 }, back: [20, -19, 31 * mix(1, l, 0.6)], low: 21 * mix(1, l, 0.7), wen: 0, rows: 13 }
    : breed === "oranda" ? { cuts: ROUND, eye: { x: 45, y: 2.5, r: 5.7 * e, pop: 0 }, gill: [22, 26], tail: { long: 64 * l, tall: 40 * mix(1, l, 0.5), fork: 0.3, open: 0.6, sink: 14 }, back: [18, -20, 33 * mix(1, l, 0.6)], low: 24 * mix(1, l, 0.7), wen: young ? 0.45 : 1, rows: 13 }
    : breed === "moor" ? { cuts: ROUND, eye: { x: 45, y: 6, r: 8.2 * e, pop: young ? 5.5 : 9 }, gill: [22, 25], tail: { long: 62 * l, tall: 42 * mix(1, l, 0.5), fork: 0.22, open: 0.6, sink: 13 }, back: [19, -20, 34 * mix(1, l, 0.6)], low: 24 * mix(1, l, 0.7), wen: 0, rows: 13 }
    : { cuts: SLIM, eye: { x: 48, y: 4, r: 5.6 * e, pop: 0 }, gill: [27, 19], tail: { long: 47 * l, tall: 31 * mix(1, l, 0.45), fork: 0.5, open: 0, sink: 0 }, back: [21, -29, 19 * mix(1, l, 0.75)], low: 15 * mix(1, l, 0.8), wen: 0, rows: 12 };
  // A baby: more head, less tail end.
  if (young) s.cuts = s.cuts.map(([x, a, b, w], i) => {
    const k = 1 + 0.12 * smooth(8, 3, i) + 0.02;
    return [x > 20 ? x : 20 + (x - 20) * 0.9, a * k, b * k, w * k * 1.05];
  });
  return s;
}

const cubic = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Her outline as a smooth curve, cut into even steps. */
function rings(cuts: Cut[], n: number): Cut[] {
  const fine: Cut[] = [];
  const F = 24;
  for (let i = 0; i < cuts.length - 1; i++) for (let k = 0; k < F; k++) {
    const q = [Math.max(0, i - 1), i, i + 1, Math.min(cuts.length - 1, i + 2)].map((v) => cuts[v]!);
    fine.push([0, 1, 2, 3].map((c) => cubic(q[0]![c]!, q[1]![c]!, q[2]![c]!, q[3]![c]!, k / F)) as Cut);
  }
  fine.push(cuts[cuts.length - 1]!);
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], (fine[i]![1] - fine[i - 1]![1]) * 0.6));
  const out: Cut[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = (i / (n - 1)) * run[run.length - 1]!;
    while (j < run.length - 2 && run[j + 1]! < want) j++;
    const k = clamp((want - run[j]!) / (run[j + 1]! - run[j]! || 1));
    out.push([0, 1, 2, 3].map((c) => mix(fine[j]![c]!, fine[j + 1]![c]!, k)) as Cut);
  }
  return out;
}
const cutAt = (all: Cut[], x: number): Cut => {
  for (let i = 1; i < all.length; i++) if (all[i]![0] <= x) {
    const a = all[i - 1]!, b = all[i]!;
    const k = clamp((a[0] - x) / (a[0] - b[0] || 1));
    return [x, mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
  }
  return all[all.length - 1]!;
};
/** Where the widest part of a cut lies, and how wide she is at height y there. */
const middle = (c: Cut) => mix(c[1], c[2], 0.54);
const wide = (c: Cut, y: number) => {
  const m = middle(c);
  const k = clamp(y > m ? (y - m) / (c[1] - m || 1) : (m - y) / (m - c[2] || 1));
  return c[3] * Math.sqrt(1 - k * k);
};

// Her bones. The spine takes the bend; fins have their own, so that they can trail behind it.
const SPINE = 7, JAW = 7, TAIL = 8, TAILS = 8, BACK = 16, BACKS = 6, PEC = 22, PELVIC = 28, ANAL = 32;

/** Skin points around her. */
const AROUND = 112;

/** Tiles laid head to tail. a runs to the tail, b down her side. Says which scale is on top, and where on it we are. */
function tile(a: number, b: number): [number, number, number, number] {
  const j0 = Math.round(b);
  let best = 1e9, da = 0, db = 0, id = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const s = (j & 1) / 2, v = (b - j) / 1.02;
    for (let i = Math.floor(a - s) - 1; i <= Math.floor(a - s) + 1; i++) {
      const c = i + s, u = (a - c) / 1.12;
      if (c < best && u * u + v * v < 1) {
        best = c;
        da = u;
        db = v;
        id = hash(i, j, 3);
      }
    }
  }
  return [Math.hypot(da, db), da, db, id];
}
/** Berries: soft bumps close together, for the cap of an oranda. 1 on top of a bump, 0 between. */
function berries(p: V3, size: number): number {
  const x = p[0] / size, y = p[1] / size, z = p[2] / size;
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let d = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const q = (o: number) => 0.5 + 0.7 * (hash(X + i + o, Y + j, Z + k + o * 3) - 0.5);
    d = Math.min(d, Math.hypot(X + i + q(0) - x, Y + j + q(11) - y, Z + k + q(23) - z));
  }
  return Math.sqrt(clamp(1 - d * d * 1.35));
}

/** The game's colours, made deeper: the strong light of the room would wash them out. */
function inks(d: Dress) {
  const c = FISH[d.colour] ?? FISH.gold!;
  const deep = (hex: string, k: number, dim: number): V3 => {
    const v = rgb(hex), top = Math.max(...v);
    return v.map((q, i) => clamp(top * (q / top) ** k * dim * (i === 1 && d.colour === "lemon" ? 0.87 : 1))) as V3;
  };
  const [k, dim] = ({ gold: [1.55, 0.92], ruby: [1.3, 0.94], redcap: [1.1, 0.94], bronze: [1.12, 0.92], lemon: [1.12, 0.95], ink: [1.05, 0.62], calico: [1.3, 0.9] } as Record<string, [number, number]>)[d.colour] ?? [1.4, 0.92];
  return { back: deep(c.back, k, dim), side: deep(c.side, k, dim), belly: deep(c.belly, mix(1, k, 0.8), dim), fin: deep(c.fin, k, dim), edge: deep(c.edge, mix(1, k, 0.5), dim), patch: deep(c.patch ?? c.side, 1.5, 0.95), spots: rgb(c.spots ?? c.back) };
}

function body(sh: Shape, d: Dress, young: boolean): { coat: Coat; cuts: Cut[]; eye: V3 } {
  const R = 150, M = AROUND;
  const c = FISH[d.colour] ?? FISH.gold!;
  const cap = d.colour === "redcap";
  const cuts = rings(sh.cuts, R);
  const n = R * M;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const { eye } = sh;
  const ec = cutAt(cuts, eye.x);
  const ez = wide(ec, eye.y);
  const eyeAt: V3 = [eye.x, eye.y, ez];
  const wenAt = new Float32Array(n), bump = new Float32Array(n);
  const gillX = (y: number) => sh.gill[0] + 9 * ((y + 2) / sh.gill[1]) ** 2;
  for (let r = 0; r < R; r++) {
    const [x, top, low, w] = cuts[r]!;
    const m = middle(cuts[r]!);
    for (let j = 0; j < M; j++) {
      const f = (j / M) * Math.PI * 2;
      const cy = Math.cos(f), sz = Math.sin(f);
      const h = cy > 0 ? top - m : m - low;
      const p: V3 = [x, m + cy * h, sz * w * (cy > 0 ? 1 - 0.07 * cy * cy : 1)];
      const o = norm([smooth(50, 64, x) * 0.8, cy / (h + 1), sz / (w + 1)].map((v, i) => (i ? v * 12 : v)) as V3);
      const i = r * M + j;
      let up = 0;
      const y = p[1], az = Math.abs(p[2]);
      // The gill cover stands a little proud of what is behind it.
      const gx = x - gillX(y);
      const inGill = smooth(sh.gill[1], sh.gill[1] * 0.75, Math.abs(y + 2)) * smooth(2, 5, az);
      up += inGill * (1.5 * smooth(-0.9, 0.7, gx) * smooth(17, 3, gx));
      if (sh.wen) {
        const down = smooth(-3 - (x - 45) * 0.1, 6, y) + smooth(9, 3, Math.hypot(x - 36, (y + 8) * 0.8)) * 0.65;
        const k = clamp(down) * smooth(16, 26, x + y * 0.12) * smooth(63, 56, x) * smooth(eye.r + 0.6, eye.r + 4.6, Math.hypot(x - eye.x, y - eye.y));
        const b = berries([p[0], p[1], p[2]], 6.4);
        wenAt[i] = k;
        bump[i] = b;
        up += k * sh.wen * (2.4 + 3.4 * b);
      }
      const ed = Math.hypot(x - eye.x, y - eye.y);
      if (eye.pop) {
        // Eyes on domes.
        const k = smooth(eye.r + 6.5, eye.r - 0.2, ed) * smooth(3, 7, az);
        p[2] += Math.sign(p[2]) * k * eye.pop;
        p[0] += k * 1.5;
      } else up += 0.9 * smooth(eye.r + 3.6, eye.r + 0.2, ed) * smooth(3, 7, az);
      pos.set([p[0] + o[0] * up, p[1] + o[1] * up, p[2] + o[2] * up], i * 3);
    }
  }
  const P = (r: number, j: number): V3 => {
    const i = (r * M + ((j + M) % M)) * 3;
    return [pos[i]!, pos[i + 1]!, pos[i + 2]!];
  };
  const { back, side, belly, patch, spots } = inks(d);
  const calico = d.colour === "calico", ink = d.colour === "ink";
  const white: V3 = [0.98, 0.95, 0.92];
  const col = new Uint8Array(n * 4), shine = new Float32Array(n), open = new Float32Array(n);
  const bone = new Uint8Array(n * 4), hold = new Uint8Array(n * 4), comb = new Float32Array(n * 3);
  const xs = spineAt(cuts);
  let a = 0;
  const big = Math.max(...cuts.map((q) => q[1] - q[2]));
  for (let r = 0; r < R; r++) {
    const cut = cuts[r]!;
    const pitch = 5.1 * clamp((cut[1] - cut[2]) / big, 0.42, 1);
    const da = r ? Math.hypot(cuts[r - 1]![0] - cut[0], 0) / pitch : 0;
    a += da;
    for (let j = 0; j < M; j++) {
      const i = r * M + j;
      const p = P(r, j);
      const du = sub(P(Math.min(R - 1, r + 1), j), P(Math.max(0, r - 1), j)), dv = sub(P(r, j + 1), P(r, j - 1));
      let nn = r === 0 ? ([1, 0, 0] as V3) : r === R - 1 ? ([-1, 0, 0] as V3) : norm(cross(dv, du));
      if (r && r < R - 1 && nn[1] * (p[1] - middle(cut)) + nn[2] * p[2] < -0.2 * Math.abs(p[2])) nn = mul(nn, -1);
      const [x, y, z] = p;
      const az = Math.abs(z), sg = z < 0 ? -1 : 1;
      const f = (j / M) * 2;
      const b = (f > 1 ? 2 - f : f) * sh.rows;
      const db = (2 / M) * sh.rows;
      const gx = x - gillX(y);
      const scaly = smooth(1.5, -1.5, x - (Math.abs(y + 2) < sh.gill[1] ? gillX(y) : sh.gill[0] + 9)) * smooth(-0.5, 0.5, cut[3] - 1.6);
      // Colour: dark back, bright side, pale belly.
      const n1 = noise(x * 0.07, y * 0.07, z * 0.07), n2 = noise(x * 0.05 + 31, y * 0.055 + 7, z * 0.05);
      const v = clamp((y - cut[2]) / (cut[1] - cut[2] || 1)) + n1 * 0.06;
      let o = mix3(mix3(belly, side, smooth(0.02, 0.42, v)), back, smooth(0.6, 1, v) * 0.85);
      if (calico) {
        o = mix3(o, white, smooth(0.0, 0.3, n1 + 0.16 - v * 0.3) * 0.8);
        o = mix3(o, patch, smooth(0.02, 0.16, n2 + (v - 0.6) * 0.35));
      } else if (c.patch) {
        o = mix3(mix3(back, side, smooth(0.95, 0.35, v)), white, smooth(-0.04, 0.05, n2 * 1.25 + 0.26 - v * 0.42));
      }
      let wen = 0;
      if (sh.wen) {
        wen = smooth(0.12, 0.45, wenAt[i]!);
        const red: V3 = cap ? [0.72, 0.09, 0.05] : calico ? patch : back;
        const lit: V3 = cap ? [0.88, 0.2, 0.11] : calico ? mix3(patch, white, 0.35) : side;
        o = mix3(o, mix3(red, lit, bump[i]! * 0.8), wen * 0.95);
      }
      let gleam = ink ? 1.1 : calico ? 1.7 : 2.7;
      if (scaly > 0.02) {
        // Five looks at each point, so that the edges stay soft.
        let shade = 0;
        for (const [qa, qb] of [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]] as const) {
          const [e, u, , id] = tile(a + qa * da * 1.1, b + qb * db);
          shade += (0.93 + 0.14 * id + 0.16 * smooth(0.75, 0.1, Math.hypot(u - 0.25, e * 0.6))) * mix(1, 0.6, smooth(0.8, 0.96, e)) / 5;
        }
        const [e, u, w, id] = tile(a, b);
        const k = scaly * (ink ? 0.75 : 1) * (calico ? 0.6 : 1);
        o = shade < 1 ? mul(o, mix(1, shade, k)) : mix3(o, [1, 0.97, 0.86], (shade - 1) * k * (ink ? 0.5 : 1.3));
        const T = norm(du), S = mul(norm(dv), sg);
        const t = 0.34 * k;
        nn = norm([0, 1, 2].map((q) => nn[q]! + T[q]! * (u - 0.35 + (id - 0.5) * 0.5) * t + S[q]! * w * t * 0.8) as V3);
        gleam *= mix(1, (0.55 + 0.9 * id) * mix(1, 0.4, smooth(0.8, 1, e)), k);
      }
      if (wen > 0.02) gleam = mix(gleam, 0.9, wen);
      let light1 = mix(0.78, 1, smooth(-0.9, 0.1, nn[1]));
      // The slit behind the gill cover, and the faint line on the cover itself.
      const inGill = smooth(sh.gill[1], sh.gill[1] * 0.75, Math.abs(y + 2)) * smooth(2, 5, az);
      const slit = inGill * smooth(1.9, 0.5, Math.abs(gx + 0.7));
      o = mul(o, 1 - 0.42 * slit);
      light1 *= 1 - 0.4 * slit;
      o = mul(o, 1 - 0.13 * inGill * smooth(1.5, 0.3, Math.abs(gx - 9 + (y + 2) * 0.12)) * smooth(0, -4, y - 4));
      if (gx > 0 && !wen) gleam *= 0.72;
      if (calico) {
        const sp = noise(x * 0.42 + 5, y * 0.42, z * 0.42) + 0.35 * noise(x * 0.12, y * 0.12 + 4, z * 0.12);
        o = mix3(o, spots, smooth(0.4, 0.56, sp) * smooth(0.1, 0.4, v) * 0.85);
      }
      // Rim of the eye, nostril, lips.
      const ed = Math.hypot(x - eye.x - (eye.pop ? 1.5 : 0), y - eye.y);
      if (az > 3) o = mul(o, 1 - 0.55 * smooth(eye.r + 1.5, eye.r - 0.4, ed));
      const nx = sh.cuts[0]![0] - 8.2;
      o = mul(o, 1 - 0.7 * smooth(1.5, 0.5, Math.hypot(x - nx, (y - cut[1] + 5.4) * 0.8)) * smooth(2, 3.4, az) * (1 - wen));
      if (young) o = mix3(o, side, 0.12);
      for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.round(clamp(o[q]!) * 255);
      shine[i] = gleam;
      open[i] = light1;
      nor.set(nn, i * 3);
      comb.set([-1, 0, 0], i * 3);
      // The spine, two bones a point.
      let s = 0;
      while (s < SPINE - 2 && x < xs[s + 1]!) s++;
      const k = Math.round(clamp((xs[s]! - x) / (xs[s]! - xs[s + 1]!)) * 255);
      bone.set([s, s + 1, 0, 0], i * 4);
      hold.set([255 - k, k, 0, 0], i * 4);
    }
  }
  const tris: number[] = [];
  for (let r = 0; r < R - 1; r++) for (let j = 0; j < M; j++) {
    const p = r * M + j, q = r * M + ((j + 1) % M);
    tris.push(p, p + M, q, q, p + M, q + M);
  }
  const sk: Skin = { n, pos, nor, bone, hold, comb, fur: new Float32Array(n), open, tris: new Uint32Array(tris) };
  return { coat: { skin: sk, col, shine }, cuts, eye: eyeAt };
}
const spineAt = (cuts: Cut[]) => Array.from({ length: SPINE }, (_, i) => mix(cuts[0]![0] - 24, cuts[cuts.length - 1]![0] + 2, i / (SPINE - 1)));

/** A thin fin: `R` steps from root to tip, `C` across, a ray at every third one. */
function sheet(s: Solid, R: number, C: number, place: (r: number, c: number) => V3, bone: (r: number, c: number) => number, tint: (r: number, c: number) => V3, alpha: (r: number, c: number) => number, gloss = 0.35) {
  const base = s.pos.length / 3;
  const N = C * 3 + 1;
  const spot = (r: number, q: number) => place(r / R, q / (N - 1));
  for (let r = 0; r <= R; r++) for (let q = 0; q < N; q++) {
    const p = spot(r, q);
    const e1 = sub(spot(Math.min(R, r + 1), q), spot(Math.max(0, r - 1), q)), e2 = sub(spot(r, Math.min(N - 1, q + 1)), spot(r, Math.max(0, q - 1)));
    const ray = q % 3 === 0;
    // Rays stand up from the skin between them, and catch the light on one side.
    const n = norm(cross(e1, e2)), w = norm(e2), k = q % 3 === 1 ? 0.45 : q % 3 === 2 ? -0.45 : 0;
    const v = norm([n[0] + w[0] * k, n[1] + w[1] * k, n[2] + w[2] * k]);
    const c = tint(r / R, q / (N - 1)), a = alpha(r / R, q / (N - 1));
    s.pos.push(...p);
    s.nor.push(...v);
    const g = ray ? 0.84 : 1.03;
    s.col.push(clamp(c[0] * g), clamp(c[1] * g), clamp(c[2] * g), clamp(a * (ray ? 1.3 : 0.86)));
    s.how.push(gloss, 1, 0.05, bone(r / R, q / (N - 1)));
  }
  for (let r = 0; r < R; r++) for (let q = 0; q < N - 1; q++) {
    const a = base + r * N + q;
    s.tris.push(a, a + N, a + 1, a + 1, a + N, a + N + 1);
  }
}

/** A round soft ring that looks along the x of `m`. */
function hoop(s: Solid, m: M4, big: number, thick: number, col: V3, gloss: number, bone: number) {
  const A = 24, B = 10, base = s.pos.length / 3;
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const a = (i / A) * Math.PI * 2, b = (j / B) * Math.PI * 2;
    const n: V3 = [Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b)];
    s.pos.push(...at(m, [n[0] * thick, Math.cos(a) * big + n[1] * thick, Math.sin(a) * big + n[2] * thick]));
    s.nor.push(...along(m, n));
    s.col.push(...col, 1);
    s.how.push(gloss, 1, 0, bone);
    if (i < A && j < B) {
      const p = base + i * (B + 1) + j, q = p + B + 1;
      s.tris.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
}

export function makeFish(d: Dress, young: boolean): Animal {
  const c = FISH[d.colour] ?? FISH.gold!;
  const sh = shapeOf(d.breed, d.mark === "long", young);
  const { coat, cuts, eye } = body(sh, d, young);
  const xs = spineAt(cuts);
  const end = cuts[cuts.length - 1]!;
  const fins = solid();
  const { side, fin, edge } = inks(d);
  const dark = d.colour === "ink", calico = d.colour === "calico";
  const root0 = c.patch && !calico ? mix3(side, edge, 0.35) : side;
  const tint = (r: number, q: number): V3 => {
    let o = mix3(mix3(root0, fin, smooth(0, 0.35, r)), edge, smooth(0.35, 1, r) * (dark ? 0.35 : 0.75));
    if (calico) o = mix3(o, [0.16, 0.18, 0.24], smooth(0.25, 0.5, noise(q * 9, r * 2.4, 5)) * 0.6);
    return o;
  };
  const clear = (r: number) => mix(0.9, dark ? 0.62 : 0.42, smooth(0, 0.85, r)) * mix(1, 0.5, smooth(0.9, 1, r));

  // Tail. Each step of its length has a bone; the wave runs down them.
  const T = sh.tail;
  const x0 = end[0] + 5, y0 = (end[1] + end[2]) / 2, h0 = (end[1] - end[2]) / 2;
  const two = T.open > 0;
  const tailAt = (sg: number) => (r: number, q: number): V3 => {
    const u = 1 - q * 2; // 1 the top ray, -1 the lowest
    const au = Math.abs(u);
    const l = T.long * (1 - T.fork * (1 - au ** 1.5)) * (1 - 0.06 * smooth(0.86, 1, au)) * (two ? 1 + 0.05 * Math.sin(q * 23) : 1);
    const fan = u * (two ? 0.74 : 0.66);
    const spread = T.tall / (T.long * Math.sin(two ? 0.74 : 0.66));
    const y = y0 + u * h0 * 0.86 + Math.sin(fan) * l * spread * (r + 0.16 * r * (1 - r)) - T.sink * r * r * (0.6 + 0.4 * r);
    const x = x0 - Math.cos(fan) * l * r;
    // The halves of a double tail meet at the top and open downwards.
    const z = sg * r * l * Math.sin(T.open) * (0.22 + 0.78 * smooth(0, 0.55, q)) * (1 - 0.18 * r) + (two ? Math.sin(q * 19 + sg) * 1.6 * r * r : 0);
    return [x, y, z + sg * 0.5];
  };
  const step = (n: number) => (r: number) => Math.min(n - 1, Math.round(r * (n - 1)));
  const tb = step(TAILS);
  for (const sg of two ? [1, -1] : [0]) sheet(fins, 15, 22, tailAt(sg), (r) => TAIL + tb(r), tint, clear);

  // Back fin: tall in front, lower behind, its rays leaning back.
  const [b0, b1, bh] = sh.back;
  const bx = (i: number) => mix(b0, b1, i / (BACKS - 1));
  const topAt = (x: number) => cutAt(cuts, x)[1];
  sheet(fins, 7, 17, (r, q) => {
    const x = mix(b0, b1, q);
    const h = bh * (two ? mix(1, 0.42, q ** 0.8) : mix(1, 0.4, smooth(0, 0.75, q))) * smooth(-0.14, 0.07, q) * (1 - 0.1 * smooth(0.93, 1, q));
    const lean = mix(0.42, 0.95, q);
    return [x - Math.sin(lean) * h * (r * 0.75 + r * r * 0.3), topAt(x) - 1.6 + (h * Math.cos(lean * 0.8) + 1.6) * r, 0];
  }, (_, q) => BACK + step(BACKS)(q), tint, clear);

  // The fins under her: the pair by her belly, and the one (or two) before the tail.
  const px = two ? 9 : 7, ax = two ? -25 : -31;
  const pel = cutAt(cuts, px), an = cutAt(cuts, ax);
  const low = sh.low;
  const pr: V3 = [px, pel[2] + (two ? 3.4 : 2.6), wide(pel, pel[2] + 3) * 0.8];
  for (const sg of [1, -1]) {
    sheet(fins, 5, 7, (r, q) => {
      const g = mix(0.25, 1.05, q), l = low * mix(1, 0.62, q ** 1.3) * 1.15;
      return [pr[0] - q * 6 - Math.sin(g) * l * r, pr[1] - Math.cos(g) * l * r * 0.95, sg * (pr[2] + l * r * 0.34 * (1 - 0.3 * r))];
    }, (r) => PELVIC + (sg < 0 ? 2 : 0) + (r > 0.45 ? 1 : 0), tint, clear);
  }
  const ar: V3 = [ax, an[2] + 1.8, 0];
  for (const sg of two ? [1, -1] : [0]) sheet(fins, 5, 7, (r, q) => {
    const g = mix(0.45, 1.15, q), l = low * mix(1, 0.6, q) * (two ? 0.8 : 0.95);
    const x = ax - q * (two ? 7 : 10);
    return [x - Math.sin(g) * l * r, cutAt(cuts, x)[2] + 1.6 - Math.cos(g) * l * r, sg * (1 + l * r * 0.3)];
  }, (r) => ANAL + (r > 0.45 ? 1 : 0), tint, clear);

  // Side fins, just behind the gill cover.
  const gx = sh.gill[0] - 1.5, gy = two ? -17 : -12.5;
  const pc = cutAt(cuts, gx);
  const root: V3 = [gx, gy, wide(pc, gy) - 0.8];
  const pl = (two ? 23 : 21) * (young ? 0.85 : 1) * (d.mark === "long" ? 1.25 : 1);
  for (const sg of [1, -1]) sheet(fins, 7, 10, (r, q) => {
    const g = mix(-0.08, 0.98, q), l = pl * (1 - 0.42 * q ** 1.6) * smooth(-0.2, 0.08, q);
    return [root[0] - Math.cos(g) * l * r + (1 - r) * q * 1.4, root[1] - q * 4.6 - Math.sin(g) * l * r, sg * (root[2] + 0.6 * r)];
  }, (r) => PEC + (sg < 0 ? 3 : 0) + step(3)(r), tint, (r) => clear(r) * 0.92, 0.4);

  // Lips around a small round mouth. The jaw bone opens it and pushes it out.
  const hard = solid();
  const mx = cuts[0]![0] - 0.8, my = (cuts[0]![1] + cuts[0]![2]) / 2;
  // Their colour is that of the skin right behind them, a little pinker.
  const snout = (6 * AROUND + AROUND / 4) * 4;
  const face = mix3(mul([coat.col[snout]!, coat.col[snout + 1]!, coat.col[snout + 2]!], (dark ? 0.7 : 0.95) / 255), [0.7, 0.32, 0.25], dark ? 0.02 : 0.1);
  hoop(hard, times(move(mx, my, 0), grow(1, 1, 1.03)), 2.9, 1, face, 0.2, JAW);
  orb(hard, [mx - 0.2, my, 0], [0.9, 2.5, 2.6], [0.2, 0.07, 0.06], 0.2, JAW, 0.7, 10);

  const out = eye[2] + (sh.eye.pop ? sh.eye.pop - sh.eye.r * 0.5 : -sh.eye.r * 0.5);
  const iris = d.eye ? light(d.eye) : dark ? light("#8a6526") : d.breed === "moor" ? light("#a87a34") : light("#c9822c");
  const eyeRim: V3 = [0.1, 0.07, 0.05];
  const lid = mix3(side, [0.1, 0.08, 0.08], 0.3);
  // No lids: what the game would close is turned round to the back, where it is the socket.
  const e: Eye = {
    bone: 0, p: [eye[0] + (sh.eye.pop ? 1.5 : 0), eye[1], out], r: sh.eye.r, out: sh.eye.pop ? 1.32 : 1.27, up: 0.06, iris, iris2: mix3(iris, [0.95, 0.75, 0.45], 0.4), pupil: [0.56, 0.56, 0.95],
    top: 1.75, low: 1.75, lid, rim: eyeRim,
  };
  const eyes = [e, { ...e, p: [e.p[0], e.p[1], -e.p[2]] as V3, out: -e.out }];
  // The soft rim her eye sits in.
  const rim = mix3(side, eyeRim, 0.45);
  for (const q of eyes) hoop(hard, times(move(...q.p), times(turn(0, -q.out, q.up), move(q.r * 0.2, 0, 0))), q.r * 0.98, q.r * 0.13, rim, dark ? 0.2 : 0.4, 0);
  const size = young ? 0.8 : 1;

  const pose = (p: Pose, t: number): Posed => {
    const w = p.swim;
    // How fast the tail beats: slow when she sleeps, quick when she darts.
    const rate = t > 0.01 ? clamp(w / t, 0, 20) : 5;
    const amp = mix(0.55, 1.5, smooth(1, 15, rate)) * (two ? 0.85 : 1);
    const shut = clamp(p.fluff);
    const span = cuts[0]![0] - end[0];
    const wave = (x: number, lag = 0) => {
      const k = (cuts[0]![0] - x) / span; // 0 lips, 1 tail root
      const a = amp * (1.1 - 1.6 * k * (1 - k) + 5.6 * k * k * k + Math.max(0, k - 1) * 4);
      return a * Math.sin(w - k * 5.2 - lag);
    };
    /** The body's own frame at x: carried sideways and turned along the wave. */
    const frame = (x: number, lag = 0): M4 => {
      const m = turn(0, -Math.atan((wave(x + 1.5, lag) - wave(x - 1.5, lag)) / 3), 0);
      return times(times(move(x, 0, wave(x, lag)), m), move(-x, 0, 0));
    };
    const bones: M4[] = xs.map((x) => frame(x));
    const o = clamp(p.beak);
    bones.push(times(bones[0]!, times(move(mx + 0.35 + o * 1.2, my, 0), times(grow(1, mix(0.3, 1.15, o), mix(1.3, 1, o)), move(-mx, -my, 0)))));
    /** Turns, squeezes or slants what is around the point q. */
    const about = (q: V3, m: M4) => times(times(move(...q), m), move(-q[0], -q[1], -q[2]));
    const slant = (zy: number, xy: number, ky: number, kz = 1): M4 => new Float32Array([1, 0, 0, 0, xy, ky, zy, 0, 0, 0, kz, 0, 0, 0, 0, 1]);
    for (let i = 0; i < TAILS; i++) {
      const r = i / (TAILS - 1);
      const x = x0 - r * T.long * 0.82;
      const roll = 0.12 * r * Math.sin(w * 0.5 - r * 2) * (two ? 1.4 : 1);
      const kz = 1 - 0.5 * shut + (two ? 0.1 * Math.sin(w - r * 3) * r : 0);
      bones.push(times(frame(x), about([x, y0, 0], slant(roll, 0, 1 - 0.45 * shut * smooth(0, 0.4, r), kz))));
    }
    for (let i = 0; i < BACKS; i++) {
      const x = bx(i), y = topAt(x);
      bones.push(times(frame(x), about([x, y, 0], slant(0.1 * Math.sin(w * 0.8 - i * 0.55) * (0.4 + amp), 0.5 * shut, 1 - 0.55 * shut))));
    }
    const paddle = Math.sin(w * 0.7) * 0.28 + p.foot * 0.6;
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      // Out from her side, each part of the fin a little behind the one before.
      const q: V3 = [root[0], root[1], sg * root[2]];
      const beat = Math.sin(w * 0.7 - i * 0.7 + (sg < 0 ? 0.5 : 0)) * 0.24;
      const wideOpen = (0.62 + paddle * 0.5 + beat) * (1 - 0.8 * shut);
      bones.push(times(frame(gx), about(q, times(turn(sg * 0.35 * (1 - shut), sg * wideOpen, 0), turn(0, 0, (0.12 + beat * 0.7) * (1 - shut))))));
    }
    for (const sg of [1, -1]) for (let i = 0; i < 2; i++) {
      const q: V3 = [pr[0], pr[1], sg * pr[2]];
      bones.push(times(frame(px), about(q, times(turn(-sg * (0.1 * Math.sin(w * 0.7 - 1 - i * 0.8) + 0.02), 0, -0.55 * shut), slant(0, 0, 1 - 0.15 * shut)))));
    }
    for (let i = 0; i < 2; i++) bones.push(times(frame(ax - i * 6), about(ar, slant(0.09 * Math.sin(w - 2 - i * 0.7), 0.35 * shut, 1 - 0.35 * shut))));
    // The game gives a lean as seen on the screen, clockwise, whichever way she looks.
    let place = times(move(p.x, -p.y, 0), times(turn(0, 0, -p.lean), turn(0, way(p), 0)));
    if (p.roll) place = times(place, turn(p.roll * Math.PI * 2, 0, 0));
    // She rocks a little against her own tail.
    place = times(place, turn(0.03 * amp * Math.sin(w - 1), 0, 0));
    place = times(place, grow(size, size * (1 + p.squash * 0.02), size * (1 + p.squash * 0.02)));
    return { bones, place, open: 1, puff: 0 };
  };
  return { coats: [{ coat, look: { layers: 1, length: 0, lay: 0.9, droop: 0, dense: 1, curl: 0 } }], solids: [{ s: hard }, { s: fins, see: true, both: true }], eyes, size, pose };
}
