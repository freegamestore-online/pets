/** The parrots: African grey, macaw, amazon and cockatoo, each with a beak, tail, face and wings of its own. */
import { type Dress } from "../game/looks";
import { PARROT } from "../game/parrot";
import { type Animal, rgb } from "./body";
import { makeBird, type Plume } from "./bird";
import { clamp, len, light, mix3, noise, smooth, sub, type V3 } from "./math";

type Sort = "grey" | "macaw" | "amazon" | "cockatoo";
const SORT: Record<string, Sort> = { grey: "grey", timneh: "grey", red: "macaw", blue: "macaw", green: "amazon", bluefront: "amazon", pink: "cockatoo", white: "cockatoo" };

/** The crest: from the forehead back over the crown. */
const crest = (tall: number, n: number): Plume[] => {
  const o: Plume[] = [];
  for (let i = 0; i < n; i++) for (const z of [0.03, 0.14]) {
    const k = i / (n - 1), x = 0.42 - k * 0.62, y = 0.78 + Math.sin(k * 2.4) * 0.16, l = tall * (0.7 + 0.3 * Math.sin((k + 0.25) * 2.2));
    o.push({ from: [x, y, z], to: [x - l * (0.72 + k * 0.25), y + l * (0.62 - k * 0.42), z * 1.6], face: [-0.5, -0.8, 0.45], wide: 0.13, curl: -0.3 * tall });
  }
  return o;
};

