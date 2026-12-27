/** What the rabbit, the hamster and the guinea pig share: how small crouching animals move, their faces and their coats. */
import type { Pose } from "../game/art";
import type { Coat as Colours, Dress } from "../game/looks";
import { type Eye, type Paint, rgb } from "./body";
import { B, blend, BONES, bonesOf, glance, way, type Frame, type Posed, type Stance, stance } from "./four";
import { orb, type Solid, tube } from "./gl";
import { add, at, clamp, dot, len, type M4, mix, mix3, move, noise, norm, smooth, sub, times, turn, type V3 } from "./math";
import { ball, field, limb, type Lump, type Skin, type Spot } from "./sculpt";

export interface Crouch {
  sit: Stance;
  lie: Stance;
  rear: Stance;
  dip: Stance;
  /** Where the hands are when she is up, measured from the shoulder. */
  hands: V3;
  /** How much flatter, wider and longer she gets when she lies down. */
  melt: V3;
  /** Both hind feet at once. */
  hops: boolean;
  /** Length of a step and how high the feet go. */
  step: [number, number];
  wave: [number, number];
  /** Ears go back when she runs. */
  back: number;
}

const HEAD = ["head", "jaw", "earL", "earR"];

/** Turns "the heel comes up this many radians" into what the skeleton wants. */
export const heelUp = (f: Frame, up: number) => -up / (Math.PI * 0.985 - Math.atan2(f.hock[1] - f.toe[1], f.hock[0] - f.toe[0]));

type P2 = [number, number];

