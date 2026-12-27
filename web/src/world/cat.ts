/** The cat: her bones, her body for each breed, and her coat. */
import { type Coat as Colours, coatOf, type Dress, type Look, lookOf } from "../game/looks";
import { type Animal, collar, type Eye, type Paint, painted, rgb } from "./body";
import { B, BONES, bonesOf, type Frame, hold, type Stance, stance, type Ways } from "./four";
import { orb, solid, tube } from "./gl";
import { at, clamp, dot, len, light, mix, mix3, noise, norm, smooth, sub, type V3 } from "./math";
import { ball, limb, type Lump, skin, type Spot } from "./sculpt";

const TAIL = 14;
/** A kitten: her body and legs are this much shorter, and her head this much bigger. */
const SMALL = 0.86, BIG = 1.24;

/** Her measurements, for a plain cat. The breed stretches them. */
export function catFrame(l: Look, small = 1): Frame {
  const g = (l.leg ?? 1) * small, long = (l.long ?? 1) * small;
  const y = (v: number) => v * g;
  const up = (v: number) => v + 32 * (g - 1);
  const x = (v: number) => v * long;
  return {
    hips: [x(-28), up(48), 0], spine: [x(-7), up(49), 0], chest: [x(12), up(49), 0],
    neck: [x(22), up(52), 0], head: [x(32), up(64) + (1 - small) * 14, 0], jaw: [x(38), up(64) + (1 - small) * 14, 0], ear: [x(32) + 0.5, up(77.5), 7],
    tail: [0, 1, 2, 3, 4].map((i) => [x(-39) - i * TAIL * (small < 1 ? 0.76 : 1), up(52) - i * 1.5, 0] as V3),
    arm: [x(19), up(43), 6.5], elbow: [x(12), y(27), 7], wrist: [x(16), y(9.5), 7], paw: [x(18), 3.4, 7],
    thigh: [x(-29), up(45), 6.5], knee: [x(-19), y(28), 8.5], hock: [x(-36), y(14.5), 7.5], toe: [x(-31), 3.4, 7.5],
  };
}

const bigger = (f: Frame, p: V3): V3 => [f.head[0] + (p[0] - f.head[0]) * BIG, f.head[1] + (p[1] - f.head[1]) * BIG, p[2] * BIG];

