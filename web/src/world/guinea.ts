/** The guinea pig: a long low barrel on short legs, with ears like petals. */
import { coatOf, type Dress, type Look, lookOf } from "../game/looks";
import { type Animal, type Eye, painted, rgb } from "./body";
import { B, BONES, type Frame, stance } from "./four";
import { solid } from "./gl";
import { clamp, len, light, mix3, noise, norm, smooth, sub, type V3 } from "./math";
import { limb, type Lump, skin } from "./sculpt";
import { across, type Crouch, crouch, drowse, dye, gnawer, leaf, lock, natural, pair, socket, swirls, toes, whiskers } from "./small";

function lumps(l: Look, k: number) {
  const w = l.girth ?? 1;
  const f: Frame = {
    hips: [-18, 17.5, 0], spine: [-4, 19, 0], chest: [11, 18, 0], neck: [18, 19.5, 0], head: [22, 20.5, 0], jaw: [28, 17, 0], ear: [22, 30, 8],
    tail: [0, 1, 2, 3, 4].map((i) => [-32 - i, 12, 0] as V3),
    arm: [13, 13, 7.5], elbow: [8.5, 8, 9], wrist: [13.5, 4.2, 8], paw: [16.5, 1.9, 8],
    thigh: [-19, 14, 8.5], knee: [-9, 9, 12], hock: [-21, 3.4, 10.5], toe: [-11, 1.8, 11],
  };
  const body: Lump[] = [
    limb("hips", [-20, 16.5, 3], [-14, 18, 2.5], 13.4 * w, 14.2 * w, { part: "back", melt: 8, comb: [-1, -0.35, 0] }),
    limb("spine", [-12, 18.6, 2], [6, 18.8, 2], 14.4 * w, 13.8 * w, { part: "back", melt: 9, comb: [-1, -0.25, 0] }),
    limb("chest", [6, 18.5, 1.5], [15, 18.5, 1], 13.6 * w, 12.4 * w, { part: "back", melt: 9, comb: [-1, -0.3, 0] }),
    limb("neck", [13, 21.5, 0], [21, 23, 0], 11.8, 10, { part: "back", melt: 8, comb: [-1, -0.2, 0] }),
    limb("chest", [18, 13, 0], [19, 12, 0], 8.6, 8, { part: "bib", melt: 7, comb: [-0.4, -1, 0] }),
    limb("spine", [-18, 11, 3.5], [10, 11, 3], 9.8 * w, 9.6 * w, { part: "belly", melt: 8, comb: [-1, -0.3, 0] }),
    limb("thighL", [-18, 13, 8], [-12, 9.5, 9.5], 8.6 * w, 6.4 * w, { part: "back", melt: 7, comb: [-0.8, -0.6, 0] }),
    limb("armL", f.arm, f.elbow, 5.4, 4, { part: "leg", melt: 5, comb: [-0.4, -1, 0] }),
    limb("foreL", f.elbow, [f.wrist[0] - 0.4, 4.8, 8], 3.8, 2.6, { part: "leg", melt: 3, fur: 0.5 }),
    limb("pawL", f.wrist, [f.paw[0], 2.3, 8], 2.3, 2, { part: "paw", melt: 1.6, fur: 0.3 }),
    limb("shinL", [f.knee[0], 7.5, 11.5], [f.hock[0] + 1, 4.2, 10.5], 4, 2.8, { part: "leg", melt: 3, fur: 0.5 }),
    limb("hockL", f.hock, [f.toe[0], 2.1, 11], 2.3, 2.1, { part: "paw", melt: 1.6, fur: 0.3 }),
  ];
  const c: V3 = [f.head[0] + 8.5 * k, f.head[1] + 0.8 * k, 0];
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * k, c[1] + y * k, z * k];
  const r = (v: number) => v * k;
  f.jaw = at(-1, -4, 0);
  const head: Lump[] = [
    limb("neck", [15, 20.5, 0], [21, 21.5, 0], 12, 10.4 * k, { part: "back", melt: 7, comb: [-1, -0.2, 0] }),
    limb("head", at(-4.5, 1.8, 2.4), at(1, 1.6, 2), r(9.2), r(8.4), { part: "skull", melt: 6, fur: 0.75, comb: [-1, 0, 0] }),
    limb("head", at(-3, -4, 4.4), at(2, -4.4, 3.2), r(7), r(6.4), { part: "cheek", melt: 5, fur: 0.8, comb: [-1, -0.3, 0.1] }),
    // A long, blunt face.
    limb("head", at(2, 1.2, 0.8), at(10.2, -1.5, 1), r(7.9), r(6.1), { part: "bridge", melt: 4, fur: 0.45, comb: [-1, 0.3, 0] }),
    limb("head", at(7.4, -4.4, 2.6), at(10.6, -4.5, 2.2), r(5.2), r(4.7), { part: "muzzle", melt: 3, fur: 0.5, comb: [-1, -0.3, 0.3] }),
    limb("jaw", at(3, -7.6, 0), at(8.8, -8.4, 0), r(4.2), r(3.3), { part: "chin", melt: 2.8, fur: 0.5, comb: [-1, -0.3, 0] }),
    socket(at(3.6, 2.7, 11.4), r(1.8)),
  ];
  const hang = [at(-6.6, 7.8, 6.2), at(-5.6, 7.6, 10), at(-4, 4, 12.8), at(-3, 0.6, 13.4)];
  const earFace = across(hang, norm([0.7, 0.1, 0.7]));
  f.ear = at(-6, 8, 6);
  // Hollow only where the ear hangs free of her head.
  head.push(...leaf(hang, [2.8, 3.8, 3.8, 1.9].map(r), earFace, 0.3, 1.5 * k, 0.12).filter((_, i) => i !== 3));
  if (l.skirt) {
    // Long hair, parted on her back, down to the floor all round.
    for (let i = 0; i < 13; i++) {
      const x = -30 + i * 4.1, bone = x < -14 ? "hips" : x < 2 ? "spine" : "chest", e = Math.max(0, Math.abs(x + 6) - 14) / 12;
      const wide = 18.5 - e * e * 5, swing = -1.5 - (i % 3) * 0.7, end = 1.6 + (i % 4) * 0.35;
      body.push(...lock(bone, [[x, 28 - e * 3, 5], [x + swing * 0.4, 21, wide - 4.5], [x + swing, 11, wide - 0.8], [x + swing * 1.8, end + 1.4, wide + (i % 2)]], 3.4, 1.7, "hair", 1.1, [-0.2, -1, 0.25]));
    }
    for (const z of [2, 6.5, 11]) body.push(...lock("hips", [[-28, 25, z * 0.7], [-34, 17, z], [-37, 8, z * 1.1], [-39 + z * 0.35, 3, z * 1.15]], 4, 1.8, "hair", 1.1, [-0.5, -1, 0.1]));
    for (const [z, x] of [[3.5, 23], [9.5, 20]] as const) body.push(...lock("neck", [[x - 3, 17, z], [x, 9, z + 1.5], [x - 0.5, 3, z + 2]], 4, 1.8, "hair", 1.1, [0, -1, 0.1]));
    // Her fringe falls over her brow and past her cheeks.
    head.push(
      ...lock("head", [at(-6, 9.4, 1), at(1, 9.8, 2.4), at(6, 6.6, 4), at(8.4, 3.2, 5.4)], r(2.6), r(0.9), "fringe", 1.1, [0.8, -0.7, 0.3]),
      ...lock("head", [at(-6, 9, 3.4), at(-1.5, 9.6, 5.8), at(1, 6.6, 8.6)], r(2.6), r(0.9), "fringe", 1.1, [0.6, -0.8, 0.5]),
      ...lock("head", [at(-8, 6, 7), at(-8, -2, 11), at(-7, -11, 11.5)], r(3.6), r(1.4), "fringe", 1.1, [-0.2, -1, 0.3]),
    );
  }
  // Ridges where the swirls meet.
  if (l.swirl) {
    for (const [x, y] of [[-23, 29], [-9, 32.2], [4, 32], [15, 33]] as const) body.push(limb(x < -14 ? "hips" : x < 0 ? "spine" : "chest", [x, y - 1.5, 0], [x + 1, y - 8, 12.5], 2.6, 2.2, { part: "back", melt: 4, fur: 1.5 }));
    head.push(limb("head", at(-7, 9.6, 0), at(-1, 10, 0), r(2.6), r(1.4), { part: "skull", melt: 3, fur: 1.9, comb: [0.2, 1, 0.2] }));
  }
  return { f, body, head, earFace, eye: at(3.8, 2.7, 7.2), eyeR: 3.1 * k, nose: at(15.4, -1.4, 0) };
}

