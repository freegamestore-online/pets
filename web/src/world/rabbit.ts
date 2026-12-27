/** The rabbit: crouched on her big hind feet, with long ears, and how she hops. */
import { coatOf, type Dress, type Look, lookOf } from "../game/looks";
import { type Animal, type Eye, painted, rgb } from "./body";
import { B, BONES, type Frame, stance } from "./four";
import { solid } from "./gl";
import { clamp, light, mix, mix3, norm, smooth, type V3 } from "./math";
import { ball, limb, type Lump, skin } from "./sculpt";
import { type Crouch, crouch, drowse, dye, gnawer, leaf, natural, pair, SNOW, socket, whiskers } from "./small";

const FRAME: Frame = {
  hips: [-14, 25, 0], spine: [-3, 27, 0], chest: [10, 23, 0], neck: [16, 26, 0], head: [21, 31, 0], jaw: [28, 29, 0], ear: [23, 42, 3.2],
  tail: [[-30, 19, 0], [-33, 21, 0], [-35, 23, 0], [-36, 25, 0], [-37, 27, 0]],
  arm: [12, 17, 6.5], elbow: [6, 11, 7.5], wrist: [13, 5, 6], paw: [16, 2.7, 6],
  thigh: [-16, 21, 9], knee: [-1, 13, 12.5], hock: [-19, 5, 11.5], toe: [-1, 2.8, 12],
};

