/** The pony: her bones, her body for each breed, her coat, and the long hair of her mane and tail. */
import { type Pose, POSE } from "../game/art";
import { type Coat as Colours, coatOf, type Dress, type Look, lookOf } from "../game/looks";
import { type Animal, type Eye, type Paint, painted, rgb } from "./body";
import { B, BONES, type Frame, hold, type Posed, type Stance, stance, type Ways } from "./four";
import { type Coat, lathe, orb, solid, type Solid, tube } from "./gl";
import { add, at, clamp, cross, hash, len, light, type M4, mix, mix3, move, mul, noise, norm, smooth, sub, times, turn, type V3 } from "./math";
import { ball, field, limb, type Lump, skin, type Spot } from "./sculpt";

/** Four more bones: half way joints at both ends of the neck, and two that let the mane hang straight down. */
const NAMES = [...BONES, "bend", "poll", "hangA", "hangB"];
const N = { bend: 29, poll: 30, hangA: 31, hangB: 32 };

interface Build {
  f: Frame;
  l: Look;
  w: number;
  t: number;
  young: boolean;
  breed: string;
  /** A point of the head: down the face, out from the face, to the side. */
  at: (s: number, n: number, z: number) => V3;
}

function build(breed: string, young: boolean): Build {
  const l = lookOf("pony", breed);
  const g = young ? 1.04 : mix(1, l.leg ?? 1, 0.75), w = (l.girth ?? 1) * (young ? 0.88 : 1), long = young ? 0.86 : breed === "shetland" ? 0.95 : 1;
  const y = (v: number) => v * g, up = (v: number) => v + 46 * (g - 1), x = (v: number) => v * long;
  const nod = young ? -3 : 0;
  const f: Frame = {
    hips: [x(-28), up(70), 0], spine: [x(-7), up(70), 0], chest: [x(12), up(71), 0],
    neck: [x(31), up(72), 0], head: [x(31) + 21, up(104) + nod, 0], jaw: [x(31) + 26, up(92) + nod, 0], ear: [x(31) + 20.5, up(109.5) + nod, 4.2],
    tail: [[x(-46), up(79), 0], [x(-46) - 5.5, up(71), 0], [x(-46) - 7, up(59), 0], [x(-46) - 6.5, up(46), 0], [x(-46) - 6, up(33), 0]],
    arm: [x(29), up(62), 8.5], elbow: [x(29) - 7, y(49), 9.5], wrist: [x(29) - 3.5, y(27), 9], paw: [x(29) - 3, y(11), 9],
    thigh: [x(-31), up(67), 8], knee: [x(-31) + 9.5, y(50), 10.5], hock: [x(-31) - 10.5, y(29), 9.5], toe: [x(-31) - 8, y(11), 9.5],
  };
  const a = -0.86;
  const u: V3 = [Math.cos(a), Math.sin(a), 0], n: V3 = [-u[1], u[0], 0];
  const k = young ? 1.06 : breed === "shetland" ? 1.03 : 1;
  const short = young ? 0.86 : breed === "shetland" ? 0.93 : 1;
  const [hw, hh] = l.head ?? [breed === "shetland" ? 1.08 : 1, 1];
  return {
    f, l, w, t: (l.thick ?? 1) * (young ? 0.92 : 1), young, breed,
    at: (s, m, z) => {
      const q = s * k * (s > 14 ? mix(1, short, smooth(14, 34, s)) : 1), o = m * k * hh;
      return [f.head[0] + u[0] * q + n[0] * o, f.head[1] + u[1] * q + n[1] * o, z * k * hw];
    },
  };
}

