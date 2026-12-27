/** The tortoise: a carved shell with every plate and growth ring, scaly legs like columns, and a head that goes in and out. */
import type { Pose } from "../game/art";
import type { Dress } from "../game/looks";
import { TORTOISE } from "../game/tortoise";
import { type Animal, type Eye, type Paint, painted, rgb } from "./body";
import { glance, way, type Posed } from "./four";
import { lathe, orb, solid, type Solid, tube } from "./gl";
import { add, at, clamp, cross, dot, hash, len, light, type M4, mix, mix3, move, mul, noise, norm, smooth, sub, times, turn, type V3 } from "./math";
import { ball, limb, type Lump, skin, type Spot } from "./sculpt";

const BONES = ["shell", "neck1", "neck2", "head", "jaw", "armL", "foreL", "armR", "foreR", "thighL", "shinL", "thighR", "shinR", "tail"];
const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<string, number>;

interface Shape {
  /** Half length, half width, height of the dome, how boxy it is, how far the hind rim sweeps out. */
  a: number;
  b: number;
  h: number;
  box: number;
  flare: number;
  /** Which way her plates are marked. */
  marks: "bands" | "blot" | "spot" | "light";
}
const SHAPES: Record<string, Shape> = {
  "": { a: 37, b: 29, h: 30.5, box: 2.35, flare: 0.6, marks: "bands" },
  horsfield: { a: 33.5, b: 31.5, h: 25.5, box: 2.5, flare: 0.8, marks: "blot" },
  spur: { a: 38, b: 28.5, h: 33.5, box: 2.3, flare: 0.8, marks: "spot" },
  marginated: { a: 44.5, b: 28, h: 31, box: 2.4, flare: 6.5, marks: "light" },
};
const RIM = 11;

/** Her joints when she stands. */
interface Joints {
  neck1: V3;
  neck2: V3;
  head: V3;
  jaw: V3;
  arm: V3;
  elbow: V3;
  hand: V3;
  hip: V3;
  knee: V3;
  foot: V3;
  tail: V3;
}
function joints(s: Shape): Joints {
  const { a, b } = s;
  return {
    neck1: [a - 17, 16.5, 0], neck2: [a - 5, 18.5, 0], head: [a + 4, 22.5, 0], jaw: [a + 7, 20.6, 0],
    arm: [a - 14, 15.5, b * 0.52], elbow: [a - 9.5, 10.5, b * 0.76], hand: [a - 6, 2.6, b * 0.74],
    hip: [-a + 15, 15.5, b * 0.5], knee: [-a + 14.5, 10, b * 0.68], foot: [-a + 11, 2.6, b * 0.7],
    tail: [-a + 5, 12, 0],
  };
}

/** One plate of her shell: its middle, how strongly it pushes its neighbours away, what sort it is. */
interface Plate {
  p: V3;
  w: number;
  kind: "top" | "side" | "rim";
  /** How far its middle is from its edge. */
  size: number;
}

/** The smooth dome. `q` goes round her, 0 at the head; `v` is 0 on top and 1 at the rim. */
function dome(s: Shape, q: number, v: number): V3 {
  const f = Math.sin((v * Math.PI) / 2), c = Math.cos((v * Math.PI) / 2);
  const r = Math.pow(f, 2 / s.box), h = Math.pow(c, 2 / s.box);
  const cq = Math.cos(q), sq = Math.sin(q);
  // Slightly wider behind, highest just behind the middle.
  const wide = 1 - cq * 0.045;
  const low = smooth(0.72, 1, v);
  const back = Math.pow(Math.max(0, -cq), 3), front = Math.pow(Math.max(0, cq), 6);
  const out = low * (0.8 + back * s.flare + front * 0.6);
  const lift = low * (front * 4.5 + back * 1.2) + Math.pow(low, 2) * back * s.flare * 0.25;
  return [cq * (s.a * r + out) - (1 - r) * 2.5, RIM + s.h * h + lift, sq * (s.b * r * wide + out * 0.8)];
}