function lumps(l: Look, breed: string, k: number) {
  const f: Frame = { ...FRAME }, w = l.girth ?? 1, fur = l.fur ?? 1;
  const round = breed === "dwarf" ? 1 : 0;
  const body: Lump[] = [
    limb("hips", [-15, 24, 2.5], [-9, 25, 2], 17.4 * w, 17 * w, { part: "back", melt: 8, comb: [-1, -0.5, 0] }),
    limb("spine", [-6, 24.5, 1], [5, 22.5, 1], 17 * w, 14.5 * w, { part: "back", melt: 9, comb: [-1, -0.35, 0] }),
    limb("chest", [8, 21, 1], [13, 21, 0.5], 13.4 * w, 11.6 * w, { part: "back", melt: 9, comb: [-1, -0.4, 0] }),
    limb("chest", [15, 19, 0], [16, 14, 0], 9 * w, 7.5 * w, { part: "bib", melt: 7, fur: 1.25, comb: [-0.3, -1, 0] }),
    limb("spine", [-12, 12, 3], [8, 12, 2], 9.5 * w, 8.5 * w, { part: "belly", melt: 8, fur: 1.1, comb: [-0.9, -0.5, 0] }),
    limb("neck", [11, 26, 0], [20, 32, 0], 11 * w, 8.5, { part: "back", melt: 8, fur: 1.15, comb: [-0.9, -0.5, 0] }),
    limb("armL", [12, 17, 5.5], [7, 11.5, 7], 6.4, 4.6, { part: "leg", melt: 5, comb: [-0.4, -1, 0] }),
    limb("foreL", [6.5, 11, 7], [13, 5, 6], 4.2, 3, { part: "leg", fur: 0.6, melt: 3.5 }),
    limb("pawL", [13, 4.8, 6], [16, 3.2, 6], 3.1, 3, { part: "paw", fur: 0.45, melt: 2.5 }),
    limb("tipL", [16, 3, 6], [19, 2.6, 6], 2.9, 2.4, { part: "paw", fur: 0.4, melt: 2 }),
    // The big round haunch and the long flat foot.
    limb("thighL", [-15, 20, 9.5], [-5, 15, 12], 13 * w, 8.4 * w, { part: "back", melt: 3, comb: [-0.6, -1, 0] }),
    limb("shinL", [-3, 12.5, 12], [-17, 6, 11.5], 5, 3.8, { part: "leg", melt: 4, fur: 0.8 }),
    limb("hockL", [-19.5, 4.2, 11.5], [-4, 3.2, 12], 3.7, 3.2, { part: "paw", fur: 0.5, melt: 2.5, comb: [1, -0.1, 0] }),
    limb("toeL", [-3, 3, 12], [3, 2.7, 12.2], 3.2, 2.6, { part: "paw", fur: 0.45, melt: 2, comb: [1, -0.1, 0] }),
    limb("tail1", [-32, 17, 0], [-34.5, 20, 0], 4.8, 5, { part: "scut", melt: 2.5, fur: 1.7, comb: [-0.6, 0.8, 0] }),
    limb("tail2", [-34.5, 20, 0], [-36, 24.5, 0], 4.8, 3, { part: "scut", melt: 2.5, fur: 1.7, comb: [-0.5, 1, 0] }),
  ];
  const [hw, hh] = l.head ?? [1, 1];
  const c: V3 = [f.head[0] + 9 * k, f.head[1] + 4.5 * k, 0];
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * k * (x > 4 && round ? 0.88 : 1), c[1] + y * k * hh, z * k * hw];
  const r = (v: number) => v * k * mix(1, hw, 0.7);
  f.jaw = at(-1, -3, 0);
  const head: Lump[] = [
    limb("neck", [15, 28, 0], [20, 32.5, 0], 9.5 * w, 8.6 * k, { part: "back", melt: 6, fur: 1.1, comb: [-0.9, -0.5, 0] }),
    limb("head", at(-3.5, 1.4, 1.8), at(1.5, 1.8, 1.8), r(8.4), r(7.9), { part: "skull", melt: 6, fur: 0.75, comb: [-1, 0, 0] }),
    ball("head", at(0, -3.6, 3.6), r(7), { part: "cheek", melt: 5, fur: 0.85, comb: [-1, -0.4, 0.1] }),
    limb("head", at(3, 0.8, 0.8), at(12, -3, 0.6), r(7), r(4.5), { part: "bridge", melt: 4, fur: 0.4, comb: [-1, 0.4, 0] }),
    ball("head", at(11.8, -5, 2.2), r(3.7), { part: "muzzle", melt: 2.6, fur: 0.4, comb: [-1, -0.4, 0.4] }),
    limb("jaw", at(3, -7.6, 0), at(10, -8.4, 0), r(4), r(2.7), { part: "chin", melt: 2.6, fur: 0.5, comb: [-1, -0.4, 0] }),
    socket(at(4.6, 2.2, 10.6), r(2.7)),
  ];
  const es = l.earSize ?? 1;
  let earFace: V3;
  if (l.drop) {
    f.ear = at(-4, 7.6, 5);
    earFace = norm([-0.55, -0.1, -0.83]);
    head.push(
      limb("head", at(-4.5, 7.5, 1), at(-4, 7.8, 5), r(3.4), r(3.4), { part: "skull", melt: 5, fur: 0.9 }),
      ...leaf([at(-4.4, 7.8, 5.5), at(-4.4, 5.6, 11), at(-4.8, -4, 13.2), at(-4.6, -12.6, 13), at(-4.4, -16, 12.6)], [r(3.2), r(4.6), r(6.2), r(5.4), r(2.4)], earFace, 0.34, 2, 0.6),
    );
  } else {
    const short = breed ? 0.62 * es : 1;
    f.ear = at(-5.5, 7, 3.2);
    earFace = norm([0.66, 0.05, 0.75]);
    const up = (q: number, back: number, out: number): V3 => at(-5.5 - back * short, 7 + q * short, 3 + out * short);
    const wide = breed ? 0.86 : 1;
    head.push(...leaf([up(-2, 0, 0), up(5, 1, 0.6), up(16, 4, 2.2), up(25, 7, 3.2), up(28.5, 8.4, 3.3)], [3.2, 4, 5, 3.4, 1.2].map((q) => r(q * wide)), earFace, 0.37, 1.8 * k, 0.32));
  }
  if (l.ruff) {
    body.push(
      limb("neck", [13, 20, 0], [21, 34, 0], 11.5, 10, { part: "ruff", melt: 5, fur: 2.6, comb: [-0.5, -1, 0.3] }),
      limb("chest", [16, 15, 0], [17, 21, 0], 9, 10, { part: "ruff", melt: 5, fur: 2.3, comb: [-0.1, -1, 0.1] }),
    );
    // Her mane: locks that stand out all round, behind the cheeks.
    for (let i = 0; i < 13; i++) {
      const u = (i / 12) * Math.PI - Math.PI / 2, y = Math.sin(u), z = Math.cos(u), far = 13.6 + (i % 2) * 1.2 - (y > 0.5 ? 2.5 : 0);
      const back = -4 - (i % 3);
      head.push(limb("head", at(-5, y * 6.5, z * 7), at(-5 + back, y * far - 0.5, z * far), r(4.8), r(2.3), { part: "ruff", melt: 3.6, fur: 2.1, comb: [-0.7, y * 1.2 - 0.4, z * 1.2] }));
    }
    for (const z of [0.6, 2.6]) head.push(limb("head", at(-3, 8, z), at(2.5, 8.8, z * 1.5), r(2.6), r(1), { part: "ruff", melt: 2, fur: 1.5, comb: [1, 0.1, 0.2] }));
  }
  for (const q of [...body, ...head]) if (q.fur > 0.7 && q.fur < 2) q.fur *= fur;
  return { f, body, head, earFace, eye: at(4.2, 2.2, 6.3), eyeR: 3.5 * k * mix(1, hw, 0.5), nose: at(16.1, -2.9, 0) };
}