function lumps(b: Build): { body: Lump[]; head: Lump[] } {
  const { f, w, t, at: p } = b;
  const [hx, hy] = f.hips, [sx, sy] = f.spine, [cx, cy] = f.chest, [nx, ny] = f.neck, [jx, jy] = f.head;
  const deep = mix(1, w, 0.6), wide = 0.8 * mix(1, w, 0.7);
  const neckW = b.breed === "welsh" ? 0.93 : b.breed === "" ? 1 : 1.1;
  const nk = neckW * (b.young ? 0.84 : 1);
  const feather = b.breed === "shetland" ? 4.6 : b.breed === "exmoor" ? 3.4 : b.breed === "" ? 2.6 : 1.1;
  const down: V3 = [-0.15, -1, 0], back: V3 = [-1, -0.35, 0];
  const body: Lump[] = [
    limb("spine", [sx - 11, sy - 5.2, 0], [sx + 9, sy - 5.6, 0], 17.8 * deep, 18.4 * deep, { part: "back", flat: wide, melt: 10, comb: back }),
    limb("hips", [hx - 4, hy - 3, 3.2], [hx + 7, hy - 3, 2.5], 16.4 * deep, 17 * deep, { part: "back", flat: 0.9, melt: 11, comb: back }),
    limb("chest", [cx + 1, cy - 8, 0], [cx + 13, cy - 10, 0], 18.8 * deep, 16.4 * deep, { part: "back", flat: wide, melt: 11, comb: back }),
    limb("chest", [cx + 1, cy + 9, 0], [cx + 14, cy + 4, 0], 6.4, 8, { part: "back", flat: 0.8, melt: 9, comb: back }),
    limb("hips", [hx + 4, hy + 6, 0], [hx - 8, hy + 6, 0], 7.5, 7.5, { part: "back", melt: 9, comb: back }),
    ball("chest", [nx + 3.5, cy - 14, 5.5], 9 * w, { part: "bib", melt: 7, comb: down }),
    limb("spine", [sx - 14, sy - 13.5, 0], [sx + 6, sy - 15.5, 0], 9 * deep, 9.2 * deep, { part: "belly", melt: 9, comb: back }),
    // Neck: deep where it leaves her chest, slim behind her cheeks.
    limb("bend", [nx - 5, ny - 4, 0], [nx + 5, ny + 11, 0], 16 * nk, 12.6 * nk, { part: "neck", flat: 0.62, melt: 10, comb: [-0.7, -0.7, 0] }),
    limb("neck", [nx + 4, ny + 10, 0], [jx - 4, jy - 5, 0], 12.6 * nk, 8.6 * nk, { part: "neck", flat: 0.66, melt: 7, comb: [-0.7, -0.7, 0] }),
    // Shoulder and fore leg.
    limb("chest", [cx + 8, cy + 1, 7.5], [f.arm[0] + 2, f.arm[1] - 3, 9], 7.5, 7.6 * t, { part: "back", melt: 8, comb: [-0.5, -0.8, 0] }),
    limb("armL", [f.arm[0] - 1, f.arm[1] - 5, 8.8], [f.elbow[0] + 1, f.elbow[1], 9.4], 8.4 * t, 7 * t, { part: "back", melt: 6, comb: down }),
    limb("foreL", [f.elbow[0] + 1, f.elbow[1], 9.5], [f.wrist[0] - 0.2, f.wrist[1] + 3, 9], 6.6 * t, 3.5 * t, { part: "leg", melt: 5, comb: down }),
    limb("foreL", [f.wrist[0] + 0.2, f.wrist[1] + 2, 9], [f.wrist[0] + 0.2, f.wrist[1] - 0.6, 9], 3.9 * t, 3.8 * t, { part: "leg", melt: 2.4, comb: down }),
    limb("pawL", [f.wrist[0], f.wrist[1] - 1, 9], [f.paw[0] - 0.4, f.paw[1] + 2, 9], 3.1 * t, 2.7 * t, { part: "low", fur: 0.8, melt: 3, comb: down }),
    ball("pawL", [f.paw[0] - 0.5, f.paw[1], 9], 3.4 * t, { part: "low", melt: 2.5, comb: down }),
    ball("tipL", [f.paw[0] - 2, f.paw[1] - 1.8, 9], 2.7 * t, { part: "tuft", fur: feather, melt: 2.2, comb: [-0.55, -1, 0] }),
    limb("tipL", [f.paw[0], f.paw[1] - 1, 9], [f.paw[0] + 2.4, 5.4, 9], 2.9 * t, 3.4 * t, { part: "tuft", fur: mix(1, feather, 0.7), melt: 2.2, comb: down }),
    // Hind leg: a broad round quarter, a strong second thigh, the point of the hock.
    limb("thighL", [f.thigh[0], f.thigh[1] - 1, 7], [f.knee[0] - 1, f.knee[1] + 1, 9.6], 13.6 * t, 9 * t, { part: "back", flat: 0.86, melt: 9, comb: [-0.5, -0.9, 0] }),
    limb("thighL", [f.thigh[0] - 8, f.thigh[1] - 3, 6.5], [f.thigh[0] - 5.5, f.knee[1] - 3, 8.6], 8.8 * t, 5.6 * t, { part: "back", melt: 7, comb: down }),
    limb("shinL", [f.knee[0] - 2, f.knee[1] - 1, 10], [f.hock[0] + 1.5, f.hock[1] + 3, 9.5], 8 * t, 3.6 * t, { part: "leg", melt: 5, comb: down }),
    limb("shinL", [f.thigh[0] - 5, f.knee[1] - 4, 9], [f.hock[0] - 1.6, f.hock[1] + 3, 9.5], 4.4 * t, 2 * t, { part: "leg", melt: 4, comb: down }),
    limb("hockL", [f.hock[0] - 1.6, f.hock[1] + 2, 9.5], [f.hock[0] + 1, f.hock[1] - 2, 9.5], 3.2 * t, 3.7 * t, { part: "leg", melt: 2.5, comb: down }),
    limb("hockL", [f.hock[0] + 0.4, f.hock[1] - 2, 9.5], [f.toe[0] - 0.4, f.toe[1] + 2, 9.5], 3.4 * t, 2.9 * t, { part: "low", fur: 0.8, melt: 3, comb: down }),
    ball("hockL", [f.toe[0] - 0.5, f.toe[1], 9.5], 3.6 * t, { part: "low", melt: 2.5, comb: down }),
    ball("toeL", [f.toe[0] - 2, f.toe[1] - 1.8, 9.5], 2.8 * t, { part: "tuft", fur: feather, melt: 2.2, comb: [-0.55, -1, 0] }),
    limb("toeL", [f.toe[0], f.toe[1] - 1, 9.5], [f.toe[0] + 2.4, 5.4, 9.5], 3 * t, 3.5 * t, { part: "tuft", fur: mix(1, feather, 0.7), melt: 2.2, comb: down }),
    // The dock, under the hair of her tail.
    limb("tail1", [f.tail[0]![0] + 6, f.tail[0]![1], 0], f.tail[1]!, 4.2, 2.6, { part: "back", melt: 5, comb: down }),
  ];
  const dish = b.breed === "welsh" ? 1.5 : b.breed === "exmoor" ? -0.3 : 0.4;
  const e0 = f.ear, es = b.breed === "shetland" ? 0.84 : b.breed === "welsh" ? 0.92 : 1;
  const e1: V3 = [e0[0] + 1.5, e0[1] + 10.5 * es, e0[2] + 1.7];
  const face: V3 = norm([0.8, 0, 0.6]);
  const muzzle = norm(sub(p(4, 0.6, 0), p(20, 0, 0)));
  const head: Lump[] = [
    limb("neck", [jx - 9, jy - 11, 0], [jx - 4, jy - 5, 0], 9.7 * nk, 8.6 * nk, { part: "neck", flat: 0.66, melt: 5, comb: [-0.7, -0.7, 0] }),
    limb("poll", [jx - 4.5, jy - 6, 0], [jx + 0.5, jy - 2, 0], 8.3 * nk, 7, { part: "neck", flat: 0.7, melt: 5, comb: [-0.7, -0.7, 0] }),
    limb("head", p(3, -0.6, 0.8), p(12, 0, 0.8), 6, 5.8, { part: "skull", melt: 5, comb: muzzle }),
    // The big flat cheek, and the jaw running to the chin.
    limb("head", p(7, -6.5, 3), p(12.5, -6.2, 3), 7, 6.6, { part: "cheek", flat: 0.46, melt: 4.5, comb: muzzle }),
    limb("head", p(12, 0.4, 0), p(29, -1.2 + dish * 0.4, 0), 5.4, 4, { part: "bridge", flat: 0.92, melt: 5, comb: muzzle }),
    limb("head", p(12, -4.6, 0), p(28, -4.2, 0), 5.4, 3.7, { part: "bridge", flat: 0.86, melt: 4, comb: muzzle }),
    // Brow over the eye, cheek bone.
    limb("head", p(6.8, 3, 4.9), p(11, 3.6, 5.1), 2.1, 2.2, { part: "brow", melt: 3, comb: muzzle }),
    limb("head", p(13, -1.4, 5.1), p(23, -2.4, 3.8), 1.7, 1.1, { part: "bridge", melt: 2.6, comb: muzzle }),
    // Soft muzzle: nostrils, upper lip, lower lip and chin.
    limb("head", p(29, -1.6, 1.4), p(32.5, -2, 1.6), 4.3, 3.9, { part: "muzzle", fur: 0.5, melt: 3.5, comb: muzzle }),
    ball("head", p(32.4, 0.3, 2.9), 2.6, { part: "muzzle", fur: 0.4, melt: 2.2, comb: muzzle }),
    ball("head", p(35.2, -3.2, 0.8), 2.5, { part: "muzzle", fur: 0.4, melt: 2.4, comb: muzzle }),
    limb("jaw", p(27, -7, 0), p(32.4, -7.2, 0.6), 2.4, 2.1, { part: "chin", fur: 0.7, melt: 1.8, comb: muzzle }),
    limb("head", p(33.4, 1.2, 5.3), p(32, -0.2, 5.6), 1, 0.8, { carve: true, melt: 1.4 }),
    ball("head", p(10.4, 1, 8.4), 1.9, { carve: true, melt: 2.4 }),
    limb("earL", [e0[0] - 0.4, e0[1] - 3.5, e0[2]], [mix(e0[0], e1[0], 0.45), mix(e0[1], e1[1], 0.45), mix(e0[2], e1[2], 0.45)], 2.5, 2.6 * es, { part: "ear", flat: 0.55, face, melt: 2, fur: 0.8, comb: [0.1, 1, 0.1] }),
    limb("earL", [mix(e0[0], e1[0], 0.4), mix(e0[1], e1[1], 0.4), mix(e0[2], e1[2], 0.4)], e1, 2.6 * es, 0.4, { part: "ear", flat: 0.52, face, melt: 1.4, fur: 0.8, comb: [0.1, 1, 0.1] }),
    limb("earL", [e0[0] + 1.75, e0[1] + 0.8, e0[2] + 1.35], [e1[0] + 1, e1[1] - 2.6, e1[2] + 0.8], 1.85 * es, 0.35, { carve: true, flat: 0.6, face, melt: 0.7 }),
  ];
  return { body, head };
}