function plates(s: Shape): Plate[] {
  const o: Plate[] = [];
  const add1 = (q: number, v: number, w: number, kind: Plate["kind"]) => o.push({ p: dome(s, q, v), w, kind, size: 1 });
  for (const x of [-0.8, -0.42, 0, 0.42, 0.8]) add1(x < 0 ? Math.PI : 0, Math.abs(x), 30, "top");
  for (const side of [1, -1]) for (const x of [-0.72, -0.25, 0.24, 0.7]) {
    const q = Math.acos(clamp(x * 0.98, -1, 1)) * side;
    add1(q, 0.56 + Math.abs(x) * 0.1, 55, "side");
  }
  const n = 24;
  for (let i = 0; i < n; i++) add1(((i + 0.5) / n) * Math.PI * 2, 0.985, -14, "rim");
  o.forEach((a) => (a.size = Math.min(...o.filter((b) => b !== a).map((b) => border(a, b, a.p)))));
  return o;
}
/** How far x is from the seam between two plates. */
const border = (a: Plate, b: Plate, x: V3) => {
  const da = sub(x, a.p), db = sub(x, b.p);
  return (dot(db, db) - b.w - dot(da, da) + a.w) / (2 * len(sub(a.p, b.p)));
};

function push(s: Solid, p: V3, n: V3, c: V3, gloss: number, open: number) {
  s.pos.push(...p);
  s.nor.push(...n);
  s.col.push(clamp(c[0]), clamp(c[1]), clamp(c[2]), 1);
  s.how.push(gloss, open, 0, 0);
}