export function crouch(f: Frame, w: Crouch, p: Pose, t: number, size: number, height: number): Posed {
  const sit = clamp(p.sit), rear = clamp(p.rear), lie = clamp(p.lie), dip = clamp(p.dip);
  let s = blend(stance({}), w.dip, dip);
  s = blend(s, w.sit, sit);
  s = blend(s, w.rear, rear);
  s = blend(s, w.lie, lie);
  const o: Stance = { ...s, feet: s.feet.map((q) => [...q] as P2), tail: [...s.tail], wrist: [...s.wrist], heel: [...s.heel] };
  const run = clamp(p.run) * (1 - Math.max(sit, lie, rear));
  if (run > 0.01) {
    const on = smooth(0, 0.25, run), ph = p.step / (Math.PI * 2);
    const when = w.hops ? [0.1, 0.2, 0.56, 0.6] : [0.25, 0.75, 0, 0.5];
    const duty = w.hops ? 0.36 : 0.56;
    const reach = w.step[0] * mix(0.65, 1.2, run), lift = w.step[1] * mix(0.8, 1.3, run);
    when.forEach((g, i) => {
      const hind = i > 1, q = (((ph + g) % 1) + 1) % 1;
      const r = reach * (w.hops && hind ? 1.35 : 1);
      let x: number, y = 0, fold = 0, heel = 0;
      if (q < duty) {
        x = mix(r, -r, q / duty);
        heel = smooth(0.45, 1, q / duty) * (w.hops ? 1.15 : 0.5);
      } else {
        const u = (q - duty) / (1 - duty);
        x = mix(-r, r, u * u * (3 - 2 * u));
        y = Math.sin(u * Math.PI) * lift;
        fold = Math.sin(u * Math.PI);
        heel = (1 - smooth(0.1, 0.85, u)) * (w.hops ? 1.15 : 0.5);
      }
      o.feet[i] = [o.feet[i]![0] + x * on, o.feet[i]![1] + y * on];
      if (hind) {
        o.heel[i - 2] = o.heel[i - 2]! + heelUp(f, heel * on);
        // The heel lifts around the toes; the toes then need a little room.
        o.feet[i]![1] += heel * on * 0.8;
      } else o.wrist[i] = o.wrist[i]! + fold * 0.8 * on;
    });
    if (w.hops) {
      const pitch = Math.cos((ph - 0.68) * Math.PI * 2);
      o.y += (3.5 + Math.cos((ph - 0.8) * Math.PI * 2) * 2.5) * on;
      o.rump += pitch * 0.17 * on;
      o.chest += (pitch * 0.2 + 0.04) * on;
      o.neck += 0.12 * on;
    } else {
      o.y += (0.8 + Math.sin(ph * Math.PI * 4) * 0.5) * on;
      o.chest += Math.sin(ph * Math.PI * 4) * 0.02 * on;
    }
    o.ears += w.back * run;
  }
  const foot = clamp(p.foot);
  // A small animal needs both front feet to wash or to hold something, so she leans back a little.
  if (foot > 0.01) {
    o.rump += foot * 0.1 * (1 - rear);
    o.chest += foot * 0.16 * (1 - rear);
  }
  const breath = Math.sin(t * 3.4);
  o.y += breath * 0.12;
  o.chest += breath * 0.006;
  o.neck -= p.head * 0.3 + p.hy * 0.008;
  o.head -= p.head * 0.9 + p.hy * 0.01;
  o.look += glance(p);
  o.jaw += p.beak * 0.4;
  o.sway += p.tail;
  o.x += p.hx * 0.2;
  o.y -= p.squash * 0.5;
  let bones = bonesOf(f, o);
  if (rear > 0.01) {
    for (const i of [0, 1]) {
      const sh = at(bones[B[i ? "armR" : "armL"]!]!, i ? [f.arm[0], f.arm[1], -f.arm[2]] : f.arm);
      const lift = i ? foot * 5 : 0;
      o.feet[i] = [mix(o.feet[i]![0], sh[0] + w.hands[0] - f.paw[0], rear), mix(o.feet[i]![1], sh[1] + w.hands[1] + lift - f.paw[1], rear)];
      o.wrist[i] = mix(o.wrist[i]!, w.hands[2], rear);
    }
    bones = bonesOf(f, o);
  } else if (foot > 0.01) {
    o.feet[1] = [mix(o.feet[1]![0], w.wave[0], foot), mix(o.feet[1]![1], w.wave[1], Math.min(1.2, p.foot))];
    o.wrist[1] = mix(o.wrist[1]!, 0.5, foot);
    bones = bonesOf(f, o);
  }
  if (lie > 0.01) {
    // Resting, the soft body spreads over the floor; the head keeps its shape.
    const g: V3 = [mix(1, w.melt[0], lie), mix(1, w.melt[1], lie), mix(1, w.melt[2], lie)];
    const x0 = f.hips[0];
    const G = new Float32Array([g[0], 0, 0, 0, 0, g[1], 0, 0, 0, 0, g[2], 0, x0 * (1 - g[0]), 0, 0, 1]);
    const h = at(bones[B.head!]!, f.head), k = at(G, h);
    const T = move(k[0] - h[0], k[1] - h[1], 0);
    const keep = new Set(HEAD.map((n) => B[n]!));
    bones = bones.map((b, i) => times(keep.has(i) ? T : G, b));
  }
  const spin = p.roll > 0.01 && p.roll < 0.99 ? p.roll * Math.PI * 2 : 0;
  let place = times(move(p.x, -p.y, 0), turn(0, way(p), 0));
  if (spin) place = times(place, times(move(0, height * 0.45, 0), times(turn(spin, 0, 0), move(0, -height * 0.45, 0))));
  if (p.lean) place = times(place, turn(0, 0, -p.lean * 0.35));
  place = times(place, new Float32Array([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, 0, 0, 0, 1]) as M4);
  return { bones, place, open: clamp(p.eye), puff: clamp(p.fluff) };
}

/** Each eye has a bone of its own: shut, it is a low soft mound that fills its hollow, not a ball. */
const EYES = BONES.length;

/** The pair of eyes, from the left one. */
export const pair = (e: Eye): Eye[] => [{ ...e, bone: EYES }, { ...e, bone: EYES + 1, p: [e.p[0], e.p[1], -e.p[2]], out: -e.out }];

export function drowse(h: Posed, e: Eye, open: number): Posed {
  const shut = 1 - smooth(0, 0.5, open), wide = mix(1, 1.2, shut), low = mix(1, 0.85, shut) - wide;
  for (const [i, q] of [1, -1].entries()) {
    const x = Math.cos(e.out), z = Math.sin(e.out) * q, p: V3 = [e.p[0], e.p[1], e.p[2] * q];
    const flat = new Float32Array([wide + low * x * x, 0, low * x * z, 0, 0, wide, 0, 0, low * x * z, 0, wide + low * z * z, 0, 0, 0, 0, 1]) as M4;
    h.bones[EYES + i] = times(h.bones[B.head!]!, times(move(...p), times(flat, move(-p[0], -p[1], -p[2]))));
  }
  return h;
}