const WHITE: V3 = [0.98, 0.97, 0.94];

function painter(b: Build, c: Colours, d: Dress, eyeAt: V3, nostril: V3) {
  const { f, at: p } = b;
  const base = rgb(c.base), pale = rgb(c.light), dark = rgb(c.dark), paw = rgb(c.paw), ear = rgb(c.ear), inner = rgb(c.inner), nose = rgb(c.nose), tint = rgb(c.tint ?? c.dark);
  const points = c.paw !== c.base, darkPaw = points && paw[0] < base[0] - 0.1, greys = Math.abs(base[0] - base[2]) < 0.06 && base[0] > 0.6;
  const mealy = c.mark === "mealy", patches = c.mark === "patches";
  const socks = d.mark === "socks" || d.mark === "all", blaze = d.mark === "blaze" || d.mark === "all";
  const top0 = p(4, 0, 0), dir = norm(sub(p(30, 0, 0), top0)), length = len(sub(p(30, 0, 0), top0));
  const knee = f.wrist[1], hock = f.hock[1];
  const gloss = b.breed === "welsh" ? 2.6 : b.breed === "" ? 2.1 : 1.3;
  return (s: Spot): Paint => {
    const [x, y, z] = s.p, az = Math.abs(z);
    const n1 = noise(x * 0.07 + 4, y * 0.07, z * 0.07), n2 = noise(x * 0.3 + 9, y * 0.3, z * 0.3);
    const legs = s.is("leg") + s.is("low") + s.is("tuft"), er = s.is("ear"), muz = s.is("muzzle") + s.is("chin");
    const onHead = s.is("skull") + s.is("cheek") + s.is("bridge") + s.is("brow") + muz + er;
    const up = smooth(-0.3, 0.9, s.n[1]);
    let o = mix3(base, pale, clamp(0.02 + n1 * 0.08 + up * 0.05));
    o = mix3(o, dark, clamp(0.12 + (1 - up) * 0.2 + n2 * 0.03 + legs * 0.1));
    if (greys && onHead < 0.5) {
      // Dapples: pale rounds in a darker net.
      const q: V3 = [x / 5.4, y / 5.4, z / 5.4];
      let near = 9;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const X = Math.floor(q[0]) + i, Y = Math.floor(q[1]) + j, Z = Math.floor(q[2]) + k;
        near = Math.min(near, len(sub(q, [X + 0.2 + hash(X, Y, Z) * 0.6, Y + 0.2 + hash(X, Y, Z + 50) * 0.6, Z + 0.5])));
      }
      const where = smooth(f.hips[1] - 24, f.hips[1] - 8, y) * (1 - s.is("neck") * 0.6) * (b.breed === "welsh" ? 0.45 : 0.9);
      o = mix3(o, mix3(dark, base, 0.35), smooth(0.36, 0.62, near) * 0.62 * where);
      o = mix3(o, pale, smooth(0.42, 0.16, near) * 0.7 * where);
    }
    if (patches) {
      const v = noise(x * 0.042 + (b.breed ? 7.7 : 2.3), y * 0.05 + 1.2, z * 0.03 + 5) + noise(x * 0.12, y * 0.12, z * 0.12) * 0.2;
      const k = Math.max(smooth(0.0, 0.05, v) * (1 - legs), smooth(0.25, 0.75, onHead));
      o = mix3(o, mix3(tint, dark, 0.08), clamp(k));
    }
    if (points) {
      const line = mix(knee, hock, x < 0 ? 1 : 0);
      const k = darkPaw ? smooth(line + 9, line - 3, y + n2 * 2) : smooth(line - 6, line - 9.5, y + n2 * 1.5);
      o = mix3(o, paw, clamp(legs * 1.3) * k * (darkPaw ? 0.95 : 1));
    }
    if (mealy) {
      const under = smooth(-0.35, -0.8, s.n[1]) * (1 - legs) * (1 - s.is("neck"));
      o = mix3(o, tint, clamp(under * 0.75 + s.is("belly") * 0.35 * smooth(0, -0.5, s.n[1])));
    }
    if (!points || patches) o = mix3(o, ear, er * 0.8);
    if (darkPaw) o = mix3(o, dark, er * smooth(f.ear[1] + 5, f.ear[1] + 9, y));
    const rel = sub(s.p, top0);
    const down = (rel[0] * dir[0] + rel[1] * dir[1]) / length;
    const front = s.n[0] * -dir[1] + s.n[1] * dir[0];
    // Dark velvet at the muzzle, or a pale one.
    const vel = smooth(mealy ? 0.62 : 0.8, mealy ? 0.86 : 1.04, down + n2 * 0.03) * smooth(0.3, 0.6, onHead);
    o = mix3(o, mealy ? tint : nose, vel * (mealy ? 0.95 : 0.85));
    const e = len(sub([x, y, az], eyeAt));
    if (mealy) {
      o = mix3(o, tint, smooth(5.6, 4, e) * 0.9);
      o = mix3(o, [0.24, 0.17, 0.15], smooth(1.14, 1.24, down) * 0.35);
    } else o = mix3(o, dark, smooth(6, 3.4, e) * 0.35);
    if (blaze || patches) {
      const half = 2.1 + n2 * 0.5 + smooth(0.15, 0, down) * 0.9;
      const k = smooth(half + 0.7, half - 0.5, az) * smooth(0.25, 0.55, front) * smooth(-0.04, 0.04, down) * smooth(1.06, 0.98, down) * smooth(0.4, 0.7, onHead);
      o = mix3(o, WHITE, k);
    }
    if (socks) {
      const line = mix(knee, hock, x < 0 ? 1 : 0) - 5;
      o = mix3(o, WHITE, clamp(legs * 1.3) * smooth(line + 1.5, line - 1.5, y + n2 * 1.5));
    }
    let furry = 1, long = 1, shine = gloss * (1 - legs * 0.4);
    if (er > 0.5) {
      const k = er * smooth(0.35, 0.7, s.n[0] * 0.8 + s.n[2] * Math.sign(z) * 0.6) * smooth(f.ear[1] - 1, f.ear[1] + 2, y);
      o = mix3(o, mix3(inner, dark, 0.35), k * 0.75);
      shine = 0.5;
    }
    o = mix3(o, [0.07, 0.05, 0.05], smooth(4.1, 3.3, e) * 0.86);
    long *= mix(1, 0.15, smooth(6, 3.6, e));
    if (e < 3.6) furry = 0;
    long *= mix(1, 0.35, vel);
    const nn = len(sub([x, y, az], nostril));
    o = mix3(o, [0.05, 0.03, 0.03], smooth(2.1, 1.1, nn));
    if (nn < 1.8) furry = 0;
    return { c: o, furry, long, shine };
  };
}