function shell(s: Solid, sh: Shape, d: Dress, young: boolean) {
  const c = TORTOISE[d.colour] ?? TORTOISE.honey!;
  const [pale, mid, dark] = c.shell.map(rgb) as [V3, V3, V3];
  const ink = rgb(c.plate), rim = rgb(c.rim);
  // Some colours have pale marks on a dark ground.
  const night = ink[0] > mid[0];
  const strong = (d.mark === "bold" ? 1.25 : d.mark === "soft" ? 0.45 : 0.9) * (young ? 0.85 : 1);
  const list = plates(sh);
  const Q = 200, V = 72;
  const base: V3[] = [], paint: V3[] = [], high: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i < Q; i++) {
    const q = (i / Q) * Math.PI * 2, v = Math.max(0.004, Math.pow(j / V, 0.94));
    const p = dome(sh, q, v);
    let best = list[0]!, top = -1e9;
    for (const a of list) {
      const e = sub(p, a.p), k = a.w - dot(e, e);
      if (k > top) {
        top = k;
        best = a;
      }
    }
    let e = 1e9;
    for (const b of list) if (b !== best) e = Math.min(e, border(best, b, p));
    // 0 in the middle of the plate, 1 at its seam.
    const k = 1 - clamp(e / best.size), off = sub(p, best.p);
    const wob = noise(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35);
    const rings = best.kind === "rim" ? 2.5 : young ? 3 : 4.5;
    const ring = Math.sin(k * rings * Math.PI * 2 + wob * 0.8);
    const worn = smooth(0.16, 0.34, k) * smooth(0.4, 1.6, e);
    const swell = best.kind === "rim" ? 0.5 : c.star ? 2.6 : 1.25;
    high.push(-0.95 * smooth(1.5, 0, e) + swell * (1 - k * k) + ring * 0.24 * worn + noise(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9) * 0.08);
    const n1 = noise(p[0] * 0.13 + 3, p[1] * 0.13, p[2] * 0.13);
    let o = mix3(mix3(mid, pale, 0.45 + n1 * 0.25), mid, k * 0.4);
    if (best.kind === "rim") o = mix3(o, rim, 0.6);
    const ang = Math.atan2(best.kind === "side" || best.kind === "rim" ? off[0] : off[2], best.kind === "top" ? off[0] : -off[1]);
    if (c.star) {
      // Pale rays from the middle of every plate.
      const rays = best.kind === "rim" ? 5 : 9;
      const ray = smooth(0.35, 0.8, Math.cos(ang * rays + wob * 0.7) + (1 - k) * 0.5 - 0.1);
      o = mix3(mix3(mid, dark, 0.45), rim, Math.max(ray * smooth(0.12, 0.24, k), smooth(0.26, 0.2, k)));
    } else {
      const ground = night ? mix3(mid, dark, 0.35 + n1 * 0.2) : o;
      const bit = night ? mix3(ink, rim, 0.3) : ink;
      let m = 0;
      const ragged = k + wob * 0.12;
      const forward = clamp(off[0] / best.size, -1.4, 1.4);
      if (sh.marks === "bands") {
        m = best.kind === "rim" ? smooth(0.1, 0.35, forward + wob * 0.2 - (off[1] / best.size) * 0.3) : Math.max(smooth(0.42, 0.62, ragged) * smooth(-0.1, 0.55, forward), smooth(0.27, 0.17, ragged) * 0.85, smooth(0.7, 0.86, ragged) * 0.55);
      } else if (sh.marks === "blot") {
        m = best.kind === "rim" ? smooth(0.65, 0.4, ragged) : smooth(0.62, 0.4, ragged + Math.cos(ang * 5 + 1) * 0.07) * 0.95;
      } else if (sh.marks === "spot") {
        m = best.kind === "rim" ? smooth(0.05, 0.4, forward + wob * 0.3) : Math.max(smooth(0.25, 0.16, ragged), smooth(0.66, 0.84, ragged) * 0.9, smooth(0.5, 0.66, ragged) * smooth(0.2, 0.7, Math.cos(ang * 6 + wob)) * 0.6);
      } else {
        // Pale middles, black towards the seams; dark wedges along the rim.
        m = best.kind === "rim" ? smooth(-0.1, 0.3, forward * 0.9 - (off[1] / best.size) * 0.5 + wob * 0.2) : smooth(0.3, 0.55, ragged);
      }
      if (night) m = sh.marks === "light" || sh.marks === "bands" ? 1 - clamp(m) : 1 - Math.max(smooth(0.75, 0.5, m), 0) * 1;
      o = mix3(ground, bit, clamp(m * strong * (night ? 0.8 : 1)));
    }
    o = mul(o, 1 + ring * 0.12 * worn + n1 * 0.06);
    o = mix3(o, mul(dark, 0.45), smooth(1.35, 0.1, e) * 0.85);
    base.push(p);
    paint.push(o);
  }
  // Normals come from the carved surface, so every ring catches the light.
  const id = (j: number, i: number) => clamp(j, 0, V) * Q + ((i + Q) % Q);
  const flat = base.map((_, u) => {
    const j = Math.floor(u / Q), i = u % Q;
    if (j === 0) return [0, 1, 0] as V3;
    return norm(cross(sub(base[id(j, i + 1)]!, base[id(j, i - 1)]!), sub(base[id(j + 1, i)]!, base[id(j - 1, i)]!)));
  });
  const pos = base.map((p, u) => add(p, mul(flat[u]!, high[u]!)));
  pos.forEach((p, u) => {
    const j = Math.floor(u / Q), i = u % Q;
    const n = j === 0 ? flat[u]! : norm(cross(sub(pos[id(j, i + 1)]!, pos[id(j, i - 1)]!), sub(pos[id(j + 1, i)]!, pos[id(j - 1, i)]!)));
    push(s, p, n, paint[u]!, 0.32, smooth(-1, 0.4, high[u]!) * 0.35 + 0.65);
  });
  for (let j = 0; j < V; j++) for (let i = 0; i < Q; i++) {
    const a = id(j, i), b = id(j, i + 1), e = id(j + 1, i), g = id(j + 1, i + 1);
    s.tris.push(a, g, e, a, b, g);
  }
  // Under the rim: a pale lip, then dark hollow where her legs come out.
  const under = [0, 1, 2, 3].map((r) => Array.from({ length: Q / 2 }, (_, i): V3 => {
    const p = pos[id(V, i * 2)]!;
    const k = [1, 0.985, 0.9, 0.8][r]!, y = [0, -0.9, 0.4, 5][r]!;
    return [p[0] * k, p[1] + y, p[2] * k];
  }));
  lathe(s, under, (r) => (r < 2 ? mix3(rim, mid, 0.4) : mul(dark, 0.5)), 0.2, 0, 0.7);
  // Plastron: flat, joined to the shell between her legs.
  const P = 64;
  const plan = (k: number, y: number): V3[] => Array.from({ length: P }, (_, i) => {
    const q = (i / P) * Math.PI * 2, cq = Math.cos(q), sq = Math.sin(q);
    const x = Math.sign(cq) * Math.pow(Math.abs(cq), 0.8) * (sh.a - 5) * k;
    const mid2 = smooth(0.5, 0.18, Math.abs(x) / sh.a);
    return [x, y + mid2 * Math.abs(sq) * 1.5, -Math.sign(sq) * Math.pow(Math.abs(sq), 0.7) * mix(sh.b * 0.52, sh.b * 0.93, mid2) * k];
  });
  const belly = mix3(pale, rim, 0.5);
  lathe(s, [plan(0.02, 5.6), plan(0.5, 5.6), plan(0.93, 5.7), plan(1, 6.6), plan(1, 9.5), plan(0.96, 13)], (r, i) => mix3(belly, mul(ink, 0.8), (r < 3 ? 0.45 : 0.12) * smooth(0.2, 0.6, noise(i * 0.3, r, 2) + 0.4)), 0.3, 0, 0.75);
}