/** Pale whiskers, thick at the root. */
export function whiskers(s: Solid, from: V3, long: number, n: number, tint: V3, thick = 0.15) {
  for (const q of [1, -1]) for (let i = 0; i < n; i++) {
    const o: V3 = [from[0] - (i % 3) * 0.9, from[1] + ((i % 4) - 1.5) * 0.75, from[2] * q];
    const up = (i / (n - 1) - 0.45) * 0.9, l = long * (0.7 + ((i * 7) % 5) * 0.075);
    tube(s, [0, 0.35, 0.7, 1].map((k) => [o[0] - k * k * l * 0.45 + k * l * 0.12, o[1] + Math.sin(up) * k * l * 0.7 - k * k * l * 0.12, o[2] + k * l * 0.85 * q] as V3), [thick, thick * 0.85, thick * 0.6, thick * 0.2], tint, 0.4, B.head!, 5);
  }
}

/** The split nose and lip of an animal that gnaws, laid on the front of her face. `y` is its height, `w` half its width. */
export function gnawer(s: Solid, face: Lump[], y: number, w: number, tint: V3): V3 {
  const from = Math.max(...face.map((l) => Math.max(l.a[0] + l.ra, l.b[0] + l.rb))) + 2;
  const front = (h: number, z: number, out = 0): V3 => {
    let x = from;
    for (let i = 0; i < 40; i++) {
      const d = field(face, x, h, Math.abs(z));
      if (d < 0.05) break;
      x -= Math.max(0.05, d * 0.8);
    }
    return [x + out, h, z];
  };
  const dark = mix3(tint, [0.1, 0.04, 0.04], 0.68);
  const n = front(y, 0), under = front(y - w * 0.6, 0);
  const skin = mix3(tint, [0.75, 0.45, 0.42], 0.15);
  orb(s, [n[0] - w * 0.28, y + w * 0.1, 0], [w * 0.62, w * 0.55, w * 0.98], skin, 0.3, B.head!, 1, 14);
  orb(s, [under[0] - w * 0.12, y - w * 0.45, 0], [w * 0.45, w * 0.6, w * 0.5], skin, 0.3, B.head!, 1, 10);
  for (const q of [1, -1]) {
    const o = n[0] + w * 0.3;
    tube(s, [[o - w * 0.42, y + w * 0.3, w * 0.9 * q], [o - w * 0.12, y + w * 0.02, w * 0.55 * q], [o + w * 0.02, y - w * 0.28, w * 0.2 * q]], [w * 0.05, w * 0.13, w * 0.05], dark, 0.1, B.head!, 6);
    tube(s, [front(y - w * 2.1, 0, 0.12), front(y - w * 2.6, w * 0.7 * q, 0.12), front(y - w * 2.75, w * 1.5 * q, 0.1), front(y - w * 2.6, w * 2.1 * q, 0)], [w * 0.13, w * 0.14, w * 0.11, w * 0.03], dark, 0.1, B.head!, 6);
  }
  tube(s, [front(y - w * 0.9, 0, 0.15), front(y - w * 1.5, 0, 0.12), front(y - w * 2.1, 0, 0.12)], [w * 0.1, w * 0.12, w * 0.13], dark, 0.1, B.head!, 6);
  return n;
}

/** Bare little toes with claws. `at` is the middle of the foot; `spread` in radians. */
export function toes(s: Solid, bone: string, p: V3, n: number, long: number, r: number, tint: V3) {
  const claw = mix3(tint, [0.95, 0.9, 0.84], 0.55);
  for (const q of [1, -1]) for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.15, l = long * (1 - Math.abs(a) * 0.35);
    const c = Math.cos(a), z = Math.sin(a);
    const b = B[`${bone}${q > 0 ? "L" : "R"}`]!;
    const o: V3 = [p[0], p[1], p[2] + z * r * 2.1];
    const on = (k: number, y: number): V3 => [o[0] + c * l * k, y, (o[2] + z * l * k * 0.7) * q];
    tube(s, [on(-0.35, p[1]), on(0.35, p[1] + r * 0.25), on(0.8, r * 1.05), on(1, r * 0.95)], [r * 1.05, r, r * 0.95, r * 0.55], tint, 0.25, b, 8);
    tube(s, [on(0.95, r * 1.1), on(1.18, r * 0.9), on(1.36, r * 0.35)], [r * 0.42, r * 0.3, r * 0.05], claw, 0.5, b, 6);
  }
}