/** Long hair: flat locks, each point held by the bones it hangs from. */
class Hair {
  private pos: number[] = [];
  private nor: number[] = [];
  private bone: number[] = [];
  private wt: number[] = [];
  private comb: number[] = [];
  private fur: number[] = [];
  private open: number[] = [];
  private tris: number[] = [];
  private col: number[] = [];

  lock(line: V3[], wide: V3, w: (k: number) => number, tone: (k: number, i: number) => V3, holds: (k: number, p: V3) => [number, number][]) {
    const S = 5, base = this.pos.length / 3, m = line.length - 1;
    line.forEach((p, r) => {
      const k = r / m;
      const t = norm(sub(line[Math.min(m, r + 1)]!, line[Math.max(0, r - 1)]!));
      const out = norm(cross(t, wide)), side = norm(cross(out, t));
      const hw = w(k), th = hw * 0.42;
      const held = holds(k, p).filter((q) => q[1] > 0.004).slice(0, 4);
      const all = held.reduce((a, q) => a + q[1], 0);
      for (let i = 0; i < S; i++) {
        const a = (i / S) * Math.PI * 2;
        this.pos.push(...add(p, add(mul(side, Math.cos(a) * hw), mul(out, Math.sin(a) * th))));
        this.nor.push(...norm(add(mul(side, Math.cos(a) * 0.55), mul(out, Math.sin(a)))));
        this.comb.push(...t);
        this.fur.push(1);
        this.open.push(mix(0.72, 1, k));
        const c = tone(k, i);
        this.col.push(...c.map((v) => clamp(v) * 255), 90);
        for (let q = 0; q < 4; q++) {
          this.bone.push(held[q]?.[0] ?? 0);
          this.wt.push(Math.round(((held[q]?.[1] ?? 0) / all) * 255));
        }
        if (r < m) {
          const j = (i + 1) % S, A = base + r * S;
          this.tris.push(A + i, A + S + j, A + S + i, A + i, A + j, A + S + j);
        }
      }
    });
  }