function lumps(j: Joints, sh: Shape, young: boolean): { body: Lump[]; head: Lump[] } {
  const big = young ? 1.22 : 1;
  const t = young ? 1.05 : 1;
  const { a, b } = sh;
  const N1 = j.neck1, N2 = j.neck2, H = j.head;
  const p = (x: number, y: number, z: number): V3 => [H[0] + x * big, H[1] + y * big, z * big];
  const body: Lump[] = [
    limb("shell", [-a * 0.5, 15, 0], [a * 0.42, 15, 0], 9.5, 9.5, { part: "in", melt: 5 }),
    limb("shell", [-a * 0.45, 16, b * 0.32], [a * 0.4, 16, b * 0.34], 7.5, 7.5, { part: "in", melt: 6 }),
    // Front legs: broad, flat, covered in big scales; elbows out.
    limb("armL", j.arm, j.elbow, 6.6 * t, 5.9 * t, { part: "arm", melt: 3 }),
    limb("foreL", j.elbow, [j.hand[0], j.hand[1] + 1.6, j.hand[2]], 5.8 * t, 4.5 * t, { part: "fore", melt: 2.4, flat: 0.86, face: [1, 0, 0] }),
    limb("foreL", [j.hand[0] + 1, 2.5, j.hand[2] - 1.6], [j.hand[0] + 1, 2.5, j.hand[2] + 1.6], 2.9 * t, 2.9 * t, { part: "fore", melt: 2 }),
    // Hind legs: round columns.
    limb("thighL", j.hip, j.knee, 7.4 * t, 6.5 * t, { part: "arm", melt: 3 }),
    limb("shinL", j.knee, [j.foot[0], j.foot[1] + 1.4, j.foot[2]], 6.2 * t, 4.8 * t, { part: "fore", melt: 2.6 }),
    ball("shinL", [j.foot[0] + 0.8, 3, j.foot[2]], 3.7 * t, { part: "fore", melt: 2 }),
    limb("tail", [j.tail[0] + 5, j.tail[1] + 1, 0], [j.tail[0] - 3, j.tail[1] - 2, 0], 4.2, 2.6, { part: "tail", melt: 3 }),
    limb("tail", [j.tail[0] - 3, j.tail[1] - 2, 0], [j.tail[0] - 9, j.tail[1] - 6, 0], 2.6, 0.9, { part: "tail", melt: 1.5 }),
  ];
  const r = 4.7 * (young ? 1.12 : 1);
  const head: Lump[] = [
    limb("neck1", [N1[0] - 3, N1[1], 0], N2, r * 1.42, r * 1.16, { part: "neck", melt: 2 }),
    limb("neck2", N2, [H[0] + 0.5, H[1] - 0.6, 0], r * 1.12, r * 0.94, { part: "neck", melt: 2 }),
    // Loose skin in folds.
    ...[0.12, 0.38, 0.62, 0.86].map((k, i) => ball(k < 0.5 ? "neck1" : "neck2", mix3(mix3(N1, N2, clamp(k * 2)), H, clamp(k * 2 - 1)), r * mix(1.42, 1.05, k) + (i % 2 ? 0.1 : 0.35), { part: "neck", melt: 0.8 })),
    ball("head", p(3.2, 1.1, 0.9), 4.6 * big, { part: "skull", melt: 2.5 }),
    limb("head", p(4.6, 0.9, 2), p(8.6, 0.8, 0.9), 3.7 * big, 2.7 * big, { part: "skull", melt: 2 }),
    ball("head", p(4.2, -1, 3), 2.9 * big, { part: "skull", melt: 2 }),
    // The horny beak, hooked at the tip.
    limb("head", p(8.6, 0.4, 0), p(10.9, -0.7, 0), 2.7 * big, 1.6 * big, { part: "beak", melt: 1.4 }),
    ball("head", p(11.5, -1.5, 0), 0.95 * big, { part: "beak", melt: 1 }),
    limb("jaw", p(3.4, -2.6, 1), p(9.4, -2.7, 0), 2.4 * big, 1.6 * big, { part: "chin", melt: 0.9 }),
    ball("head", p(7, 1.7, 4.5), 1.15 * big, { carve: true, melt: 1.6 }),
    ball("head", p(6.8, 3.2, 3), 1.15 * big, { part: "skull", melt: 1.4 }),
  ];
  return { body, head };
}

