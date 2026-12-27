/** The budgie: barred head and wings, a clear face with throat spots, and her colours. */
import { type Dress } from "../game/looks";
import { PLUMAGE } from "../game/art";
import { type Animal, rgb } from "./body";
import { axis, makeBird, type Plume } from "./bird";
import { clamp, len, light, mix, mix3, noise, smooth, sub, type V3 } from "./math";

/** A little cap of feathers that falls to all sides from one point on her crown. */
const FRINGE: Plume[] = [];
for (const [n, long, y] of [[9, 0.76, 1.08], [7, 0.5, 1.12]] as const) for (let i = 0; i < n; i++) {
  const a = ((i + 0.3) / (n - 0.4)) * Math.PI;
  const c = Math.cos(a), s = Math.sin(a);
  FRINGE.push({ from: [0.12 + c * 0.05, y, s * 0.05], to: [0.12 + c * long * 1.05, y - 0.3 * long, s * long], face: [c * 0.25, 1, s * 0.25], wide: 0.15, curl: -0.3 });
}

export function makeBudgie(d: Dress, young: boolean): Animal {
  const c = PLUMAGE[d.colour] ?? PLUMAGE.green!;
  const show = d.breed === "show", pied = d.mark === "pied", clear = d.mark === "clear";
  const [pale, mid, deep] = c.body.map(rgb) as [V3, V3, V3];
  const face = rgb(c.face), shade = rgb(c.faceShade), cheek = rgb(c.cheek), spots = rgb(c.spots);
  const edge = clear ? mix3(rgb(c.edge), [1, 1, 0.96], 0.6) : rgb(c.edge);
  const bar = clear ? mix3(rgb(c.edge), rgb(c.bar), 0.3) : rgb(c.bar);
  const tail = rgb(c.tail), tailEdge = rgb(c.tailEdge);
  // Patches with no body colour.
  const patch = (p: V3) => (pied ? smooth(0.02, 0.14, noise(p[0] * 0.045 + 3.2, p[1] * 0.045 + 1.7, p[2] * 0.04 + 5) + 0.05) : 0);
  const eyes = young ? rgb(c.eye) : ([0.95, 0.93, 0.88] as V3);
  return makeBird({
    head: show ? 1.17 : 1, crown: show ? 1.25 : 1, cheek: show ? 1.1 : 1, bulk: show ? 1.12 : 0.98, size: 1,
    beak: show ? 0.54 : 0.6, hook: 0.9, beakWide: 1.15, beakAt: [show ? 0.92 : 0.91, -0.06], tuck: 0.2, jaw: 0.62, nape: show ? 1.02 : 0.9,
    beakCol: [rgb("#ecd29a"), rgb("#d9b46e"), rgb("#9c7a45")], cere: rgb(young ? "#d9a5b4" : "#b98a6c"),
    tail: { long: 96, wide: 5.4, step: 0.135, point: 0.62 },
    eye: { iris: light(young ? c.eye : "#d9d5cb"), iris2: light(young ? c.eye : "#d9d5cb"), pupil: young ? [0.8, 0.8, 1] : [0.57, 0.57, 1], lid: mix3(eyes, [0.62, 0.58, 0.56], 0.8), rim: [0.05, 0.04, 0.04] },
    eyeR: 4.4, ring: rgb("#8b8079"), feet: rgb(d.colour === "blue" || d.colour === "violet" ? "#a59aa6" : "#c39f98"), claw: rgb("#4b3f3d"), wear: d.wear,
    crest: d.breed === "crested" ? FRINGE : undefined,
    fur: { length: show ? 3.6 : 2.9 }, fine: show ? 1.36 : 1.24, headFur: show ? 1.25 : 0.8,
    paint: (s, h) => {
      const [x, y, z] = s.p, az = Math.abs(z), r = h.r;
      const n1 = noise(x * 0.13, y * 0.13, z * 0.13), n2 = noise(x * 0.4, y * 0.4, z * 0.4);
      let o = mix3(mid, pale, clamp(0.35 + n1 * 0.4 + n2 * 0.15 + smooth(0, 1, s.n[0]) * 0.2));
      o = mix3(o, deep, clamp(s.is("vent") * 0.25 + smooth(0.2, -0.9, s.n[1]) * 0.25));
      o = mix3(o, face, patch(s.p));
      // Bars run round from her face over the crown and down the back of her neck.
      const f: V3 = [h.head[0] + r * 1.05, h.head[1] - r * 0.5, 0];
      const q = len(sub(s.p, f)) / (r / 22);
      const back = smooth(17, 4, x - (y < 118 ? (118 - y) * 0.15 : 0));
      const low = smooth(84, 100, y + (h.head[0] - x) * 0.25);
      const from = young ? 24 : mix(32.5, 32, smooth(0.2, 0.75, az / r));
const run = Math.max(0, q - from);
      const wave = Math.sin((run / 2.9 - run * run * 0.0009) * Math.PI * 2 + n2 * 0.7);
      const barred = smooth(from - 1, from + 2, q) * Math.max(smooth(h.head[1] - r * 1.05, h.head[1] - r * 0.75, y), back * low);
      const mask = smooth(from + 1.5, from - 1, q);
      const bib = smooth(107, 112, y + n2 * 2 + (h.head[0] + 20 - x) * -0.12 - az * 0.22) * smooth(-2, 6, x);
      o = mix3(o, mix3(face, shade, clamp(0.18 + n1 * 0.4)), Math.max(mask * smooth(105, 112, y), bib));
      if (barred > 0.01) o = mix3(o, mix3(edge, bar, smooth(-0.15, 0.4, wave) * mix(1, 0.55, patch(s.p))), barred);
      // The long violet patch on each cheek, and the spots on her throat.
      const k = r / 22;
      const dx = (x - (h.head[0] + 5 * k)) * 0.92 + (y - (h.head[1] - 19 * k)) * 0.38, dy = (y - (h.head[1] - 19 * k)) * 0.92 - (x - (h.head[0] + 5 * k)) * 0.38;
      const ck = smooth(1.12, 0.8, Math.hypot(dx / (4.4 * k), dy / (8 * k))) * smooth(9 * k, 13 * k, az);
      const base = h.head[1] - 28 * k;
      let sp = 0;
      for (const [sz, sy, sr] of [[4.6, 0, 2.7], [12.6, 1.6, 2.6]] as const) sp = Math.max(sp, smooth(1.15, 0.8, Math.hypot(az - sz * k, y - base - sy * k) / (sr * (show ? 1.35 : 1) * (young ? 0.6 : 1)))) * (x > h.head[0] - 6 ? 1 : 0);
      o = mix3(o, spots, sp * 0.95);
      o = mix3(o, mix3(cheek, [1, 1, 1], 0.06 + n2 * 0.08), ck);
      return { c: o, shine: 0.7 };
    },
    barb: ({ part, i, t, v, p, back }) => {
      const a = Math.abs(v), pt = patch(p);
      let o: V3;
      if (part === "under") o = mix3(mid, pale, 0.3);
      else if (part === "tail") o = i < 0.1 ? mix3(tail, mid, smooth(0.3, 0, t) * 0.6) : mix3(mix3(tail, mid, 0.25), a > 0.5 ? tailEdge : mix3(face, tailEdge, 0.4), smooth(0.3, 0.45, t) * smooth(0.85, 0.7, t) * 0.75);
      else if (part === "crest") o = mix3(face, i > 0.3 && i < 0.7 ? bar : shade, 0.2 + 0.5 * smooth(0.55, 1, Math.max(a, t)));
      else if (part === "hand") o = back ? mix3(bar, [0.6, 0.6, 0.58], 0.4) : mix3(bar, edge, a > 0.9 ? 0.55 : v > 0 && t > 0.25 && t < 0.5 ? 0.35 : 0);
      else if (part === "arm") o = back ? mix3(bar, edge, 0.4) : mix3(mix3(bar, mid, 0.12), edge, a > 0.85 || t > 0.95 ? 1 : 0);
      else o = mix3(bar, edge, Math.max(a > 0.85 ? 1 : a > 0.5 ? 0.12 : 0, smooth(0.8, 0.92, t), smooth(0.2, 0, t) * 0.6));
      if (part !== "crest") o = mix3(o, mix3(face, [1, 1, 1], 0.2), pt * (part === "under" ? 0 : 0.72));
      return part === "tail" || part === "crest" ? o : mix3(o, deep, axis(0)[1] - p[1] > 200 ? mix(0, 0.1, t) : 0);
    },
  }, young);
}