  coat(shine: number): Coat {
    const n = this.fur.length;
    return {
      skin: { n, pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), bone: new Uint8Array(this.bone), hold: new Uint8Array(this.wt), comb: new Float32Array(this.comb), fur: new Float32Array(this.fur), open: new Float32Array(this.open), tris: new Uint32Array(this.tris) },
      col: new Uint8Array(this.col), shine: new Float32Array(n).fill(shine),
    };
  }
}

/** Where the skin is, walking from `from` along `way`. */
function edge(ls: Lump[], from: V3, way: V3, reach: number): number {
  let s = 0;
  for (let i = 0; i < 24 && s < reach; i++) {
    const p = add(from, mul(way, s));
    const d = -field(ls, p[0], p[1], Math.abs(p[2]));
    if (d < 0.05) break;
    s += Math.max(0.12, d * 0.9);
  }
  return s;
}

function hair(b: Build, all: Lump[], c: Colours): { coat: Coat; ra: V3; rb: V3 } {
  const h = new Hair();
  const body = all.filter((q) => q.bone === "neck" || q.bone === "bend" || q.bone === "chest");
  const { f, at: p } = b;
  const mane = rgb(c.mane ?? c.dark);
  const lo = mul(mane, 0.62), hi = mix3(mane, [1, 0.96, 0.88], mane[0] > 0.5 ? 0.35 : 0.12);
  const tone = (seed: number) => (k: number, i: number) => mix3(mix3(lo, mane, 0.35 + 0.65 * hash(seed, i, 1)), hi, hash(seed, i, 7) * 0.55 * smooth(0, 0.6, k) + hash(seed, 3) * 0.2);
  const rich = (b.l.mane ?? 1) * (b.young ? 0.5 : 1);
  const [nx, ny] = f.neck, [jx, jy] = f.head;
  // The line of her crest, on the skin.
  const crest = (u: number): V3 => {
    const m: V3 = [mix(nx + 0.5, jx - 2.5, u), mix(ny + 6, jy - 3, u), 0];
    const w = norm([-0.62, 0.78, 0]);
    return add(m, mul(w, edge(body, m, w, 30) - 0.7));
  };
  const ra = crest(0), rb = crest(1);
  const count = Math.round(20 + 5 * rich);
  for (const q of [1, -1]) for (const row of [0, 1]) for (let i = 0; i < count; i++) {
    const seed = i * 7.3 + q * 3 + row * 91;
    const u = clamp((i + 0.5 * row + (hash(seed, 1) - 0.5) * 0.7) / (count - 1));
    const root = crest(u);
    const L = (b.young ? 8 : 20 * rich * mix(0.8, 1.12, Math.sin(u * Math.PI)) * (row ? 0.78 : 1)) * mix(0.72, 1.12, hash(seed, 2));
    const steps = 5, lean = (hash(seed, 3) - 0.62) * 0.36;
    const line: V3[] = [];
    let z = 0;
    for (let k = 0; k <= steps; k++) {
      const e = k / steps;
      const x = root[0] + lean * L * e + Math.sin(e * 5 + seed) * 0.35, y = root[1] + Math.sin(Math.min(1, e * 3.2) * Math.PI) * 1 - L * e * (e < 0.17 ? 0.55 : 1);
      const side = edge(body, [x, y, 0], [0, 0, 1], 18);
      z = k ? Math.max(side + 0.7 + (row ? 0.75 : 0) + e * 0.6, z * 0.93) : 0.35;
      line.push([x, y, z * q]);
    }
    const w = mix(1.25, 1.9, hash(seed, 5)) * (b.young ? 0.8 : 1) * mix(1, rich, 0.25);
    h.lock(line, [q * -0.7, q * -0.7, 0], (k) => w * mix(0.75, 1, smooth(0, 0.3, k)) * mix(1, 0.1, smooth(0.45, 1, k)), tone(seed), (k) => {
      const a = smooth(0.12, 0.75, k), low = smooth(0.42, 0, u);
      return [[B.neck!, (1 - a) * (1 - low)], [N.bend, (1 - a) * low], [N.hangA, a * (1 - u)], [N.hangB, a * u]];
    });
  }
  // Forelock, falling between her ears down her forehead.
  const locks = b.young ? 7 : Math.round(15 * rich);
  for (let i = 0; i < locks; i++) {
    const seed = 300 + i * 5.1, v = locks > 1 ? i / (locks - 1) - 0.5 : 0;
    const L = (b.young ? 6.5 : 16.5 * mix(1, rich, 0.4)) * mix(0.75, 1.1, hash(seed, 2)) * (1 - Math.abs(v) * 0.4);
    const line = [0, 0.2, 0.4, 0.6, 0.8, 1].map((e) => {
      const z = v * mix(4.2, 8.8, e);
      return p(-1.8 + e * L, 5.2 + Math.sin(Math.min(1, e * 1.8) * Math.PI * 0.5) * 2.4 + (i % 2) * 0.5 - e * e * 0.9 - Math.abs(z) * 0.1, z);
    });
    h.lock(line, [0, 0, -1], (k) => 1.5 * mix(0.8, 1, k) * mix(1, 0.1, smooth(0.5, 1, k)), tone(seed), () => [[B.head!, 1]]);
  }
  // Tail: hair from both sides of the dock, falling nearly to her hocks and past them.
  const T = f.tail, end: V3 = [T[4]![0] + 0.5, T[4]![1] - 15, 0], chain = [...T, end];
  const n = b.young ? 20 : 46;
  const full = b.young ? 0.62 : mix(1, rich, 0.5);
  for (let i = 0; i < n; i++) {
    const seed = 700 + i * 3.7, a = hash(seed, 1) * Math.PI * 2, r = Math.sqrt(hash(seed, 2));
    const from = hash(seed, 4) * 1.3, to = (b.young ? 2.9 : 4.9) - hash(seed, 6) * (b.young ? 0.6 : 1.1);
    const steps = 7;
    const line: V3[] = [];
    for (let k = 0; k <= steps; k++) {
      const s = mix(from, to, k / steps), j = Math.min(4, Math.floor(s)), e = s - j;
      const m = mix3(chain[j]!, chain[j + 1]!, e);
      const spread = (1 + 4.4 * smooth(0, 2.6, s) - 2.4 * smooth(3.2, 5, s)) * full * r + smooth(0, 0.5, k / steps) * 0.3;
      line.push([m[0] + Math.cos(a) * spread * 0.8 - 1 * full, m[1] + 1.4 - smooth(0, 1, s) * 1.4, Math.sin(a) * spread * 1.1]);
    }
    h.lock(line, [Math.sin(a), 0, Math.cos(a) || 0.01], (k) => 1.75 * full * mix(0.7, 1, smooth(0, 0.3, k)) * mix(1, 0.1, smooth(0.6, 1, k)), tone(seed), (k) => {
      const s = mix(from, to, k), j = Math.min(4, Math.floor(s)), e = s - j;
      return j < 4 ? [[B.tail1! + j, 1 - e * 0.5 - 0.0], [B.tail1! + j + 1, e * 0.5], [B.tail1! + Math.max(0, j - 1), (1 - e) * 0.4]] : [[B.tail5!, 1], [B.tail4!, (1 - e) * 0.4]];
    });
  }
  return { coat: h.coat(1.5), ra, rb };
}