/** Skin of small scales: a pale round in each, dark between them. */
function scaly(p: V3, size: number): { edge: number; own: number } {
  const q = mul(p, 1 / size);
  let d1 = 9, d2 = 9, own = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const X = Math.floor(q[0]) + i, Y = Math.floor(q[1]) + j, Z = Math.floor(q[2]) + k;
    const d = len(sub(q, [X + hash(X, Y, Z), Y + hash(X + 9, Y, Z), Z + hash(X, Y + 9, Z)]));
    if (d < d1) {
      d2 = d1;
      d1 = d;
      own = hash(X, Y, Z + 31);
    } else if (d < d2) d2 = d;
  }
  return { edge: d2 - d1, own };
}

/** Turns bone a-b so that it runs from A to B. */
function aim(a: V3, b: V3, A: V3, C: V3): M4 {
  const u = norm(sub(b, a)), v = norm(sub(C, A)), x = cross(u, v), c = dot(u, v), k = 1 / Math.max(0.05, 1 + c);
  const r = new Float32Array([
    c + x[0] * x[0] * k, x[2] + x[0] * x[1] * k, -x[1] + x[0] * x[2] * k, 0,
    -x[2] + x[0] * x[1] * k, c + x[1] * x[1] * k, x[0] + x[1] * x[2] * k, 0,
    x[1] + x[0] * x[2] * k, -x[0] + x[1] * x[2] * k, c + x[2] * x[2] * k, 0,
    0, 0, 0, 1,
  ]);
  return times(times(move(...A), r), move(-a[0], -a[1], -a[2]));
}
/** The middle joint of a leg from s to e, sticking out towards `pole`. */
function crook(s: V3, e: V3, la: number, lb: number, pole: V3): V3 {
  const d = sub(e, s), l = clamp(len(d), Math.abs(la - lb) + 0.2, la + lb - 0.05), u = norm(d);
  const m = (la * la + l * l - lb * lb) / (2 * l), h = Math.sqrt(Math.max(0, la * la - m * m));
  const side = norm(sub(pole, mul(u, dot(pole, u))));
  return add(s, add(mul(u, m), mul(side, h)));
}
const put = (p: V3, r: M4, j: V3) => times(times(move(...p), r), move(-j[0], -j[1], -j[2]));