export function makeRabbit(d: Dress, young: boolean): Animal {
  const l = lookOf("rabbit", d.breed), c = coatOf("rabbit", d.breed, d.colour);
  const k = young ? 1.16 : 1;
  const { f, body, head, earFace, eye, eyeR, nose } = lumps(l, d.breed, k);
  const tint = natural(c.base), white = d.colour === "white", wild = d.colour === "wild";
  const paint = dye({
    c, d, eye, eyeR, nose, noseR: 2 * k, ear: earFace, low: 6, headY: eye[1] - 1, ring: white ? 0 : 0.55, grizzle: wild ? 1 : d.colour === "grey" ? 0.35 : 0.1,
    marks: (s, o, { body: on, head: h, x, y, az }) => {
      let q = mix3(o, SNOW, white ? 0 : s.is("scut") * smooth(0.5, -0.2, s.n[1] - s.n[0] * 0.5) * 0.95);
      if (l.ruff) q = mix3(q, natural(c.light), s.is("ruff") * 0.55);
      if (c.mark === "dutch") {
        // White in front, dark behind; a white wedge up her face.
        const line = -2 + (y - 20) * 0.12 + Math.sin(y * 0.5 + az * 0.3) * 0.7;
        const front = on * smooth(line - 0.9, line + 0.9, x);
        const wedge = h * smooth(1, -0.6, az - 1.6 - smooth(eye[0] - 3, nose[0], x) * 6) * smooth(eye[0] - 13, eye[0] - 6, x);
        const collar = smooth(eye[0] - 7, eye[0] - 9, x);
        const face = clamp(h + s.is("ear") + s.is("ruff"));
        q = mix3(q, tint, face);
        q = mix3(q, SNOW, clamp(Math.max(front, wedge, face * h * collar * smooth(eye[1] + 3, eye[1] - 2, y))));
        q = mix3(q, SNOW, s.is("paw") * smooth(-10, -8, x));
        q = mix3(q, tint, s.is("paw") * smooth(-8, -10, x));
      }
      if (wild) q = mix3(q, natural("#a8683c"), s.is("back") * smooth(8, 13, x) * smooth(27, 33, y) * 0.45);
      return q;
    },
  });
  const fur = l.fur ?? 1;
  const look = { layers: l.ruff ? 18 : 14, length: 3.2, lay: clamp(0.84 - (fur - 1) * 0.2, 0.6, 0.9), droop: l.ruff ? 0.3 : 0.12, dense: 1.75, curl: 0 };
  const coats = [
    { coat: painted(skin(body, BONES, 2, 4), paint), look },
    { coat: painted(skin(head, BONES, 1.2, 2.4), paint), look: { ...look, dense: 2.1 } },
  ];
  const s = solid();
  gnawer(s, head, nose[1], 1.9 * k, rgb(c.nose));
  whiskers(s, [nose[0] - 3.4 * k, nose[1] - 2.2 * k, 4.4 * k], 17, 7, white || c.mark ? [0.96, 0.95, 0.93] : [0.88, 0.85, 0.8]);
  const ec = light(d.eye ?? c.eye);
  const e: Eye = {
    bone: B.head!, p: eye, r: eyeR, out: 1.1, up: 0.05, iris: ec, iris2: mix3(ec, [0.5, 0.3, 0.12], 0.25), pupil: [0.52, 0.6, 0.96],
    top: 0.82, low: 0.72, lid: mix3(tint, [0.1, 0.07, 0.07], white ? 0.2 : 0.45), rim: [0.06, 0.04, 0.04],
  };
  const eyes = pair(e);
  const size = (l.size ?? 1) * (young ? 0.68 : 1);
  return { coats, solids: [{ s }], eyes, size, pose: (p, t) => drowse(crouch(f, RABBIT, p, t, size, 46), e, p.eye) };
}

export const RABBIT: Crouch = {
  sit: stance({ x: -1, y: 0, rump: 0.22, chest: 0.38, neck: 0.25, head: 0.04, feet: [[-1, 0], [-1, 0], [4, 0], [4, 0]] }),
  lie: stance({ x: -3, y: -2.5, rump: -0.12, chest: -0.24, neck: -0.24, head: -0.02, ears: 0.55, feet: [[8, 0], [6, 0], [-14, 0], [-12, 0]], wrist: [-0.7, -0.7], splay: 1.5 }),
  rear: stance({ x: -2, y: 3, rump: 1.02, chest: 1.16, neck: 0.8, head: 0.12, feet: [[0, 0], [0, 0], [3, 0], [3, 0]], tail: [0.7, 0, 0, 0, 0] }),
  dip: stance({ x: 1, y: 0, rump: -0.05, chest: -0.16, neck: -0.75, head: -0.55, feet: [[2, 0], [0, 0], [0, 0], [0, 0]] }),
  hands: [8, -9, 0.9], melt: [1.12, 0.76, 1.12], hops: true, step: [14, 6], wave: [9, 16], back: 0.75,
};