export function makeParrot(d: Dress, young: boolean): Animal {
  const look = PARROT[d.colour] ?? PARROT.red!;
  const sort = SORT[d.colour] ?? "macaw", white = d.colour === "white", blue = d.colour === "blue";
  const three = (c: [string, string, string]) => c.map(rgb) as [V3, V3, V3];
  const [pale, mid, deep] = three(look.body), [hp, hm, hd] = three(look.head), [w0, w1, w2] = three(look.wing);
  const rim = rgb(look.rim), tail = rgb(look.tail), tailEdge = rgb(look.tailEdge), bare = rgb(look.bare ?? look.head[0]);
  const macaw = sort === "macaw", grey = sort === "grey", amazon = sort === "amazon";
  const [bp, bm, bd] = three(look.beak);
  const B = { grey: { head: 1.04, bulk: 1.06, beak: 1.12, hook: 1.02, tail: 58 }, macaw: { head: 1.1, bulk: 1.0, beak: 1.42, hook: 1.06, tail: 150 }, amazon: { head: 1.1, bulk: 1.12, beak: 1.1, hook: 0.98, tail: 60 }, cockatoo: { head: 1.08, bulk: 1.1, beak: 1.0, hook: 1, tail: 62 } }[sort];
  return makeBird({
    head: B.head, crown: macaw ? 0.6 : 1, cheek: sort === "cockatoo" ? 1.12 : 1, bulk: B.bulk, size: macaw ? 1.06 : 1,
    beak: B.beak, hook: B.hook, beakWide: macaw ? 0.95 : 1, beakAt: [0.76, 0.02], tuck: 0.12, jaw: 0.95, nape: 0.98,
    beakCol: d.colour === "red" ? [bp, bm, bm] : [bp, bm, bd], 
    tail: { long: B.tail, wide: macaw ? 6.4 : 8.6, step: macaw ? 0.12 : 0.03, point: macaw ? 0.5 : 0.8 },
    eye: { iris: light(young ? "#6f665e" : look.iris), iris2: light(young ? "#4c453f" : look.iris), pupil: [0.4, 0.4, 0.98], lid: mix3(bare, [0.6, 0.55, 0.52], 0.35), rim: [0.05, 0.04, 0.04] },
    eyeR: 4.9, ring: mix3(bare, [0.55, 0.5, 0.5], macaw ? 0.15 : 0.3), feet: rgb(sort === "amazon" ? "#a89c90" : d.colour === "pink" ? "#a59895" : "#6d6869"), claw: rgb("#2a2626"), wear: d.wear,
    crest: sort === "cockatoo" ? crest(white ? 1.25 : 0.8, white ? 7 : 6) : undefined,
    fur: { length: 3.3, lay: 0.92 }, headFur: 0.8, fine: 1.5,
    paint: (s, h) => {
      const [x, y, z] = s.p, az = Math.abs(z), r = h.r;
      const n1 = noise(x * 0.12, y * 0.12, z * 0.12), n2 = noise(x * 0.4, y * 0.4, z * 0.4);
      const hx = (x - h.head[0]) / r, hy = (y - h.head[1]) / r;
      let o = mix3(mid, pale, clamp(0.3 + n1 * 0.35 + n2 * 0.15 + smooth(0.2, 1, s.n[0]) * 0.15));
      o = mix3(o, deep, clamp(smooth(0.1, -0.9, s.n[1]) * 0.3 + s.is("vent") * 0.15));
      const up = smooth(-1.5, -0.7, hy + (hx < 0 ? 0.15 : 0));
      let top = mix3(hm, hp, clamp(0.4 + n1 * 0.4 + n2 * 0.2));
      if (amazon) {
        // Green all over, with a bright face.
        const yellow = d.colour === "bluefront" ? smooth(0.95, 0.6, Math.hypot(hx - 0.35, hy - 0.1) + n2 * 0.12) : smooth(1.12, 0.85, Math.hypot(hx - 0.35, hy - 0.1) + n2 * 0.12);
        top = mix3(mix3(mid, pale, 0.35 + n1 * 0.3), rgb(d.colour === "bluefront" ? "#f3cf3a" : look.head[0]), yellow);
        if (d.colour === "bluefront") top = mix3(top, rgb("#5fb0e0"), smooth(0.42, 0.62, hx + n2 * 0.08) * smooth(0.05, 0.25, hy));
      }
      if (blue) {
        // Blue back and crown, green brow, gold breast, dark chin.
        const behind = smooth(6, -8, x - (y - 90) * 0.12 + n2 * 3);
        o = mix3(o, mix3(w0, w1, 0.3 + n1 * 0.3), behind);
        top = mix3(mix3(hm, hp, 0.35 + n1 * 0.3), rgb("#6fae52"), smooth(0.35, 0.6, hx) * smooth(0.25, 0.45, hy));
        top = mix3(top, pale, smooth(-0.55, -0.85, hy) * smooth(-0.5, 0, hx));
        top = mix3(top, rgb("#23262b"), smooth(-0.5, -0.62, hy) * smooth(-1.05, -0.9, hy) * smooth(0.25, 0.45, hx));
      }
      o = mix3(o, top, up);
      // Pale edges on each feather of a grey's neck and breast; softer ones on the rest.
      const row = s.is("neck") + s.is("breast") * 0.45 + s.is("belly") * 0.2 + s.is("skull") * 0.7 + s.is("cheek") * 0.5;
      const a = Math.atan2(az, x + 8), line = Math.floor(y / 5.5);
      const scale = Math.abs((((a * 5 + (line % 2) * 0.5) % 1) + 1) % 1 - 0.5) * 0.7 + (y / 5.5 - line);
      o = mix3(o, grey ? rgb(look.rim) : pale, smooth(0.42, 0.18, scale) * row * (grey ? 0.62 : 0.2));
      o = mix3(o, grey ? hd : deep, smooth(0.75, 1.1, scale) * row * (grey ? 0.32 : 0.16));
      if (d.colour === "pink") o = mix3(o, rgb("#aeb3bb"), smooth(4, -8, x - (y - 90) * 0.1) * (1 - up));
      // Bare skin round her eyes.
      const e = sub([x, y, az], h.eye);
      let skin = 0;
      if (macaw) {
        const q = Math.hypot((hx - 0.5) / 0.52, (hy + 0.12) / 0.56);
        skin = smooth(1.06, 0.92, q) * smooth(0.15, 0.4, az / r);
      } else if (grey) skin = smooth(1.05, 0.9, Math.hypot((hx - 0.5) / 0.42, (hy - 0.1) / 0.36)) * smooth(0.2, 0.4, az / r);
      else skin = smooth(h.eyeR + 2.8, h.eyeR + 1.6, len(e));
      let sheet = mix3(bare, [0.78, 0.66, 0.62], 0.12);
      if (macaw) {
        // Thin rows of tiny feathers cross the bare cheek.
        const w = Math.sin((hy * 1.0 + hx * 0.35) * 34);
        sheet = mix3(sheet, rgb(look.lines ?? look.head[1]), smooth(0.55, 0.85, w) * smooth(h.eyeR + 1.5, h.eyeR + 3, len(e)) * 0.85);
      }
      o = mix3(o, sheet, skin);
      return { c: o, shine: 0.6, furry: 1 - skin * 0.97, long: 1 - skin * 0.8 };
    },
    barb: ({ part, i, row, t, v, back }) => {
      const a = Math.abs(v);
      const lip = Math.max(a > 0.85 ? 1 : 0, smooth(0.86, 0.96, t));
      if (part === "crest") return white ? mix3(rgb("#fff3b0"), rgb(look.crest!), smooth(0.1, 0.6, t)) : mix3(rgb(look.crest!), hm, 0.35 * t);
      if (part === "under") return macaw ? (blue ? mix3(mid, pale, 0.4) : mid) : grey ? w0 : amazon ? mix3(mid, pale, 0.3) : white ? rgb("#fdf6d0") : mid;
      if (part === "tail") {
        if (macaw) return blue ? (back ? rgb("#d9a02c") : mix3(tail, tailEdge, lip * 0.5)) : mix3(mix3(tail, w2, smooth(0.62, 0.95, t) * (0.35 + i * 0.6)), tailEdge, lip * 0.35);
        if (amazon) return mix3(mix3(tail, i > 0.3 ? rgb("#c8382e") : tail, smooth(0.45, 0.2, t) * 0.8), tailEdge, smooth(0.68, 0.85, t) * 0.8);
        return mix3(tail, tailEdge, lip * 0.45);
      }
      if (part === "mantle") return mix3(mix3(blue ? w0 : d.colour === "pink" ? w0 : mid, deep, blue || d.colour === "pink" ? 0 : 0.12), rim, lip * (grey ? 0.45 : macaw ? 0.12 : 0.3));
      let o: V3;
      if (part === "hand") o = back && blue ? rgb("#d9a02c") : back && macaw ? mix3(mid, [0.5, 0.2, 0.15], 0.4) : mix3(w2, mix3(w2, [0.06, 0.07, 0.1], 0.5), v > 0.1 ? 0.6 : 0);
      else if (part === "arm") o = amazon && i > 0.1 && i < 0.55 && t < 0.7 ? rgb("#c8382e") : back && blue ? rgb("#d9a02c") : mix3(w2, w1, d.colour === "red" ? 0 : i * 0.5);
      else {
        // Shoulder, then the band across the middle of the wing.
        o = row > 2 ? w0 : row > 0 ? w1 : d.colour === "red" ? mix3(w1, w2, 0.25 + 0.6 * t) : mix3(w1, w2, 0.4);
        if (d.colour === "red" && row === 1) o = mix3(w1, rgb("#4c9a4a"), smooth(0.6, 0.85, t) * 0.7);
      }
      return mix3(o, rim, lip * (d.colour === "red" ? 0.14 : macaw ? 0.3 : grey ? 0.5 : 0.36));
    },
  }, young);
}