function pose(j: Joints, sh: Shape, q: Pose, t: number, size: number, big: number): Posed {
  const out = clamp(1 - q.fluff * 1.15 - q.lie * 0.34 - (q.roll > 0.01 && q.roll < 0.99 ? 1 : 0));
  const tuck = smooth(0.62, 0.12, out);
  const low = clamp(Math.max(q.lie, q.fluff * 1.3)), up = clamp(q.rear);
  const o: M4[] = [];
  const run = clamp(q.run) * (1 - low), ph = q.step / (Math.PI * 2);
  const breath = Math.sin(t * 1.1);
  // Rocks a little from side to side with each slow step.
  const roll = Math.sin(q.step + 0.6) * 0.035 * run;
  const hind: V3 = [-sh.a * 0.6, 8, 0];
  const body = times(move(0, -low * 5.4 + breath * 0.12 - q.squash * 0.25 + Math.sin(q.step * 2) * 0.35 * run, 0), put(hind, turn(roll, Math.sin(q.step) * 0.03 * run, up * 0.34 - clamp(q.dip) * 0.05 * (1 - up)), hind));
  o[0] = body;
  // One foot at a time: hind, fore on the same side, then the other two.
  const step = (w: number): [number, number] => {
    const p = (((ph + w) % 1) + 1) % 1, duty = 0.76;
    if (p < duty) return [mix(6, -6, p / duty) * run, 0];
    const k = (p - duty) / (1 - duty);
    return [mix(-6, 6, k * k * (3 - 2 * k)) * run, Math.sin(k * Math.PI) * 4.6 * run];
  };
  for (const side of [1, -1]) {
    const L = side > 0 ? "L" : "R";
    const F = (v: V3): V3 => [v[0], v[1], v[2] * side];
    // Fore leg. Tucked in, the forearms close the door in front of her face.
    {
      const s = at(body, F(add(j.arm, mul([-3, 0, -1], tuck))));
      const [dx, dy] = step(side > 0 ? 0.25 : 0.75);
      const wave = side < 0 ? clamp(q.foot, 0, 1.2) : 0;
      const stand: V3 = [j.hand[0] + dx + up * 2 + wave * 8, j.hand[1] + 0.7 + dy + up * 6 + wave * 12, j.hand[2] + low * 2];
      const shut = at(body, F([j.hand[0] - 1.5, 9.5, 4.8]));
      const e = mix3(F(stand), shut, tuck);
      const m = crook(s, e, len(sub(j.elbow, j.arm)), len(sub(j.hand, j.elbow)), mix3([0.1, 0.35, 1 * side], [0.5, -0.2, 1 * side], tuck));
      o[B[`arm${L}`]!] = aim(F(j.arm), F(j.elbow), s, m);
      o[B[`fore${L}`]!] = aim(F(j.elbow), F(j.hand), m, e);
    }
    {
      const s = at(body, F(add(j.hip, mul([4, 0, -1], tuck))));
      const [dx, dy] = step(side > 0 ? 0 : 0.5);
      const stand: V3 = [j.foot[0] + dx - up * 1, j.foot[1] + 0.7 + dy, j.foot[2] + low * 2];
      const e = mix3(F(stand), at(body, F([j.foot[0] + 4.5, 11, j.foot[2] - 5])), tuck);
      const m = crook(s, e, len(sub(j.knee, j.hip)), len(sub(j.foot, j.knee)), [0.7, 0.2, 0.9 * side]);
      o[B[`thigh${L}`]!] = aim(F(j.hip), F(j.knee), s, m);
      o[B[`shin${L}`]!] = aim(F(j.knee), F(j.foot), m, e);
    }
  }
  // Neck and head: out to look, down to eat, straight back into the shell.
  const dip = clamp(q.dip) * out, nod = Math.sin(q.step * 2 + 0.5) * 0.04 * run;
  const far = clamp(q.hx / 14, -0.5, 1.2) * out;
  const pitch1 = -dip * 0.39 + (-q.hy * 0.016 + up * 0.15) * out + nod + breath * 0.012;
  const pitch2 = -dip * 0.76 + (-q.hy * 0.02 - q.head * 0.35 + up * 0.2 + far * 0.1) * out;
  const back = (1 - out) * (13 + 10 * big);
  const n1 = (o[B.neck1!] = put(at(body, [j.neck1[0] - back * 0.75, j.neck1[1], 0]), turn(0, 0, pitch1 + up * 0.34), j.neck1));
  const m2 = add(at(n1, j.neck2), [far * 3 - (1 - out) * 5, -far * 0.3, 0]);
  const n2 = (o[B.neck2!] = put(m2, turn(0, 0, pitch2 + up * 0.3), j.neck2));
  const look = times(turn(0, -glance(q) * out, 0), turn(0, 0, -dip * 0.5 - q.head * 0.85 * out + up * 0.25 - (1 - out) * 0.1));
  const h = (o[B.head!] = put(add(at(n2, j.head), [far * 3.5 - (1 - out) * 4, 0, 0]), look, j.head));
  o[B.jaw!] = put(at(h, j.jaw), times(look, turn(0, 0, -clamp(q.beak) * 0.42)), j.jaw);
  o[B.tail!] = put(at(body, add(j.tail, [(1 - out) * 5, 0, 0])), turn(0, q.tail * 0.8 + Math.sin(q.step) * 0.12 * run + tuck * 1.1, 0), j.tail);

  const high = 40;
  let place = times(move(q.x, -q.y, 0), turn(0, way(q), 0));
  if (q.roll > 0.01 && q.roll < 0.99) place = times(place, times(move(0, high * 0.5, 0), times(turn(q.roll * Math.PI * 2, 0, 0), move(0, -high * 0.5, 0))));
  if (q.lean) place = times(place, turn(0, 0, -q.lean * 0.3));
  place = times(place, new Float32Array([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, 0, 0, 0, 1]));
  return { bones: o, place, open: clamp(q.eye) * smooth(0, 0.3, out), puff: 0 };
}