/** Hoof: a slanting cone of horn, flat on the floor. */
function hoof(s: Solid, p: V3, t: number, horn: V3, bone: number) {
  const ring = (y: number, cx: number, r: number, zr: number): V3[] => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, c = Math.cos(a);
    return [cx + c * r * (c < 0 ? 0.82 : 1), y, p[2] - Math.sin(a) * r * zr];
  });
  const rings = [ring(0, p[0] + 3.6, 0.1, 1), ring(0, p[0] + 3.6, 4.7 * t, 0.94), ring(0.5, p[0] + 3.6, 4.95 * t, 0.94), ring(2.6, p[0] + 3, 4.5 * t, 0.94), ring(4.6, p[0] + 2.5, 4 * t, 0.95), ring(5.8, p[0] + 2.3, 3.7 * t, 0.95), ring(6.4, p[0] + 2.2, 2.4 * t, 0.95)];
  lathe(s, rings, (r, i) => mul(horn, (r > 4 ? 1.25 : 1) * (0.9 + 0.2 * hash(i, 3))), 0.55, bone);
}

/** A strap laid on her head through these places, pushed out to the skin. */
function strap(s: Solid, ls: Lump[], places: [V3, V3][], wide: V3 | null, col: V3, closed: boolean) {
  const line = places.map(([from, way]) => add(from, mul(way, edge(ls, from, way, 16) + 0.75)));
  const m = line.length;
  const rings = line.map((p, i) => {
    const a = line[closed ? (i + m - 1) % m : Math.max(0, i - 1)]!, b = line[closed ? (i + 1) % m : Math.min(m - 1, i + 1)]!;
    const t = norm(sub(b, a)), out = places[i]![1], w = wide ?? norm(cross(t, out)), o = norm(cross(w, t));
    return [[1, 0], [0.7, 1], [-0.7, 1], [-1, 0], [-0.7, -1], [0.7, -1]].map(([u, v]) => add(p, add(mul(w, u! * 0.95), mul(o, v! * 0.4))));
  });
  if (closed) rings.push(rings[0]!);
  lathe(s, rings, col, 0.35, B.head!);
}