function lumps(f: Frame, l: Look, young: boolean): { body: Lump[]; head: Lump[]; eyeAt: V3; eyeR: number; nose: V3 } {
  const t = (l.thick ?? 1) * (young ? 1.06 : 1), w = l.girth ?? 1, fur = l.fur ?? 1;
  const out = (p: V3, z: number): V3 => [p[0], p[1], z];
  const [hx, hy] = f.hips, [sx, sy] = f.spine, [cx, cy] = f.chest;
  const plume = l.tail === "plume", thin = l.tail === "thin";
  const body: Lump[] = [
    limb("hips", [hx - 3, hy - 1, 2.5], [hx + 8, hy - 2, 1.5], 11.2 * w, 11.4 * w, { part: "back", melt: 8, comb: [-1, -0.25, 0] }),
    limb("spine", [sx - 8, sy - 3, 1], [sx + 10, sy - 3.5, 1], 11.8 * w, 12.4 * w, { part: "back", melt: 9, comb: [-1, -0.2, 0] }),
    limb("chest", [cx, cy - 4, 1], [cx + 8, cy - 5, 0.5], 12.8 * w, 11.6 * w, { part: "back", melt: 9, comb: [-1, -0.3, 0] }),
    limb("chest", [cx + 11, cy - 6, 0], [cx + 12, cy - 9, 0], 8.8 * w, 7.4 * w, { part: "bib", melt: 8, fur: 1.25, comb: [-0.25, -1, 0] }),
    limb("spine", [sx - 14, sy - 9, 0], [sx + 6, sy - 10, 0], 7.5 * w, 8 * w, { part: "belly", melt: 8, fur: 1.2, comb: [-0.8, -0.7, 0] }),
    // Shoulder blade and neck.
    limb("chest", [cx + 1, cy + 5, 4.5], [f.arm[0] + 1, f.arm[1] - 2, 6], 5, 7 * t, { part: "back", melt: 7, comb: [-0.6, -0.8, 0] }),
    limb("neck", [f.neck[0] - 5, f.neck[1] - 3, 0], [f.neck[0] + 4, f.neck[1] + 6, 0], 10.4 * w, 8.6, { part: "neck", melt: 8, fur: 1.1, comb: [-0.8, -0.6, 0] }),
    // Fore leg.
    limb("armL", [f.arm[0], f.arm[1], 5.5], out(f.elbow, 6.6), 6.6 * t, 4.8 * t, { part: "leg", melt: 5, comb: [-0.4, -1, 0] }),
    limb("foreL", out(f.elbow, 6.8), f.wrist, 4.5 * t, 3.3 * t, { part: "leg", fur: 0.55, melt: 3 }),
    limb("pawL", f.wrist, [f.paw[0] - 0.5, f.paw[1] + 0.6, f.paw[2]], 3.3 * t, 3.4 * t, { part: "paw", fur: 0.4, melt: 2.5 }),
    // Hind leg.
    limb("thighL", [f.thigh[0] - 2, f.thigh[1] - 1, 5.5], [f.knee[0] - 3, f.knee[1] + 3, 7.5], 10 * mix(1, w, 0.6), 6.6 * t, { part: "back", melt: 7, comb: [-0.7, -0.8, 0] }),
    limb("shinL", [f.knee[0] - 1.5, f.knee[1], 7.8], f.hock, 5.4 * t, 3 * t, { part: "leg", fur: 0.6, melt: 4 }),
    limb("hockL", [f.hock[0] - 0.5, f.hock[1], f.hock[2]], [f.toe[0] - 1, f.toe[1] + 1.4, f.toe[2]], 3 * t, 3 * t, { part: "leg", fur: 0.45, melt: 2.5 }),
  ];
  for (const [b, p] of [["tipL", f.paw], ["toeL", f.toe]] as const) {
    for (const [dx, dz, r] of [[2.2, -2.2, 2], [3.6, -0.75, 2.15], [3.6, 0.95, 2.15], [2.2, 2.3, 2]] as const) body.push(limb(b, [p[0] - 1, 2.9, p[2] + dz * 0.75 * t], [p[0] + dx, 2.25, p[2] + dz * t], 2.6 * t, r * t, { part: "paw", fur: 0.3, melt: 1.2 }));
  }
  f.tail.forEach((p, i) => {
    const q = f.tail[i + 1] ?? [p[0] - TAIL * (young ? 0.6 : 0.8), p[1] - 1.5, 0];
    const r = (k: number) => (thin ? mix(3.3, 1.3, k) : plume ? mix(4, 3, k) : mix(3.9, 2.7, k));
    body.push(limb(`tail${i + 1}`, [p[0] + (i ? 0 : 6), p[1], 0], q as V3, r(i / 5), r((i + 1) / 5), { part: "tail", melt: i ? 1.5 : 5, fur: plume ? 2.6 : thin ? 0.7 : 1.15, comb: [-1, -0.05, 0] }));
  });

  const [jx, jy] = f.head;
  const [hw, hh] = l.head ?? [1, 1];
  const c: V3 = [jx + 7, jy + 5.5, 0];
  const flat = (l.flat ?? 0) / 7;
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * (x > 5 ? 1 - flat * 0.34 : 1), c[1] + y * hh + (x > 5 ? flat * 1.8 : 0), z * hw];
  const nose = at(16 + flat * 2.6, -2.2, 0);
  const size = l.earSize ?? 1;
  const er = size < 1 ? 0.62 + size * 0.38 : size;
  const [e0, e1] = [f.ear, [f.ear[0] - 0.5, f.ear[1] + 8.6 * er + (size < 1 ? 2 : 0), f.ear[2] + 3.6 * mix(1, er, 0.5)] as V3];
  const face: V3 = norm([0.86, 0.12, 0.5]);
  const head: Lump[] = [
    limb("neck", [f.neck[0] - 1, f.neck[1] + 1, 0], [f.neck[0] + 6, f.neck[1] + 8, 0], 9.4 * mix(1, w, 0.5), 8.4, { part: "neck", melt: 6, fur: 1.1, comb: [-0.8, -0.6, 0] }),
    ball("head", at(-1.5, 0.3, 2.8), 10.5 * hw, { part: "skull", melt: 6, fur: 0.62, comb: [-1, 0.12, 0] }),
    ball("head", at(4, -3.4, 5.6), 6.9 * hw, { part: "cheek", melt: 5, fur: 0.9, comb: [-1, -0.35, 0.2] }),
    limb("head", at(5, 4.2, 2), at(12.6, 0.2, 0), 6, 3, { part: "bridge", melt: 4, fur: 0.25, comb: [-1, 0.5, 0] }),
    ball("head", at(12, -3.8, 2.3), 3.9, { part: "muzzle", melt: 2.6, fur: 0.28, comb: [-1, -0.4, 0.5] }),
    limb("jaw", at(4, -7, 0), at(11.6, -7, 0), 4.2, 2.6, { part: "chin", melt: 2.4, fur: 0.4, comb: [-1, -0.5, 0] }),
    // The hollow where each eye sits.
    ball("head", at(12.2, 2.5, 7.4), 2.7, { carve: true, melt: 3.4 }),
    // Ears.
    limb("earL", [e0[0], e0[1] - 2.6, e0[2]], e1, 7.4 * er, 0.9, { part: "ear", flat: 0.34, face, melt: 2.2, fur: 0.32, comb: [-0.2, 1, 0.2] }),
    limb("earL", [e0[0] + 2.6, e0[1] - 0.6, e0[2] + 1.5], [e1[0] + 2, e1[1] - 2.2, e1[2] + 0.9], 5.6 * er, 0.4, { carve: true, flat: 0.4, face, melt: 1 }),
  ];
  if (l.ruff) {
    body.push(limb("neck", [f.neck[0], f.neck[1] - 6, 0], [f.neck[0] + 3, f.neck[1] + 1, 0], 11.4 * w, 10 * w, { part: "ruff", melt: 6, fur: 1.7 * l.ruff, comb: [-0.35, -1, 0] }));
    head.push(ball("head", at(0, -5, 5.5), 6.4 * hw, { part: "cheek", melt: 5, fur: 1.5, comb: [-0.7, -0.8, 0.3] }));
  }
  for (const q of [...body, ...head]) if (q.fur > 0.5) q.fur *= mix(1, fur, q.part === "skull" ? 0.35 : 0.8);
  const eyeAt = at(8.4 - flat * 0.4, 2.3, 5.2), eyeR = 3.25 * mix(1, hw, 0.6) * (1 + flat * 0.12);
  if (!young) return { body, head, eyeAt, eyeR, nose };
  // Her whole head grows around the joint of her neck.
  const up = (p: V3): V3 => bigger(f, p);
  for (const q of head) {
    if (q.bone === "neck") continue;
    [q.a, q.b, q.ra, q.rb, q.melt] = [up(q.a), up(q.b), q.ra * BIG, q.rb * BIG, q.melt * BIG];
  }
  f.ear = up(f.ear);
  f.jaw = up(f.jaw);
  return { body, head, eyeAt: up(eyeAt), eyeR: eyeR * BIG * 1.05, nose: up(nose) };
}