export function makeTortoise(d: Dress, young: boolean): Animal {
  const full = SHAPES[d.breed] ?? SHAPES[""]!;
  // A hatchling is nearly round, with a big head.
  const sh: Shape = young ? { ...full, a: mix(full.a, 32, 0.75), b: mix(full.b, 30, 0.6), h: full.h * 0.94, flare: full.flare * 0.2 } : full;
  const j = joints(sh);
  const c = TORTOISE[d.colour] ?? TORTOISE.honey!;
  const [pale, mid, dark] = c.skin.map(rgb) as [V3, V3, V3];
  const { body, head } = lumps(j, sh, young);
  const big = young ? 1.22 : 1;
  const H = j.head;
  const p = (x: number, y: number, z: number): V3 => [H[0] + x * big, H[1] + y * big, z * big];
  const eyeAt = p(6.7, 1.75, 3), eyeR = 1.4 * big;
  const paint = (s: Spot): Paint => {
    const [x, y, z] = s.p, az = Math.abs(z);
    const fine = s.is("skull") + s.is("neck") + s.is("beak") + s.is("chin"), neck = s.is("neck"), beak = s.is("beak") + s.is("chin") * smooth(H[0] + 6, H[0] + 8, x);
    const q = scaly([x, y, z], neck > 0.5 ? 1.25 : fine > 0.5 ? 1.7 : 2.7);
    let o = mix3(mid, pale, 0.25 + q.own * 0.5);
    o = mix3(o, dark, smooth(0.22, 0.04, q.edge) * (neck > 0.5 ? 0.35 : 0.62));
    if (neck > 0.4) o = mix3(o, dark, smooth(0.3, 0.9, Math.sin(x * 2.1 + Math.sin(y * 0.8) * 1.2)) * 0.32 * neck);
    if (fine < 0.5) o = mix3(o, mix3(pale, rgb(c.rim), 0.4), smooth(0.25, 0.8, s.n[0]) * 0.3);
    o = mix3(o, mul(dark, 0.5), s.is("in"));
    o = mix3(o, mix3(mul(dark, 0.75), [0.3, 0.24, 0.16], 0.4), clamp(beak) * 0.6);
    o = mix3(o, dark, smooth(0, -0.9, s.n[1]) * 0.2);
    const e = len(sub([x, y, az], eyeAt));
    o = mix3(o, mul(dark, 0.6), smooth(eyeR + 1, eyeR + 0.2, e) * 0.8);
    return { c: o, furry: 0, shine: 0.35 + beak * 0.8 };
  };
  const look = { layers: 1, length: 0, lay: 1, droop: 0, dense: 1, curl: 0 };
  const coats = [
    { coat: painted(skin(body, BONES, 1.25, 2.2), paint), look },
    { coat: painted(skin(head, BONES, 0.72, 1.6), paint), look },
  ];
  const s = solid();
  shell(s, sh, d, young);
  const horn: V3 = mix3(mix3(pale, [0.9, 0.84, 0.72], 0.5), dark, 0.25);
  const claws = d.breed === "horsfield" ? 4 : 5;
  for (const q of [1, -1]) {
    const L = q > 0 ? "L" : "R";
    const nail = (bone: number, from: V3, dx: number, dz: number) => tube(s, [[from[0], from[1] - 0.2, (from[2]) * q], [from[0] + dx * 0.6, from[1] - 0.5, (from[2] + dz * 0.6) * q], [from[0] + dx, 0.35, (from[2] + dz) * q]], [1.05, 0.85, 0.2], horn, 0.55, bone, 7);
    for (let i = 0; i < claws; i++) {
      const k = i / (claws - 1) - 0.5;
      nail(B[`fore${L}`]!, [j.hand[0] + 2.9 - Math.abs(k) * 1.4, 2, j.hand[2] + k * 7], 2.9, k * 1.6);
    }
    for (let i = 0; i < 4; i++) {
      const k = i / 3 - 0.5;
      nail(B[`shin${L}`]!, [j.foot[0] + 3.6 - Math.abs(k) * 1.6, 2, j.foot[2] + k * 6.6], 2.2, k * 1.4);
    }
    // Big overlapping scales down the front of each fore leg.
    const down = sub(j.hand, j.elbow), u = norm(down), side = norm(cross(u, [1, 0, 0])), front = norm(cross(side, u));
    const face = dot(front, [1, 0, 0.35]) < 0 ? mul(front, -1) : front;
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) {
      const a = (i - 1.5 + (r % 2) * 0.5) * 0.52, k = (r + 0.2) / 5.4;
      const rad = mix(5.3, 4.5, k) * (young ? 1.05 : 1);
      const n = norm(add(mul(face, Math.cos(a)), mul(side, Math.sin(a))));
      const m = add(add(j.elbow, mul(down, k)), mul(n, rad - 0.15));
      const tone = mix3(mix3(pale, rgb(c.rim), 0.3), mid, hash(r, i) * 0.7);
      scale(s, [m[0], m[1], m[2] * q], [n[0], n[1], n[2] * q], [u[0], u[1], u[2] * q], 1.75 - k * 0.35, tone, B[`fore${L}`]!);
    }
    if (d.breed === "spur") {
      // The spur that names her, on the back of each thigh.
      const h = j.hip;
      tube(s, [[h[0] - 4.5, h[1] - 3.5, (h[2] + 3) * q], [h[0] - 8, h[1] - 5, (h[2] + 4.6) * q], [h[0] - 10.4, h[1] - 6.6, (h[2] + 5.4) * q]], [2, 1.3, 0.15], horn, 0.5, B[`thigh${L}`]!, 8);
    }
    orb(s, p(11, 0.6, 0.75 * q), [0.3, 0.32, 0.28], [0.08, 0.05, 0.04], 0.1, B.head!);
    tube(s, [p(12.1, -1.9, 0.1 * q), p(10.8, -1.75, 1.7 * q), p(8.4, -1.35, 3 * q), p(5.6, -1.7, 4.6 * q)], [0.18, 0.22, 0.2, 0.05], mul(dark, 0.4), 0.2, B.head!, 6);
  }
  orb(s, p(8, -2, 0), [2.2, 0.7, 1.4], [0.85, 0.5, 0.48], 0.6, B.jaw!, 0.8);
  const iris = light(d.eye ?? "#3a2214");
  const eye: Eye = { bone: B.head!, p: eyeAt, r: eyeR, out: 1, up: 0.04, iris, iris2: mix3(iris, [0.12, 0.06, 0.02], 0.4), pupil: [0.6, 0.6, 1], top: 0.72, low: 0.5, lid: mix3(mid, dark, 0.45), rim: [0.05, 0.04, 0.03] };
  const eyes = [eye, { ...eye, p: [eyeAt[0], eyeAt[1], -eyeAt[2]] as V3, out: -eye.out }];
  const size = young ? 0.72 : 1;
  return { coats, solids: [{ s }], eyes, size, pose: (q, t) => pose(j, sh, q, t, size, big) };
}

/** One raised scale, pointing down her leg. */
function scale(s: Solid, p: V3, n: V3, down: V3, r: number, col: V3, bone: number) {
  const d = norm(sub(down, mul(n, dot(down, n)))), w = norm(cross(n, d));
  const rings = [[1, -0.3], [0.86, 0.3], [0.45, 0.62], [0.02, 0.68]].map(([k, h]) => Array.from({ length: 9 }, (_, i): V3 => {
    const a = (i / 9) * Math.PI * 2, c = Math.cos(a);
    return add(p, add(add(mul(d, c * r * k! * (c > 0 ? 1.25 : 0.9)), mul(w, Math.sin(a) * r * k!)), mul(n, h! * (1 + c * 0.35))));
  }));
  lathe(s, rings, (ring) => mul(col, ring === 0 ? 0.55 : 1), 0.3, bone, 0.95);
}