/** A leaf-shaped ear along a line, hollow on the side it faces. */
export function leaf(line: V3[], radii: number[], face: V3, thin: number, deep: number, fur = 0.3): Lump[] {
  const out: Lump[] = [];
  const pts = (off: number, grow: number, more: Partial<Lump>) => line.slice(1).forEach((q, i) => {
    const o: V3 = [face[0] * off, face[1] * off, face[2] * off];
    out.push(limb("earL", add(line[i]!, o), add(q, o), Math.max(0.3, radii[i]! * grow), Math.max(0.3, radii[i + 1]! * grow), { part: "ear", flat: thin, face, melt: 2, fur, ...more }));
  });
  pts(0, 1, {});
  pts(deep, 0.68, { carve: true, melt: 0.9 });
  return out;
}

/** Turns the face of an ear square to the line it hangs along. */
export function across(line: V3[], face: V3): V3 {
  const u = norm(sub(line[line.length - 1]!, line[0]!)), l = dot(u, face);
  return norm([face[0] - u[0] * l, face[1] - u[1] * l, face[2] - u[2] * l]);
}

/** The hollow around an eye, so that it sits in the head. */
export const socket = (p: V3, r: number): Lump => ball("head", p, r, { carve: true, melt: r * 1.1 });

export interface CoatPlan {
  c: Colours;
  d: Dress;
  eye: V3;
  eyeR: number;
  nose: V3;
  noseR: number;
  /** The way the hollow of the ear faces. */
  ear: V3;
  /** Under this height the belly is pale. */
  low: number;
  headY: number;
  /** How grizzled the coat is, 0 to 1. */
  grizzle: number;
  /** Markings of one kind of animal, laid over the rest. */
  marks: (s: Spot, o: V3, on: { body: number; head: number; low: number; x: number; y: number; az: number }) => V3;
  /** Bare ears, for the hamster and the guinea pig. */
  bareEar?: boolean;
  pinkFeet?: boolean;
  ring?: number;
}
export const SNOW: V3 = [0.98, 0.97, 0.95];

/** Bright sunlight turns ginger to yellow; this keeps it a red-brown. */
export const natural = (hex: string): V3 => {
  const c = rgb(hex), sat = Math.max(0, c[0] - c[2]) / (c[0] || 1);
  const g = 0.17 + clamp((c[1] / (c[0] || 1) - 0.6) * 1.5, 0, 0.16) * smooth(0.72, 0.85, c[0]) - 0.03 * smooth(0.75, 0.62, c[0]);
  return [c[0] * (1 - sat * 0.05), c[1] * (1 - sat * g), c[2] * (1 - sat * 0.06)];
};