/** Her coat: stripes, points or a white bib. */
function painter(f: Frame, c: Colours, d: Dress, eyeAt: V3, eyeR: number, nose: V3, young: boolean) {
  const G = young ? BIG : 1;
  const base = rgb(c.base), pale = rgb(c.light), dark = rgb(c.dark), under = rgb(c.under), paw = rgb(c.paw), ear = rgb(c.ear), inner = rgb(c.inner);
  const tint = rgb(c.tint ?? c.dark);
  const stripes = c.mark === "stripes", points = c.mark === "points";
  const socks = d.mark === "socks" || d.mark === "bib";
  const white: V3 = [0.98, 0.97, 0.95];
  const headY = f.head[1];
  return (s: Spot): Paint => {
    const [x, y, z] = s.p;
    const az = Math.abs(z);
    const n1 = noise(x * 0.11, y * 0.11, z * 0.11), n2 = noise(x * 0.35 + 9, y * 0.35, z * 0.35);
    const back = s.is("back") + s.is("bib") + s.is("belly") + s.is("neck") * 0.8 + s.is("ruff");
    const legs = s.is("leg"), pw = s.is("paw"), tail = s.is("tail"), chin = s.is("chin"), muz = s.is("muzzle"), er = s.is("ear");
    const onHead = s.is("skull") + s.is("cheek") + s.is("bridge") + muz + chin;
    const top = smooth(-0.2, 0.9, s.n[1]);
    let o = mix3(base, pale, clamp(0.04 + n1 * 0.16 + (1 - top) * 0.1));
    o = mix3(o, dark, clamp(top * 0.3 * back + 0.05 * n2));
    const low = clamp(s.is("belly") * 1.2 + s.is("bib") * 0.75 + s.is("ruff") * 0.6) * smooth(0.35, -0.55, s.n[1] - s.is("bib") * 0.5 - s.is("ruff") * 0.5);
    o = mix3(o, under, low);
    if (stripes) {
      // Bands down her sides, rings on legs and tail, lines on her forehead and cheeks, a dark line along her back.
      const wob = n1 * 5 + noise(x * 0.05, y * 0.16, 3) * 5;
      const band = Math.sin((x + wob + (y - f.hips[1]) * 0.22) * 0.62);
      let k = smooth(0.05, 0.75, band) * smooth(0.25, 0.6, back) * (1 - low) * smooth(f.hips[1] - 20, f.hips[1] - 4, y) * (0.72 + 0.28 * n2);
      k = Math.max(k, smooth(2.6, 1, az) * smooth(0.6, 0.95, s.n[1]) * smooth(0.3, 0.7, back));
      const ring = Math.sin(y * 0.85 + n1 * 3);
      k = Math.max(k, legs * smooth(0.25, 0.8, ring) * smooth(8, 14, y) * 0.85 * clamp(0.6 + s.n[2] * Math.sign(z) * 0.6));
      k = Math.max(k, tail * smooth(0, 0.6, Math.sin((x - f.tail[0]![0]) * 0.56 + 1)) * 0.95, tail * smooth(f.tail[4]![0] - 1, f.tail[4]![0] - 6, x));
      if (onHead > 0.4) {
        const hx = (x - f.head[0]) / G, hy = (y - headY) / G;
        const brow = smooth(9, 13, hy) * smooth(0.35, 0.9, Math.sin((az / G) * 1.75 + 0.9 + hx * 0.05));
        const cheek = smooth(8, 3, hx) * smooth(6, 9, az / G) * smooth(0.2, 0.8, Math.sin(hy * 1.15 - hx * 0.35)) * smooth(9, 4, hy);
        k = Math.max(k, brow * 0.85, cheek * 0.75);
      }
      o = mix3(o, tint, k * 0.95);
    }
    if (points) {
      const mask = smooth(f.head[0] + 9 * G, f.head[0] + 17 * G, x) * smooth(0.3, 0.6, onHead) * smooth(headY + 13 * G, headY + 7 * G, y);
      o = mix3(o, tint, clamp(Math.max(mask, er, tail * smooth(f.tail[0]![0] + 4, f.tail[1]![0], x), pw, legs * smooth(26, 10, y)) * 0.96));
    } else {
      o = mix3(o, ear, er * 0.9);
      o = mix3(o, under, clamp(chin * 1.1 + muz * 1.15 + s.is("cheek") * smooth(headY - 1, headY - 6, y) * 0.3) * 0.92);
      if (stripes) o = mix3(o, under, smooth(3.4, 1.8, Math.abs(len(sub([x, y, az], eyeAt)) - eyeR - 1.4)) * 0.3 * onHead);
    }
    if (!points && c.paw !== c.base) o = mix3(o, paw, clamp(pw + legs * smooth(12, 8, y)));
    if (socks) o = mix3(o, white, clamp(pw + legs * smooth(13, 9, y) + s.is("bib") * smooth(0.1, 0.5, s.n[0]) + s.is("ruff") * smooth(0.3, 0.7, s.n[0]) + (d.mark === "bib" ? 0 : 0)));
    let furry = 1, long = 1, shine = 1;
    // Inside the ears.
    if (er > 0.5 && s.n[0] > 0.35 && dot(s.n, norm([0.86, 0.12, 0.5 * Math.sign(z)])) > 0.45) {
      const k = er * smooth(0.45, 0.75, dot(s.n, norm([0.86, 0.12, 0.5 * Math.sign(z)])));
      o = mix3(o, inner, k * 0.9);
      furry = mix(1, 0.15, k);
      shine = 0.4;
    }
    // The dark rim of each eye, and the nose.
    const e = len(sub([x, y, az], eyeAt));
    const rim = smooth(eyeR + 1.15, eyeR + 0.25, e);
    o = mix3(o, [0.09, 0.07, 0.07], rim * 0.95);
    long *= mix(1, 0.12, smooth(eyeR + 3.4, eyeR + 0.8, e));
    if (rim > 0.5) furry = 0;
    const nn = len(sub([x, y, z], nose));
    long *= mix(1, 0.12, smooth(10, 3, nn));
    // Whisker spots.
    if (muz > 0.5 && Math.sin(y * 3.1) * Math.sin(x * 3.1) > 0.7) o = mix3(o, dark, 0.35);
    return { c: o, furry, long, shine };
  };
}