const SWIRLS: V3[] = [[-28, 20, 5], [-16, 29, 7], [-14, 14, 15], [-2, 24, 13], [8, 30, 4], [9, 14, 14], [21, 30, 0], [-28, 10, 9]];

export function makeGuinea(d: Dress, young: boolean): Animal {
  const l = lookOf("guinea", d.breed), c = coatOf("guinea", d.breed, d.colour);
  const k = young ? 1.12 : 1;
  const { f, body, head, earFace, eye, eyeR, nose } = lumps(l, k);
  const tint = natural(c.tint ?? c.base), under = rgb(c.under), pale = natural(c.light), dark = natural(c.dark), three = d.colour === "black";
  const paint = dye({
    c, d, eye, eyeR, nose, noseR: 1.7 * k, ear: earFace, low: c.mark ? -20 : 8, headY: eye[1] - 4, bareEar: true, pinkFeet: true, grizzle: d.colour === "grey" ? 0.9 : 0.12,
    marks: (s, o, { head: h, x, y, az }) => {
      let q = o;
      const wave = (noise(x * 0.1, y * 0.1, s.p[2] * 0.1 + 4) - 0.5) * 9;
      if (c.mark) {
        const inHead = clamp(h + s.is("ear") + s.is("fringe"));
        const u = x + wave;
        if (three) {
          // Black, tan and white: a white belt and blaze, tan behind the belt on one side.
          q = mix3(q, tint, smooth(-9, -10.5, u) * smooth(-23, -21.5, u) * smooth(-3, 1, s.p[2] + wave));
          q = mix3(q, under, smooth(6, 7.5, u) * smooth(17, 15.5, u) * (1 - inHead));
          q = mix3(q, tint, inHead * smooth(0, 3, s.p[2]) * smooth(eye[1] + 1, eye[1] - 2, y + wave * 0.3));
        } else {
          q = mix3(q, tint, smooth(-10.5, -12, u) * smooth(4, 8, y + wave * 0.5));
          q = mix3(q, tint, smooth(9, 10.5, u) * (1 - inHead) * smooth(10, 13, y + wave * 0.5));
          q = mix3(q, tint, inHead);
        }
        const blaze = 1.5 + smooth(eye[0] - 2, nose[0] - 2, x) * 5.5;
        q = mix3(q, under, clamp(inHead * smooth(0.7, -0.7, az - blaze + wave * 0.15) + s.is("chin") + s.is("muzzle") * 0.8));
      }
      if (l.skirt) {
        // Long strands.
        const v = noise(x * 0.75 + s.p[2] * 0.2, y * 0.05, s.p[2] * 0.75), hang = s.is("hair") + s.is("back") + s.is("fringe");
        q = mix3(q, v > 0.5 ? pale : dark, Math.abs(v - 0.5) * 1.5 * hang);
        q = mix3(q, dark, smooth(0.9, 0.1, az) * smooth(0.6, 0.9, s.n[1]) * s.is("back") * 0.45);
      }
      if (l.swirl && h < 0.5) {
        const [near, next] = SWIRLS.map((m) => len(sub([x, y, az], m))).sort((a, b) => a - b) as [number, number];
        q = mix3(q, dark, smooth(4.5, 0.5, near) * 0.55);
        q = mix3(q, pale, smooth(3.5, 0, next - near) * 0.4);
      }
      return q;
    },
  });
  const fur = l.fur ?? 1, curl = !!l.curl;
  const look = { layers: l.skirt || l.swirl ? 17 : 13, length: curl ? 3.4 : 2.3 * fur, lay: curl ? 0.25 : l.swirl ? 0.52 : 0.88, droop: l.skirt ? 0.25 : 0.05, dense: curl ? 1.5 : l.skirt ? 1.6 : 1.95, curl: curl ? 1.4 : 0 };
  const a = skin(body, BONES, 1.75, 3.5), b = skin(head, BONES, 1.1, 2.2);
  if (l.swirl) {
    swirls(a.skin, SWIRLS, 14);
    for (let i = 0; i < b.skin.n; i++) if (b.skin.pos[i * 3]! < eye[0] - 5 && b.skin.pos[i * 3 + 1]! > eye[1] + 2) b.skin.fur[i]! *= 1.5;
  }
  const coats = [{ coat: painted(a, paint), look }, { coat: painted(b, paint), look: { ...look, dense: look.dense + 0.2 } }];
  const s = solid();
  gnawer(s, head, nose[1], 1.9 * k, rgb(c.nose));
  whiskers(s, [nose[0] - 3.4 * k, nose[1] - 2.8 * k, 4.6 * k], 15, 7, c.base > "#a" ? [0.95, 0.93, 0.9] : [0.75, 0.72, 0.68]);
  const pink = rgb(c.paw);
  toes(s, "tip", [f.paw[0] + 0.8, 2, f.paw[2]], 4, 3.4, 0.95, pink);
  toes(s, "toe", [f.toe[0] + 0.6, 1.9, f.toe[2]], 3, 4.2, 1.05, pink);
  const ec = light(d.eye ?? c.eye);
  const e: Eye = {
    bone: B.head!, p: eye, r: eyeR, out: 0.92, up: 0.08, iris: ec, iris2: ec, pupil: [0.64, 0.64, 1.05],
    top: 0.88, low: 0.74, lid: mix3(c.mark && !three ? tint : natural(c.base), [0.1, 0.07, 0.07], 0.5), rim: [0.05, 0.03, 0.03],
  };
  const eyes = pair(e);
  const size = (l.size ?? 1) * (young ? 0.68 : 1);
  return { coats, solids: [{ s }], eyes, size, pose: (p, t) => drowse(crouch(f, GUINEA, p, t, size, 34), e, p.eye) };
}

export const GUINEA: Crouch = {
  sit: stance({ x: -1, rump: 0.12, chest: 0.2, neck: 0.15, head: 0.03, feet: [[-1, 0], [-1, 0], [3, 0], [3, 0]] }),
  lie: stance({ y: -0.5, rump: -0.02, chest: -0.04, neck: -0.1, head: -0.04, feet: [[5, 0], [4, 0], [-6, 0], [-3, 0]], wrist: [-0.4, -0.4], splay: 1 }),
  rear: stance({ x: -4, y: 2, rump: 0.86, chest: 0.98, neck: 0.72, head: 0.1, feet: [[0, 0], [0, 0], [3, 0], [3, 0]] }),
  dip: stance({ x: 1, rump: -0.03, chest: -0.08, neck: -0.35, head: -0.4, feet: [[1, 0], [0, 0], [0, 0], [0, 0]] }),
  hands: [7, -7, 0.8], melt: [1.05, 0.86, 1.08], hops: false, step: [6.5, 2.4], wave: [7, 11], back: 0.2,
};
