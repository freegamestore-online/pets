/** The hamster: a soft ball with big cheeks, black eyes and tiny pink feet. */
import { coatOf, type Dress, type Look, lookOf } from "../game/looks";
import { type Animal, type Eye, painted, rgb } from "./body";
import { B, BONES, type Frame, stance } from "./four";
import { solid } from "./gl";
import { clamp, len, light, mix, mix3, norm, smooth, sub, type V3 } from "./math";
import { ball, limb, type Lump, skin } from "./sculpt";
import { type Crouch, crouch, drowse, dye, gnawer, leaf, natural, pair, SNOW, socket, toes, whiskers } from "./small";

function lumps(l: Look, k: number) {
  const long = l.long ?? 1, w = l.girth ?? 1, slim = long > 1.1;
  const X = (v: number) => v * long;
  const f: Frame = {
    hips: [X(-11), 17, 0], spine: [X(-1), 18.5, 0], chest: [X(8), 16.5, 0], neck: [X(12), 17.5, 0], head: [X(15), 19, 0], jaw: [X(20), 15, 0], ear: [X(15), 29, 7],
    tail: [0, 1, 2, 3, 4].map((i) => [X(-24) - i * (slim ? 3.4 : 1), 9 - i * (slim ? 0.9 : 0.2), 0] as V3),
    arm: [X(9), 13, 6 * w], elbow: [X(9) - 4.5, 8, 7.5 * w], wrist: [X(9) + 1, 4, 6.5 * w], paw: [X(9) + 3.5, 1.9, 6.5 * w],
    thigh: [X(-12), 14, 7 * w], knee: [X(-12) + 9, 9, 11 * w], hock: [X(-12) - 1, 3.2, 9.5 * w], toe: [X(-12) + 8, 1.7, 10 * w],
  };
  const body: Lump[] = [
    limb("hips", [X(-12), 16.5, 2.5], [X(-6), 17.5, 2.5], 13.6 * w, 13.8 * w, { part: "back", melt: 8, comb: [-1, -0.4, 0] }),
    limb("spine", [X(-3), 17.5, 1.5], [X(5), 17, 1.5], 14 * w, 13 * w, { part: "back", melt: 9, comb: [-1, -0.3, 0] }),
    limb("chest", [X(7), 16, 1], [X(12), 17, 1], 12.6 * w, 11.6 * w, { part: "back", melt: 8, comb: [-1, -0.3, 0] }),
    limb("chest", [X(13), 12, 0], [X(14), 11, 0], 8, 7.5, { part: "bib", melt: 6, comb: [-0.3, -1, 0] }),
    limb("spine", [X(-11), 10.5, 3], [X(7), 10.5, 2.5], 9.2 * w, 8.8 * w, { part: "belly", melt: 8, comb: [-1, -0.4, 0] }),
    limb("thighL", [f.thigh[0], 13, 7 * w], [f.knee[0] - 2, 9.5, 9 * w], 8.5 * w, 6 * w, { part: "back", melt: 6, comb: [-0.7, -0.7, 0] }),
    limb("armL", f.arm, f.elbow, 5, 3.6, { part: "leg", melt: 5, comb: [-0.4, -1, 0] }),
    limb("foreL", f.elbow, [f.wrist[0] - 0.5, 4.6, f.wrist[2]], 3.4, 2.1, { part: "leg", melt: 3, fur: 0.6 }),
    limb("pawL", f.wrist, [f.paw[0], 2.1, f.paw[2]], 1.9, 1.7, { part: "paw", melt: 1.4, fur: 0.3 }),
    limb("shinL", [f.knee[0], 7.5, f.knee[2]], [f.hock[0] + 1, 4, f.hock[2]], 3.8, 2.4, { part: "leg", melt: 3, fur: 0.6 }),
    limb("hockL", f.hock, [f.toe[0], 1.9, f.toe[2]], 2, 1.9, { part: "paw", melt: 1.5, fur: 0.3 }),
  ];
  f.tail.slice(0, 4).forEach((p, i) => body.push(limb(`tail${i + 1}`, [p[0] + (i ? 0 : 3), p[1], 0], f.tail[i + 1]!, slim ? 1.9 : 1.6, slim ? 1.7 : 1.4, { part: "tail", melt: 1.5, fur: 0.25 })));
  const [hw, hh] = l.head ?? [1, 1];
  const c: V3 = [f.head[0] + 7 * k, f.head[1] + 1.5 * k, 0];
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * k * (slim && x > 3 ? 1.12 : 1), c[1] + y * k * hh, z * k * hw];
  const r = (v: number) => v * k * mix(1, hw, 0.7);
  const cheek = slim ? 0.86 : 1;
  f.jaw = at(0, -3, 0);
  const head: Lump[] = [
    limb("neck", [X(9), 17, 0], [X(14), 18.5, 0], 11.4 * w, 10 * k, { part: "back", melt: 7, comb: [-1, -0.2, 0] }),
    ball("head", at(-1.5, 2.2, 2.4), r(8.8), { part: "skull", melt: 6, fur: 0.8, comb: [-1, 0, 0] }),
    // Cheeks with room for supper.
    limb("head", at(-4, -4.4, 6), at(2, -4.4, 4.6), r(7 * cheek), r(6 * cheek), { part: "cheek", melt: 5, fur: 0.8, comb: [-1, -0.3, 0.1] }),
    limb("head", at(3, 0.6, 0.8), at(10, -2.2, 0), r(6.8), r(3.6), { part: "bridge", melt: 4, fur: 0.45, comb: [-1, 0.4, 0] }),
    ball("head", at(9.4, -4, 1.9), r(2.9), { part: "muzzle", melt: 2.4, fur: 0.45, comb: [-1, -0.4, 0.4] }),
    limb("jaw", at(2, -6.8, 0), at(7.6, -7, 0), r(3.6), r(2.2), { part: "chin", melt: 2.4, fur: 0.5, comb: [-1, -0.4, 0] }),
    socket(at(5.2, 2.6, 9), r(2.2)),
  ];
  const es = (l.earSize ?? 1) * 0.9;
  const earFace = norm([0.8, 0.02, 0.6]);
  f.ear = at(-4, 9, 6);
  head.push(...leaf([at(-4, 8, 5.8), [at(-4, 9, 6)[0] - 0.8, at(0, 9, 0)[1] + 2.6 * es * k, at(0, 0, 7)[2]], [at(-4, 9, 6)[0] - 1.6, at(0, 9, 0)[1] + 5 * es * k, at(0, 0, 7.8)[2]]], [r(3.4 * es), r(4.4 * es), r(3.2 * es)], earFace, 0.27, 1.25 * k, 0.12));
  if (l.fur) for (const q of [...body, ...head]) if (q.fur > 0.7) q.fur *= mix(1, l.fur, 0.6);
  return { f, body, head, earFace, slim, eye: at(5, 2.4, 5.6), eyeR: 2.95 * k, nose: at(13.4, -1.6, 0) };
}