export function makeCat(d: Dress, young: boolean): Animal {
  const l = lookOf("cat", d.breed), c = coatOf("cat", d.breed, d.colour);
  const f = catFrame(l, young ? SMALL : 1);
  const { body, head, eyeAt, eyeR, nose } = lumps(f, l, young);
  const paint = painter(f, c, d, eyeAt, eyeR, nose, young);
  const fur = l.fur ?? 1;
  const look = { layers: Math.round(clamp(9 + fur * 4, 9, 18)), length: 3.1, lay: clamp(0.86 - fur * 0.08, 0.6, 0.9), droop: fur > 1.2 ? 0.5 : 0.12, dense: fur > 1.2 ? 1.5 : 1.75, curl: 0 };
  const coats = [
    { coat: painted(skin(body, BONES, 2, 4), paint), look },
    { coat: painted(skin(head, BONES, 1.1, 2.4), paint), look: { ...look, dense: 2.1 } },
  ];
  const s = solid();
  const nc = rgb(c.nose);
  // Nose leather: a small soft triangle, with the line of her mouth under it.
  orb(s, [nose[0], nose[1] + 0.5, 0], [1.35, 1.15, 1.9], nc, 0.75, B.head!, 1, 10);
  orb(s, [nose[0] - 0.1, nose[1] - 0.5, 0], [1.2, 1.1, 1.05], nc, 0.75, B.head!, 1, 8);
  const md = mix3(nc, [0.08, 0.05, 0.05], 0.6);
  tube(s, [[nose[0] - 0.3, nose[1] - 1.2, 0], [nose[0] - 0.9, nose[1] - 2.8, 0]], [0.28, 0.24], md, 0.2, B.head!, 6);
  for (const q of [1, -1]) {
    tube(s, [[nose[0] - 0.9, nose[1] - 2.8, 0], [nose[0] - 1.6, nose[1] - 3.7, 1.5 * q], [nose[0] - 3.2, nose[1] - 3.7, 3.5 * q], [nose[0] - 5, nose[1] - 2.9, 5 * q]], [0.24, 0.27, 0.24, 0.05], md, 0.2, B.head!, 6);
    for (let i = 0; i < 5; i++) {
      const y0 = nose[1] - 1.6 + (i % 3) * 0.9, x0 = nose[0] - 2.2 - (i % 2) * 1.2;
      const up = (i - 2) * 0.16 + 0.05;
      const o: V3 = [x0, y0, 4.6 * q];
      const line = [0, 0.35, 0.7, 1].map((k) => [o[0] - k * k * 7 + k * 3, o[1] + Math.sin(up) * k * 17 - k * k * 2.5, o[2] + k * 15 * q] as V3);
      tube(s, line, [0.17, 0.15, 0.11, 0.04], [0.97, 0.96, 0.94], 0.5, B.head!, 5);
    }
  }
  if (young) {
    // Nose, mouth and whiskers grow with the head, around the tip of her nose.
    for (let i = 0; i < s.pos.length; i++) s.pos[i] = nose[i % 3]! + (s.pos[i]! - nose[i % 3]!) * 1.14;
  }
  if (d.wear) collar(s, [f.neck[0] + 3.5, f.neck[1] + 4, 0], -0.62, 10.6 + fur * 0.8, 10.4 + fur * 0.8, d.wear, B.neck!);
  const eyeC = light(d.eye ?? c.eye);
  const e: Eye = {
    bone: B.head!, p: eyeAt, r: eyeR, out: 0.36, up: 0.03, iris: mix3(eyeC, [0.05, 0.05, 0.01], 0.42), iris2: mix3(eyeC, [0.6, 0.5, 0.1], 0.22), pupil: [0.36, 0.62, 0.93],
    top: 0.66, low: 0.56, lid: mix3(rgb(c.mark === "points" ? c.tint! : c.base), [0.1, 0.08, 0.08], 0.28), rim: [0.05, 0.04, 0.04],
  };
  const eyes = [e, { ...e, p: [eyeAt[0], eyeAt[1], -eyeAt[2]] as V3, out: -e.out }];
  const size = (l.size ?? 1) * (young ? 0.74 : 1);
  const ways = young ? kittenWays(f) : CAT;
  return { coats, solids: [{ s }], eyes, size, pose: (p, t) => hold(f, ways, p, t, size, 56) };
}