const pz = (a: number) => turn(0, 0, a);
const put = (p: V3, r: M4, j: V3) => times(times(move(...p), r), move(-j[0], -j[1], -j[2]));
const angle = (m: M4) => Math.atan2(m[1]!, m[0]!);

export function makePony(d: Dress, young: boolean): Animal {
  const b = build(d.breed, young);
  const { f, at: p, l } = b;
  const c = coatOf("pony", d.breed, d.colour);
  const { body, head } = lumps(b);
  const eyeAt = p(10.2, 1.3, 5.05), nostril = p(33.4, 1, 5.2);
  const eyeR = 3 * (young ? 1.1 : 1);
  const paint = painter(b, c, d, eyeAt, nostril);
  const fur = mix(1, l.fur ?? 1, 0.8);
  const look = { layers: Math.round(4 + fur * 3), length: 0.85 * fur, lay: 0.86, droop: 0.05, dense: fur > 1.3 ? 1.9 : 2.5, curl: 0 };
  const mane = hair(b, body, c);
  const coats = [
    { coat: painted(skin(body, NAMES, 2.2, 4.5), paint), look },
    { coat: painted(skin(head, NAMES, 1.25, 2.4), paint), look: { ...look, length: 0.7 * mix(1, fur, 0.6), dense: 2.8 } },
    { coat: mane.coat, look: { layers: 4, length: 0.7, lay: 0.95, droop: 0, dense: 2.3, curl: 0 } },
  ];
  const s = solid();
  const paleFeet = d.mark === "socks" || d.mark === "all" || rgb(c.paw)[0] > 0.85;
  const horn: V3 = paleFeet ? [0.6, 0.51, 0.42] : [0.27, 0.23, 0.22];
  for (const q of [1, -1]) {
    const F = (v: V3): V3 => [v[0], v[1], v[2] * q];
    hoof(s, F(f.paw), b.t, horn, B[q > 0 ? "tipL" : "tipR"]!);
    hoof(s, F(f.toe), b.t * 0.97, horn, B[q > 0 ? "toeL" : "toeR"]!);
    // The line of her mouth, and dark lashes over the eye.
    tube(s, [p(36.6, -5, 1 * q), p(35, -5.6, 3 * q), p(32, -5.5, 4.1 * q), p(29, -5.2, 4 * q)], [0.3, 0.32, 0.28, 0.05], [0.1, 0.06, 0.06], 0.2, B.head!, 6);
    const lash = Array.from({ length: 7 }, (_, i): V3 => {
      const a = mix(-1.1, 1.1, i / 6);
      return [eyeAt[0] + Math.sin(a) * 3.1, eyeAt[1] + 1.2 + Math.cos(a) * 1.3, (eyeAt[2] + 2.5 - Math.abs(a) * 0.6) * q];
    });
    tube(s, lash, [0.1, 0.3, 0.42, 0.46, 0.42, 0.3, 0.1], [0.06, 0.04, 0.04], 0.3, B.head!, 6);
  }
  // Teeth, seen when she lifts her lip.
  orb(s, p(33.8, -4.6, 0), [1.6, 1.3, 2], [0.93, 0.88, 0.74], 0.6, B.head!, 0.8);
  orb(s, p(32.6, -5.8, 0), [1.6, 1, 1.8], [0.93, 0.88, 0.74], 0.6, B.jaw!, 0.8);
  if (d.wear) {
    const col = rgb(d.wear);
    const mid = (k: number) => p(k, -2.6, 0);
    const u = norm(sub(p(20, 0, 0), p(18, 0, 0))), nn: V3 = [-u[1], u[0], 0];
    const round = Array.from({ length: 24 }, (_, i): [V3, V3] => {
      const a = (i / 24) * Math.PI * 2;
      return [mid(20.5), norm(add(mul(nn, Math.cos(a)), [0, 0, Math.sin(a)]))];
    });
    strap(s, head, round, u, col, true);
    const poll = f.head;
    for (const q of [1, -1]) {
      const up: [V3, V3][] = [];
      for (let i = 0; i <= 12; i++) {
        const k = i / 12;
        const q0 = p(mix(20.5, 2.5, k), mix(-3, -3.4, k), 0);
        up.push([q0, [0, 0, q]]);
      }
      // Over the top of her head, behind the ears.
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 0.5;
        up.push([[poll[0] - 0.6 - i * 0.25, poll[1] - 1 + i * 0.1, 0], norm([-Math.sin(a) * 0.5, Math.sin(a) * 0.9, Math.cos(a) * q])]);
      }
      strap(s, head, up, null, col, false);
      const at0 = add(p(20.5, -3, 0), [0, 0, (edge(head, p(20.5, -3, 0), [0, 0, 1], 16) + 1.2) * q]);
      orb(s, at0, [1.5, 1.5, 0.6], [0.86, 0.7, 0.36], 0.95, B.head!);
    }
  }
  const iris = light(d.eye ?? c.eye);
  const eye: Eye = {
    bone: B.head!, p: eyeAt, r: eyeR, out: 1.14, up: 0.02, iris, iris2: mix3(iris, [0.3, 0.14, 0.05], 0.3), pupil: [0.62, 0.36, 0.97],
    top: 0.62, low: 0.52, lid: mix3(rgb(c.mark === "mealy" ? c.tint! : c.mark === "patches" ? c.tint! : c.base), [0.1, 0.08, 0.08], c.mark === "mealy" ? 0.45 : 0.66), rim: [0.05, 0.04, 0.04],
  };
  const eyes = [eye, { ...eye, p: [eyeAt[0], eyeAt[1], -eyeAt[2]] as V3, out: -eye.out }];
  const size = (l.size ?? 1) * (young ? 0.72 : 1), reach = graze(b);
  return { coats, solids: [{ s }], eyes, size, pose: (q, t) => holdPony(b, mane.ra, mane.rb, reach, q, t, size) };
}