export function makeHamster(d: Dress, young: boolean): Animal {
  const l = lookOf("hamster", d.breed), c = coatOf("hamster", d.breed, d.colour);
  const k = young ? 1.14 : 1;
  const { f, body, head, earFace, slim, eye, eyeR, nose } = lumps(l, k);
  const tint = natural(c.tint ?? c.dark), dark = natural(c.dark), under = rgb(c.under), dwarf = d.breed === "winterwhite", robo = d.breed === "roborovski";
  const paint = dye({
    c, d, eye, eyeR, nose, noseR: 1.4 * k, ear: earFace, low: dwarf ? 13.5 : 12, headY: eye[1] - 1.5, bareEar: true, pinkFeet: true, grizzle: d.breed ? 0.45 : d.colour === "white" || d.colour === "cream" ? 0.05 : 0.25,
    marks: (s, o, { body: on, head: h, low, x, y, az }) => {
      let q = o;
      if (!d.breed && d.colour !== "white") {
        // The dark flash behind the cheek and the white one beside it.
        const cx = eye[0] - 8, flash = Math.exp(-(((x - cx - (y - 18) * 0.35) / 1.7) ** 2)) * smooth(8, 11, y) * smooth(24, 19, y) * smooth(6, 9, az);
        q = mix3(q, dark, flash * 0.75 * clamp(on + h));
        const pale = Math.exp(-(((x - cx + 4.4 - (y - 18) * 0.35) / 1.9) ** 2)) * smooth(20, 16, y) * smooth(6, 9, az);
        q = mix3(q, under, pale * 0.85 * clamp(on + h));
      }
      if (dwarf) {
        // Three pale arches along her side.
        const arch = 12.5 + 5 * Math.max(0, Math.cos((x - 1) * 0.33)) ** 2;
        q = mix3(q, under, on * smooth(arch + 1, arch - 1, y));
        q = mix3(q, tint, on * smooth(1, 0, low) * Math.exp(-(((y - arch - 1.8) / 1.2) ** 2)) * 0.35);
      }
      if (robo) {
        const b = len(sub([x, y, az], [eye[0] - 0.5, eye[1] + 4.6 * k, eye[2] - 0.6]));
        q = mix3(q, SNOW, smooth(3.4, 1.8, b) * clamp(h * 1.3));
        q = mix3(q, SNOW, clamp(s.is("cheek") * smooth(eye[1] + 1, eye[1] - 3, y) + s.is("muzzle")));
      }
      if (d.colour === "spot") {
        const blot = smooth(0.15, 0.4, Math.sin(x * 0.27 + 1.2) * Math.cos(y * 0.23 + az * 0.12)) * smooth(12, 17, y);
        q = mix3(q, tint, blot * 0.75 * clamp(on));
      }
      if (c.mark === "line") q = mix3(q, tint, smooth(slim ? 2 : 2.4, slim ? 0.9 : 1, az) * smooth(0.3, 0.7, s.n[1]) * clamp(on + s.is("skull") * smooth(eye[0] + 2, eye[0] - 3, x)) * 0.92);
      return q;
    },
  });
  const look = { layers: 13, length: 2.9, lay: 0.78, droop: 0.05, dense: 2.1, curl: 0 };
  const coats = [
    { coat: painted(skin(body, BONES, 1.45, 3), paint), look },
    { coat: painted(skin(head, BONES, 1, 2), paint), look: { ...look, dense: 2.3 } },
  ];
  const s = solid();
  gnawer(s, head, nose[1], 1.2 * k, rgb(c.nose));
  whiskers(s, [nose[0] - 2.6 * k, nose[1] - 1.7 * k, 3.2 * k], 14, 7, [0.92, 0.9, 0.87], 0.13);
  const pink = rgb(c.paw);
  toes(s, "tip", [f.paw[0] + 0.6, 1.9, f.paw[2]], 4, 2.8, 0.72, pink);
  toes(s, "toe", [f.toe[0] + 0.4, 1.7, f.toe[2]], 5, 3.4, 0.76, pink);
  const ec = light(d.eye ?? c.eye);
  const e: Eye = {
    bone: B.head!, p: eye, r: eyeR, out: 0.82, up: 0.12, iris: ec, iris2: ec, pupil: [0.72, 0.72, 1.1],
    top: 1.02, low: 0.86, lid: mix3(natural(c.base), [0.12, 0.08, 0.08], 0.5), rim: [0.05, 0.03, 0.03],
  };
  const eyes = pair(e);
  const size = (l.size ?? 1) * (young ? 0.68 : 1);
  return { coats, solids: [{ s }], eyes, size, pose: (p, t) => drowse(crouch(f, HAMSTER, p, t, size, 34), e, p.eye) };
}

export const HAMSTER: Crouch = {
  sit: stance({ x: -1, y: 0, rump: 0.42, chest: 0.55, neck: 0.35, head: 0.02, feet: [[-1, 1.5], [-1, 1.5], [4, 0], [4, 0]] }),
  // Asleep she is a ball, with her nose tucked in.
  lie: stance({ y: -0.5, rump: 0.04, chest: -0.12, neck: -0.42, head: -0.34, ears: 0.45, feet: [[4, 0], [3, 0], [-1, 0], [-1, 0]], wrist: [-0.3, -0.3] }),
  rear: stance({ x: -1, y: 1, rump: 0.98, chest: 1.12, neck: 0.8, head: 0.02, feet: [[0, 0], [0, 0], [4, 0], [4, 0]], splay: -0.8 }),
  dip: stance({ x: 1, rump: -0.04, chest: -0.12, neck: -0.45, head: -0.42, feet: [[1, 0], [0, 0], [0, 0], [0, 0]] }),
  hands: [8, -1.5, 0.7], melt: [0.95, 0.94, 1.08], hops: false, step: [6, 2.6], wave: [7, 12], back: 0.35,
};