/** How a cat holds herself. */
export const CAT: Ways = {
  stand: stance({ tail: [0.35, 0.1, -0.25, -0.35, -0.3], neck: 0.04 }),
  sit: stance({ x: 9, y: -32, rump: 0.86, chest: 0.66, neck: 0.16, head: 0, tail: [-0.62, 0, 0.12, 0.12, 0.05], curl: 0.5, feet: [[1, 0], [0, 0], [16, 0], [16, 0]], heel: [1, 1], splay: 1.2 }),
  lie: stance({ x: 0, y: -31, rump: -0.02, chest: 0.05, neck: 0.12, head: 0.02, tail: [-0.4, 0.05, 0.05, 0.03, 0], curl: 0.5, feet: [[27, -0.6], [24, -0.6], [15, 0], [14, 0]], heel: [1, 1], wrist: [-1.15, -1.15], splay: 3 }),
  rear: stance({ x: 6, y: -18, rump: 1.2, chest: 1.25, neck: 0.75, head: 0.15, tail: [-0.8, 0.1, 0.2, 0.2, 0.1], curl: 0.2, feet: [[4, 44], [1, 42], [10, 0], [9, 0]], wrist: [1.5, 1.5], heel: [0.75, 0.75], splay: 1 }),
  dip: stance({ x: -2, y: -6, rump: -0.06, chest: -0.3, neck: -1.15, head: -0.62, tail: [0.1, 0.05, -0.1, -0.1, 0], feet: [[4, 0], [2, 0], [0, 0], [0, 0]] }),
  step: [12, 7, 1],
  wave: [16, 34],
};

/** The same ways on a kitten's shorter legs, fitted to her breed so that she always meets the floor. */
function kittenWays(f: Frame): Ways {
  const drop = 48 - f.hips[1];
  const less = (s: Stance, y: number): Stance => ({ ...s, x: s.x * SMALL, y: s.y + y, feet: s.feet.map(([a, b]) => [a * SMALL, b * SMALL] as [number, number]) });
  const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const reach = f.wrist[1] + (far(f.arm, f.elbow) + far(f.elbow, f.wrist)) * 0.98;
  // Her back is only as steep as her fore legs are long.
  let sit = less(CAT.sit, drop);
  for (let a = CAT.sit.rump; a > 0.2; a -= 0.02) {
    sit = { ...sit, rump: a, chest: (a * CAT.sit.chest) / CAT.sit.rump };
    if (at(bonesOf(f, sit)[B.armL!]!, f.arm)[1] <= reach) break;
  }
  return { stand: CAT.stand, sit, lie: less(CAT.lie, drop), rear: less(CAT.rear, drop * 0.6), dip: less(CAT.dip, 1), step: [12 * SMALL, 7 * SMALL, 1], wave: [16 * SMALL, 34 * SMALL] };
}