/** Lays a coat on her: darker on the back, pale below, bare where she is bare. */
export function dye(k: CoatPlan) {
  const { c, d } = k;
  const base = natural(c.base), pale = natural(c.light), dark = natural(c.dark), under = rgb(c.under), ear = natural(c.ear), inner = rgb(c.inner), paw = rgb(c.paw);
  const all = d.mark === "all", socks = all || d.mark === "socks", bib = all || d.mark === "bib", blaze = all || d.mark === "blaze";
  return (s: Spot): Paint => {
    const [x, y, z] = s.p;
    const az = Math.abs(z);
    const onEar = s.is("ear"), feet = s.is("paw"), legs = s.is("leg");
    const head = s.is("skull") + s.is("cheek") + s.is("bridge") + s.is("muzzle") + s.is("chin");
    const body = clamp(1 - head - onEar - feet);
    const n1 = noise(x * 0.12, y * 0.12, z * 0.12), n2 = noise(x * 0.4 + 9, y * 0.4, z * 0.4);
    const top = smooth(-0.3, 0.9, s.n[1]);
    let o = mix3(base, pale, clamp(n1 * 0.14 + (1 - top) * 0.2));
    o = mix3(o, dark, clamp(top * 0.24 + 0.05 * n2) * clamp(body + head * 0.5));
    if (k.grizzle) {
      const g = noise(x * 2.1, y * 2.1, z * 2.1);
      o = mix3(o, g > 0.5 ? pale : dark, Math.abs(g - 0.5) * 0.7 * k.grizzle * clamp(body + head * 0.8));
    }
    const wob = (n1 - 0.5) * 5;
    const low = clamp(smooth(k.low + 4.5, k.low - 3.5, y + wob + s.n[1] * 4) * body + s.is("belly") * smooth(0.1, -0.5, s.n[1]));
    o = mix3(o, under, low * (1 - legs * 0.75));
    o = mix3(o, under, clamp(s.is("chin") * 1.1 + s.is("muzzle") * 0.75 + s.is("cheek") * smooth(k.headY - 2, k.headY - 7, y)) * 0.85);
    if (k.ring) {
      const e = len(sub([x, y, az], k.eye));
      o = mix3(o, under, smooth(k.eyeR + 3.2, k.eyeR + 1.6, e) * k.ring * head);
    }
    o = mix3(o, ear, onEar * 0.9);
    if (c.paw !== c.base && !k.pinkFeet) o = mix3(o, paw, clamp(feet * 1.2 + legs * 0.2));
    o = k.marks(s, o, { body, head, low, x, y, az });
    if (socks) o = mix3(o, SNOW, clamp(feet * 1.4 + legs * smooth(9, 6, y)));
    if (bib) o = mix3(o, SNOW, clamp(s.is("bib") * smooth(0.05, 0.4, s.n[0]) * 1.5 + s.is("belly") * smooth(0.1, -0.4, s.n[1])));
    if (blaze) o = mix3(o, SNOW, clamp(head * smooth(2.6 + smooth(k.eye[0], k.nose[0], x) * 3, 1.4 + smooth(k.eye[0], k.nose[0], x) * 3, az + wob * 0.15) * smooth(k.eye[0] - 7, k.eye[0] - 3, x)));
    let furry = 1, long = 1, shine = 1;
    const side: V3 = [k.ear[0], k.ear[1], k.ear[2] * (z < 0 ? -1 : 1)];
    if (onEar > 0.4) {
      const f = smooth(0.4, 0.8, s.n[0] * side[0] + s.n[1] * side[1] + s.n[2] * side[2]) * smooth(0.4, 0.8, onEar);
      o = mix3(o, inner, f * 0.9);
      furry = k.bareEar ? 0 : mix(1, 0.12, f);
      if (k.bareEar) o = mix3(o, inner, 0.35);
      shine = 0.35;
    }
    if (k.pinkFeet && feet > 0.45) {
      o = mix3(o, paw, smooth(0.45, 0.7, feet));
      furry = 0.1;
      shine = 0.4;
    }
    const e = len(sub([x, y, az], k.eye));
    const rim = smooth(k.eyeR + 0.9, k.eyeR + 0.2, e);
    o = mix3(o, [0.1, 0.07, 0.07], rim * 0.9);
    if (rim > 0.5) furry = 0;
    long *= mix(1, 0.15, smooth(k.eyeR + 3, k.eyeR + 0.6, e));
    const n = len(sub([x, y, z], k.nose));
    long *= mix(1, 0.2, smooth(k.noseR * 5, k.noseR * 1.4, n));
    return { c: o, furry, long, shine };
  };
}

/** Lets the fur grow out from the middle of each swirl, up into ridges where two of them meet. */
export function swirls(k: Skin, middles: V3[], wide: number) {
  for (let i = 0; i < k.n; i++) {
    const p: V3 = [k.pos[i * 3]!, k.pos[i * 3 + 1]!, Math.abs(k.pos[i * 3 + 2]!)];
    const side = k.pos[i * 3 + 2]! < 0 ? -1 : 1;
    let best = 1e9, next = 1e9, m = middles[0]!;
    for (const q of middles) {
      const d = len(sub(p, q));
      if (d < best) [next, best, m] = [best, d, q];
      else if (d < next) next = d;
    }
    const n: V3 = [k.nor[i * 3]!, k.nor[i * 3 + 1]!, k.nor[i * 3 + 2]! * side];
    const r = sub(p, m);
    const l = r[0] * n[0] + r[1] * n[1] + r[2] * n[2];
    const c: V3 = [r[0] - n[0] * l, r[1] - n[1] * l, r[2] - n[2] * l];
    const u = len(c) || 1;
    k.comb.set([c[0] / u, c[1] / u, (c[2] / u) * side], i * 3);
    k.fur[i]! *= mix(0.35, 1, smooth(0, wide * 0.4, best)) * mix(1.75, 1, smooth(0, 5, next - best));
  }
}

/** A lock of long hair along a line. */
export const lock = (bone: string, line: V3[], from: number, to: number, part: string, fur: number, lean: V3): Lump[] =>
  line.slice(1).map((q, i) => limb(bone, line[i]!, q, mix(from, to, i / (line.length - 1)), mix(from, to, (i + 1) / (line.length - 1)), { part, melt: 2.2, fur, comb: lean }));