/** How a pony holds herself. She never sits. */
export const PONY: Ways = {
  stand: stance({}),
  sit: stance({}),
  lie: stance({ y: -41.8, rump: -0.02, chest: 0.05, neck: 0.12, head: 0.05, feet: [[6, -3.1], [3, -3.1], [23, -4], [20, -4]], heel: [1, 1], wrist: [1.62, 1.62], splay: 3 }),
  rear: stance({ x: -3, y: -5, rump: 0.25, chest: 0.31, neck: 0.3, head: 0.1, feet: [[5, 23], [0, 17], [7, 0], [3, 0]], wrist: [1.05, 1.25] }),
  dip: stance({ x: -1, y: -1.5, rump: -0.03, chest: -0.16, neck: -1.78, head: -0.42, feet: [[7, 0], [-4, 0], [0, 0], [-2, 0]] }),
  step: [12, 9, 0.8],
  wave: [0, 0],
};

/** How far her neck bends to bring her lips to the floor. */
function graze(b: Build): number {
  const g = b.young ? 1.04 : mix(1, b.l.leg ?? 1, 0.75);
  let lo = -2.6, hi = -0.8;
  for (let i = 0; i < 14; i++) {
    const neck = (lo + hi) / 2, dip: Stance = { ...PONY.dip, y: PONY.dip.y + (g - 1) * 10, neck };
    const { bones } = hold(b.f, { ...PONY, stand: dip, dip }, POSE, 0, 1, 88), h = bones[B.head!]!;
    const y = Math.min(...[b.at(36.8, -3.4, 0), b.at(33, -9.1, 0), b.at(37, -1, 0)].map((v) => at(h, v)[1]));
    if (y < 0.4) lo = neck;
    else hi = neck;
  }
  return hi;
}

function holdPony(b: Build, ra: V3, rb: V3, reach: number, q: Pose, t: number, size: number): Posed {
  const f = b.f;
  const g = b.young ? 1.04 : mix(1, b.l.leg ?? 1, 0.75);
  // A lifted hoof: the knee comes forward and up, the hoof folds back under it.
  const lift = clamp(q.foot, 0, 1.2);
  const raise = (s: Stance): Stance => lift < 0.01 ? s : { ...s, feet: s.feet.map((v, i) => (i === 1 ? [v[0] * (1 - lift) - 1 * lift, 19 * lift * g] : v)) as Stance["feet"], wrist: [s.wrist[0], mix(s.wrist[1], 1.05, lift)] };
  const w: Ways = {
    ...PONY, stand: raise(PONY.stand), sit: raise(PONY.stand), dip: raise({ ...PONY.dip, y: PONY.dip.y + (g - 1) * 10, neck: reach }),
    lie: { ...PONY.lie, y: PONY.lie.y - 46 * (g - 1) + (b.w - 1) * 8, feet: PONY.lie.feet.map(([x, y]) => [x, y - 11 * (g - 1)]) as Stance["feet"] },
  };
  const h = hold(f, w, { ...q, sit: 0, foot: 0 }, t, size, 88);
  const o = h.bones, get = (n: string) => o[B[n]!]!;
  const chest = angle(get("chest")), neck = angle(get("neck")), head = angle(get("head"));
  o[N.bend] = put(at(get("chest"), f.neck), pz((chest + neck) / 2), f.neck);
  o[N.poll] = put(at(get("neck"), f.head), pz((neck + head) / 2), f.head);
  const run = clamp(q.run) * (1 - clamp(q.lie)), blow = Math.sin(t * 1.3) * 0.02 + Math.sin(q.step * 2) * 0.1 * run;
  for (const [n, r, from] of [[N.hangA, ra, N.bend], [N.hangB, rb, B.neck!]] as const) o[n] = put(at(o[from]!, r), turn(blow, 0, neck * 0.12 - run * 0.35), r);
  // The hoof folds at the fetlock when it is off the floor.
  for (const L of ["L", "R"]) {
    const F = (v: V3): V3 => (L === "R" ? [v[0], v[1], -v[2]] : v);
    const paw = get(`paw${L}`), hock = get(`hock${L}`);
    const a = angle(paw), c = angle(hock);
    o[B[`tip${L}`]!] = put(at(paw, F(f.paw)), pz(a < 0 ? Math.max(a * 1.7, -2.3) : 0), F(f.paw));
    const lying = clamp(q.lie);
    o[B[`toe${L}`]!] = put(at(hock, F(f.toe)), pz(mix(-c * 1.1, c * 0.55, lying)), F(f.toe));
  }
  // Tail: hangs from the dock, streams out behind when she runs, lies on the floor when she does.
  const lay = [0.25, 0.75, 1.3, 1.52, 1.56], down = clamp(q.lie);
  let up = get("hips");
  f.tail.forEach((j, i) => {
    const swing = q.tail * (1.15 - i * 0.04) * (1 - down * 0.8) + Math.sin(t * 1.1 - i * 0.6) * 0.03;
    const out = mix(run * [0.75, 0.8, 0.7, 0.6, 0.5][i]! + Math.abs(q.tail) * 0.25 + Math.sin(q.step * 2 - i * 0.7) * 0.07 * run + q.rear * 0.1, lay[i]!, down);
    up = o[B.tail1! + i] = put(at(up, j), turn(swing, down * (0.25 + i * 0.22), -out), j);
  });
  return h;
}
