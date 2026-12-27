/** The dog: one skeleton stretched to each breed, her coat, and how she sits, lies, begs and trots. */
import { type Coat as Colours, coatOf, type Dress } from "../game/looks";
import { type Animal, collar, type Eye, type Paint, painted, rgb } from "./body";
import { B, BONES, type Frame, hold, stance, type Ways } from "./four";
import { lathe, orb, solid, tube } from "./gl";
import { clamp, grow, len, light, mix, mix3, move, noise, norm, smooth, sub, times, type V3 } from "./math";
import { ball, field, limb, type Lump, skin, type Spot } from "./sculpt";

type Ears = "drop" | "long" | "button";
type Tail = "plume" | "otter" | "pom" | "whip" | "stub";

/** What makes one breed another. Everything is a multiple of the plain dog, but for `leg`. */
interface Build {
  size: number;
  /** Height of her elbow. */
  leg: number;
  deep: number;
  long: number;
  wide: number;
  /** Thickness of her legs and paws. */
  bone: number;
  neck: number;
  head: number;
  skull: number;
  /** Length and thickness of her muzzle, and how steep the step between her eyes is. */
  muzzle: number;
  snout: number;
  stop: number;
  fur: number;
  ears: Ears;
  tail: Tail;
  curly?: boolean;
  /** Bigger eyes, for a puppy. */
  eyes?: number;
}

const PLAIN: Build = { size: 1, leg: 37, deep: 1, long: 1, wide: 1, bone: 1, neck: 1, head: 1.14, skull: 1, muzzle: 0.92, snout: 1, stop: 1, fur: 1.4, ears: "drop", tail: "plume" };
const BUILDS: Record<string, Build> = {
  labrador: { ...PLAIN, size: 1, leg: 35.5, deep: 1.06, wide: 1.12, bone: 1.16, neck: 1.12, head: 1.14, skull: 1.1, muzzle: 0.98, snout: 1.14, stop: 1.1, fur: 0.5, tail: "otter" },
  poodle: { ...PLAIN, size: 0.95, leg: 43, deep: 0.88, long: 0.88, wide: 0.92, bone: 0.88, neck: 0.86, head: 1.04, skull: 0.88, muzzle: 1.16, snout: 0.78, stop: 0.5, fur: 1.5, ears: "long", tail: "pom", curly: true },
  dachshund: { ...PLAIN, size: 0.96, leg: 16, deep: 0.82, long: 1.36, wide: 0.92, bone: 0.98, neck: 0.8, head: 0.96, skull: 0.88, muzzle: 1.16, snout: 0.8, stop: 0.35, fur: 0.32, ears: "long", tail: "whip" },
  jackrussell: { ...PLAIN, size: 0.76, leg: 35, deep: 0.94, long: 0.96, wide: 0.95, bone: 0.98, neck: 0.94, head: 1.28, skull: 1, muzzle: 0.86, snout: 0.9, stop: 0.8, fur: 0.5, ears: "button", tail: "stub" },
};

/** A puppy: big round head, short nose, short thick legs. */
const pup = (b: Build): Build => ({ ...b, size: b.size * 0.72, leg: b.leg * mix(0.8, 0.95, b.leg < 20 ? 1 : 0), long: b.long * 0.86, wide: b.wide * 1.1, bone: b.bone * 1.16, neck: b.neck * 0.98, head: b.head * 1.3, skull: b.skull * 1.09, eyes: 1.14, muzzle: b.muzzle * 0.68, snout: b.snout * 1.02, stop: mix(b.stop, 1.2, 0.5), fur: b.fur * 1.1 });

const TAILS: Record<Tail, number> = { plume: 10.5, otter: 9.5, pom: 6.6, whip: 9, stub: 4.6 };

export function dogFrame(b: Build): Frame {
  const L = b.leg, k = L / 37, D = b.deep;
  const up = (v: number) => L + (v - 37) * D;
  const hx = -28 * b.long, cx = 14 * b.long;
  const lx = mix(k, 1, 0.45), T = TAILS[b.tail];
  const front = (v: number) => cx + v * D;
  const nl = mix(1, D, 0.6);
  return {
    hips: [hx, up(62), 0], spine: [mix(hx, cx, 0.52), up(62), 0], chest: [cx, up(62), 0],
    neck: [front(11), up(65), 0], head: [front(11) + 14.5 * nl, up(65) + 20 * nl, 0], jaw: [front(11) + 14.5 * nl + 9 * b.head, up(65) + 20 * nl - 1.5 * b.head, 0],
    ear: [0, 0, 0],
    tail: [0, 1, 2, 3, 4].map((i) => [hx - 13 * D - i * T, up(66) - i * 0.4, 0] as V3),
    arm: [front(13), up(48), 7 * b.wide], elbow: [front(13) - 11 * lx, L - 1, 8 * b.wide], wrist: [front(13) - 6.5 * lx, 13 * mix(k, 1, 0.35), 8 * b.wide], paw: [front(13) - 4 * lx, 4 * b.bone, 8 * b.wide],
    thigh: [hx - 3 * D, up(56), 6.5 * b.wide], knee: [hx - 3 * D + 10.5 * lx, 36 * mix(k, 1, 0.12), 8.8 * b.wide], hock: [hx - 3 * D - 10 * lx, 18.5 * mix(k, 1, 0.22), 8.2 * b.wide], toe: [hx - 3 * D - 6 * lx, 4 * b.bone, 8.4 * b.wide],
  };
}

interface Face {
  eyeAt: V3;
  eyeR: number;
  nose: V3;
  /** A place on her head, in the measure of the plain dog. */
  at: (x: number, y: number, z: number) => V3;
}

function faceOf(f: Frame, b: Build): Face {
  const [jx, jy] = f.head;
  const K = b.head;
  const at = (x: number, y: number, z: number): V3 => [jx + (5 + (x > 8 ? 8 + (x - 8) * b.muzzle : x)) * K, jy + (4.5 + y) * K, z * K * (x > 8 ? b.snout : b.skull)];
  return { at, eyeAt: [jx + 13.1 * K, jy + (4.5 + 2.9) * K, 5.3 * K * mix(1, b.skull, 0.7)], eyeR: 2.4 * mix(1, K, 0.8) * (b.eyes ?? 1), nose: at(22 + (2.3 * b.snout) / b.muzzle, -1.1 + (1 - b.stop) * 0.6, 0) };
}

function lumps(f: Frame, b: Build, q: Face): { body: Lump[]; head: Lump[] } {
  const { at } = q;
  const D = b.deep, w = b.wide, t = b.bone, K = b.head;
  const [hx, hy] = f.hips, [cx, cy] = f.chest, [sx, sy] = f.spine;
  const oval = { flat: 0.8 * w, face: [0, 0, 1] as V3 };
  const poodle = !!b.curly;
  const N = b.neck;
  const body: Lump[] = [
    limb("hips", [hx - 5 * D, hy - 1.5 * D, 2.5], [hx + 7 * D, hy - 1.5 * D, 2], 12.4 * D, 12.6 * D, { part: "back", melt: 8, comb: [-1, -0.3, 0] }),
    limb("spine", [sx - 12 * b.long, sy - 2 * D, 0], [sx + 6 * b.long, sy - 3.4 * D, 0], 12.6 * D, 14.8 * D, { part: "back", melt: 10, comb: [-1, -0.3, 0], ...oval, flat: 0.86 * w }),
    limb("chest", [cx - 4 * D, cy - 7.6 * D, 0], [cx + 9 * D, cy - 8 * D, 0], 18 * D, 16.8 * D, { part: "back", melt: 10, comb: [-1, -0.35, 0], ...oval }),
    limb("chest", [cx + 15 * D, cy - 8 * D, 0], [cx + 17.5 * D, cy - 14 * D, 0], 10 * D, 8 * D, { part: "bib", melt: 8, fur: 1.4, comb: [-0.2, -1, 0] }),
    limb("spine", [sx - 7 * b.long, sy - 8 * D, 0], [cx, cy - 16.5 * D, 0], 5.8 * D, 8 * D, { part: "belly", melt: 7, fur: 1.3, comb: [-0.7, -0.8, 0] }),
    // Shoulder blade, and the neck that rises out of it.
    limb("chest", [cx + 3 * D, cy + 3 * D, 5 * w], [f.arm[0], f.arm[1] + 1, 7.4 * w], 7 * D, 8 * D, { part: "back", melt: 7, comb: [-0.6, -0.9, 0] }),
    limb("neck", [f.neck[0] - 6 * D, f.neck[1] - 6 * D, 0], [mix(f.neck[0], f.head[0], 0.8), mix(f.neck[1], f.head[1], 0.8), 0], 14 * D * mix(1, N, 0.6), 9.6 * N, { part: "neck", melt: 9, fur: 1.25, comb: [-0.7, -0.75, 0] }),
    // Fore leg.
    limb("armL", [f.arm[0] - 1, f.arm[1], 6.6 * w], [f.elbow[0] + 0.5, f.elbow[1] + 1, 7.6 * w], 7.6 * mix(D, t, 0.5), 5.5 * t, { part: "leg", melt: 6, comb: [-0.4, -1, 0] }),
    limb("foreL", f.elbow, f.wrist, 5 * t, 3.9 * t, { part: "leg", fur: 0.6, melt: 4 }),
    limb("pawL", f.wrist, [f.paw[0] - 0.8, f.paw[1] + 0.4, f.paw[2]], 3.9 * t, 4 * t, { part: "paw", fur: 0.45, melt: 3 }),
    // Hind leg: a heavy thigh, a slim hock.
    limb("thighL", [f.thigh[0] - 1.5, f.thigh[1] - 1, 5.6 * w], [f.knee[0] - 3.5, f.knee[1] + 3, 8 * w], 12.4 * mix(D, 1, 0.2), 7.6 * t, { part: "thigh", melt: 8, comb: [-0.6, -0.9, 0] }),
    limb("shinL", [f.knee[0] - 1.5, f.knee[1], 8.4 * w], f.hock, 6.4 * t, 3.6 * t, { part: "leg", fur: 0.7, melt: 5 }),
    limb("hockL", f.hock, [f.toe[0] - 1.5, f.toe[1] + 1, f.toe[2]], 3.5 * t, 3.6 * t, { part: "leg", fur: 0.45, melt: 3 }),
  ];
  // Paws of four round toes.
  for (const [bone, p] of [["tipL", f.paw], ["toeL", f.toe]] as const) {
    for (const [dx, dz, r] of [[2.6, -3, 2.3], [5, -1.1, 2.6], [5, 1.2, 2.6], [2.6, 3.1, 2.3]] as const) body.push(limb(bone, [p[0] - 1.6, 3.3 * t, p[2] + dz * 0.6 * t], [p[0] + dx * t, 2.7 * t, p[2] + dz * t], 3 * t, r * t, { part: "paw", fur: 0.3, melt: 1.3 }));
  }
  const T = TAILS[b.tail];
  const thick: Record<Tail, [number, number, number]> = { plume: [4, 2.8, 1.9], otter: [5.8, 2, 1.1], pom: [2.8, 2.5, 0.35], whip: [3.9, 1.2, 1], stub: [3.4, 2, 1] };
  const [r0, r1, tf] = thick[b.tail];
  f.tail.forEach((p, i) => {
    const n = f.tail[i + 1] ?? [p[0] - T, p[1] - 0.4, 0];
    body.push(limb(`tail${i + 1}`, [p[0] + (i ? 0 : 8 * D), p[1] - (i ? 0 : 1.5), 0], n as V3, mix(r0, r1, i / 5) + (i ? 0 : 1.2), mix(r0, r1, (i + 1) / 5), { part: "tail", melt: i ? 1.5 : 6, fur: tf, comb: [-1, -0.15, 0] }));
  });
  if (poodle) {
    // Clipped into shapes: a round chest, cuffs above bare paws, a ball on the tail.
    body.push(
      limb("chest", [cx + 1, cy - 4 * D, 3], [cx + 12 * D, cy - 7 * D, 2.5], 17.2 * D, 13.6 * D, { part: "curl", melt: 6, fur: 1.5 }),
      limb("neck", [f.neck[0], f.neck[1] + 1, 0], [mix(f.neck[0], f.head[0], 0.7), mix(f.neck[1], f.head[1], 0.7), 0], 11.4, 10.4, { part: "curl", melt: 6, fur: 1.4 }),
      limb("foreL", [f.elbow[0], f.elbow[1] - 6, f.elbow[2]], [f.wrist[0], f.wrist[1] + 2, f.wrist[2]], 5.6, 7.6, { part: "curl", melt: 3, fur: 1.3 }),
      limb("shinL", [mix(f.knee[0], f.hock[0], 0.6), mix(f.knee[1], f.hock[1], 0.6), 8.4 * w], [f.hock[0] - 0.5, f.hock[1] - 1, f.hock[2]], 6, 7.2, { part: "curl", melt: 3, fur: 1.3 }),
      ball("tail5", [f.tail[4]![0] - 3, f.tail[4]![1], 0], 6.8, { part: "curl", melt: 1.5, fur: 1.4 }),
    );
  }

  const s = b.stop, z0 = b.snout;
  const head: Lump[] = [
    limb("neck", [mix(f.neck[0], f.head[0], 0.3), mix(f.neck[1], f.head[1], 0.3), 0], [f.head[0] + 0.5, f.head[1], 0], 9.6 * N, 8.9 * mix(N, K, 0.5), { part: "neck", melt: 7, fur: 1, comb: [-0.7, -0.75, 0] }),
    ball("head", at(-0.5, 0.6 + s * 0.6, 2.4), 9.3 * K, { part: "skull", melt: 6, fur: 0.5, comb: [-1, 0.1, 0] }),
    ball("head", at(4.6, 3.4 + s * 0.4, 4), 5.2 * K, { part: "skull", melt: 5, fur: 0.4, comb: [-1, 0.4, 0] }),
    ball("head", at(2.6, -3.6, 4.2), 6.1 * K, { part: "cheek", melt: 5, fur: 0.6, comb: [-1, -0.4, 0.1] }),
    // Muzzle: the bridge of her nose, the lips, the chin.
    limb("head", at(6.5, 1.4 - s * 0.7, 0), at(22, -1.6 + (1 - s) * 0.6, 0), 4.9 * K * mix(1, z0, 0.6), 3.4 * K * z0, { part: "bridge", melt: 4, fur: 0.22, comb: [-1, 0.25, 0] }),
    limb("head", at(8, -4, 1.9), at(20, -3.9, 1.9), 4.2 * K * z0, 3.4 * K * z0, { part: "muzzle", melt: 3, fur: 0.25, comb: [-1, -0.45, 0.1] }),
    limb("jaw", at(4, -7.2, 0), at(17.4, -7.4, 0), 4.3 * K * mix(1, z0, 0.6), 2.5 * K * z0, { part: "chin", melt: 1.4, fur: 0.3, comb: [-1, -0.4, 0] }),
    // The hollow each eye sits in.
    ball("head", [q.eyeAt[0] + 2.4 * K, q.eyeAt[1] + 0.1, q.eyeAt[2] + 1.9 * K], 1.7 * K, { carve: true, melt: 2.8 }),
  ];
  const side: V3 = norm([0.2, 0.3, 1]);
  const ear = (from: V3, to: V3, a: number, c: number, more: object = {}) => head.push(limb("earL", from, to, a * K, c * K, { part: "ear", flat: 0.3, face: side, melt: 1.6, fur: 0.45, comb: norm(sub(to, from)), ...more }));
  const e = (x: number, y: number, z: number): V3 => [f.head[0] + (5 + x) * K, f.head[1] + (4.5 + y) * K, z * K * b.skull];
  if (b.ears === "drop") {
    f.ear = e(-3.5, 6.5, 7);
    ear(e(-4, 6, 6.8), e(-2, 2.6, 11.6), 4.4, 5.8, { melt: 2 });
    ear(e(-2, 2.6, 11.6), e(1.4, -7.6, 12.6), 5.8, 2.6, { fur: b.fur > 1 ? 0.7 : 0.4, melt: 1.2 });
  } else if (b.ears === "long") {
    f.ear = e(-2.5, 4.5, 8);
    ear(e(-3, 4.6, 7.4), e(-1.6, -2, 11.4), 4, 5.4, { melt: 2.4 });
    ear(e(-1.6, -2, 11.4), e(0.4, -11.5, 11.6), 5.4, 4.6, poodle ? { part: "ear", fur: 1.5, flat: 0.45 } : {});
  } else {
    // Stands up, then folds over to the front.
    f.ear = e(-1, 7.5, 6.4);
    ear(e(-1.8, 6.4, 5.6), e(-0.8, 9, 7.8), 4.1, 3.2, { melt: 2.2, face: norm([0.55, 0, 1]), flat: 0.34 });
    ear(e(0, 9.2, 8.4), e(6.4, 0.6, 12), 4.3, 0.6, { face: norm([0.4, 0.35, 1]), flat: 0.34, melt: 1.4 });
  }
  if (poodle) {
    head.push(
      limb("head", e(-3.5, 8.5, 0), e(2.5, 9, 0), 8.8 * K, 7.8 * K, { part: "curl", melt: 4, fur: 1.5, comb: [-0.2, 1, 0] }),
      ball("head", e(-6, 2, 0), 9.6 * K, { part: "curl", melt: 5, fur: 1.3, comb: [-1, 0, 0] }),
    );
  }
  for (const v of [...body, ...head]) if (v.fur > 0.5 && !poodle) v.fur *= mix(b.fur, 1, v.part === "skull" || v.part === "cheek" ? 0.4 : 0.05);
  return { body, head };
}

/** Height of the edge of her upper lip: it parts under the nose, falls to both sides, and turns up at the corner. `hz` is how far out. */
const lipLine = (hx: number, hz: number, b: Build, q: Face) => q.at(14, -7 - (b.snout - 1) * 3 + smooth(12, 19, 8 + (hx - 8) / b.muzzle) * clamp(1 - hz / (4.6 * b.snout)) * 2.7 + smooth(12, 7.5, hx) * 1.3, 0)[1];

/** Warm light makes browns look orange, so they start out a little deeper. */
const deeper = (hex: string): V3 => {
  const o = rgb(hex), k = smooth(0.2, 0.5, (o[0] - o[2]) / o[0]), m = k * smooth(0.95, 0.5, o[0]);
  const g = (o[0] + o[1] + o[2]) / 3;
  const e = mix3(o, [g, g, g], m * 0.16);
  return [e[0] * (1 - m * 0.2), e[1] * (1 - m * 0.2 - k * 0.035), e[2] * (1 - m * 0.18)];
};

/** Her coat: plain, tan points on dark, or patches on white, with the white markings a child can add. */
function painter(f: Frame, b: Build, c: Colours, d: Dress, q: Face) {
  const base = deeper(c.base), pale = deeper(c.light), dark = deeper(c.dark), under = deeper(c.under), paw = deeper(c.paw), ear = deeper(c.ear);
  const tint = deeper(c.tint ?? c.dark), white: V3 = [0.97, 0.955, 0.93];
  const all = d.mark === "all", socks = all || d.mark === "socks", bib = all || d.mark === "bib", blaze = all || d.mark === "blaze";
  const points = c.paw !== c.base, patches = c.mark === "patches";
  const K = b.head;
  const { eyeAt, eyeR, nose } = q;
  const gum: V3 = [0.12, 0.07, 0.07];
  return (s: Spot): Paint => {
    const [x, y, z] = s.p;
    const az = Math.abs(z);
    const n1 = noise(x * 0.1, y * 0.1, z * 0.1), n2 = noise(x * 0.35 + 9, y * 0.35, z * 0.35);
    const muz = s.is("muzzle"), chin = s.is("chin"), bridge = s.is("bridge"), er = s.is("ear"), curl = s.is("curl");
    const legs = s.is("leg"), pw = s.is("paw"), tail = s.is("tail"), chest = s.is("bib"), belly = s.is("belly"), neck = s.is("neck");
    const onHead = s.is("skull") + s.is("cheek") + bridge + muz + chin;
    const hx = (x - f.head[0]) / K - 5, hy = (y - f.head[1]) / K - 4.5, hz = az / K;
    const top = smooth(-0.2, 0.9, s.n[1]);
    let o = mix3(base, pale, clamp(0.02 + n1 * 0.16 + (1 - top) * 0.1));
    o = mix3(o, dark, clamp(top * 0.34 + 0.06 * n2) * (patches ? 0.35 : 1) * (1 - er));
    o = mix3(o, ear, smooth(0.25, 0.65, er));
    const front = smooth(-0.1, 0.55, s.n[0]) * smooth(12, 7, az);
    const low = clamp(belly * 1.1 * smooth(0.2, -0.6, s.n[1]) + chest * 0.8 * front);
    if (points) {
      // Tan spots over the eyes, on cheeks and muzzle, two on the chest, and the lower legs.
      const brow = smooth(2.6, 1.3, len([hx - 7.4, hy - 7, hz - 3.4]));
      const jowl = clamp(muz * 1.2 + chin + s.is("cheek") * smooth(-2, -5, hy + (hx - 3) * -0.25)) * smooth(-0.2, -1.8, hy - bridge * 2);
      const two = smooth(5.5, 3.5, len([(y - f.arm[1] + 1) * 0.8, az - 5.5, 0])) * smooth(0.3, 0.6, s.n[0]) * (chest + s.is("back") + neck);
      const limbs = Math.max(pw, legs * smooth(f.elbow[1] + 1, f.elbow[1] - 5, y + n1 * 3));
      o = mix3(o, under, clamp(Math.max(brow, jowl, two, limbs, belly * smooth(-0.3, -0.9, s.n[1]) * 0.6, tail * smooth(-0.2, -0.8, s.n[1]) * smooth(f.tail[2]![0], f.tail[0]![0], x) * 0.8) * 0.95));
    } else {
      o = mix3(o, under, clamp(low * 0.85 + (muz + chin) * 0.4 + s.is("thigh") * smooth(-0.3, -0.9, s.n[0]) * 0.5 + tail * smooth(-0.1, -0.8, s.n[1]) * 0.5));
    }
    if (patches) {
      // Color over both eyes with a white line between, one patch on her side, one by the tail.
      const line = 2.2 + smooth(2, 9, hy) * -0.8 + n2 * 0.8;
      const mask = clamp(s.is("skull") * 1.2 + s.is("cheek") + er * 2 + neck * 0.6 * smooth(-5, -8, hx)) * smooth(line, line + 0.9, hz) * smooth(10.5, 8.6, hx + n2) * smooth(-8.5, -6.5, hy - n1 * 2);
      const wob = noise(x * 0.16, y * 0.16, z * 0.1 + 4) * 9 - 4.5;
      const spot = (p: V3, r: number) => smooth(1.2, -1.2, len(sub(s.p, p)) - r - wob);
      const D = b.deep;
      const side = Math.max(spot([f.hips[0] - 9 * D, f.hips[1] + 8 * D, 0], 15 * D), spot([f.spine[0] + 5, f.spine[1] + 5 * D, 14], 12 * D), tail * smooth(f.tail[3]![0], f.tail[1]![0], x)) * (1 - legs) * (1 - onHead);
      o = mix3(o, tint, clamp(Math.max(mask, side)) * 0.96);
      if (er > 0.4) o = mix3(o, ear, smooth(0.4, 0.8, er));
      o = mix3(o, dark, legs * smooth(0.72, 0.8, n2) * 0.4);
    } else if (!points && c.paw === c.base) o = mix3(o, mix3(paw, pale, 0.4), pw * 0.3);
    if (socks) o = mix3(o, white, clamp(pw + legs * smooth(f.wrist[1] + 9, f.wrist[1] + 4, y + n1 * 4)));
    if (bib) o = mix3(o, white, clamp((chest * 1.4 + neck * 0.8 + (curl > 0.4 && onHead < 0.3 ? 0.8 : 0)) * smooth(0.25, 0.6, s.n[0]) * smooth(11, 7, az + n1 * 4)) * (onHead > 0.5 ? 0 : 1));
    if (blaze) o = mix3(o, white, clamp(onHead * 1.3) * smooth(1, 0, hz - 1.3 - bridge * 0.6 - smooth(8, 16, hx) * 3.2 - n2 * 0.5) * smooth(-0.35, 0.05, s.n[1] + s.n[0]) * smooth(-7, -5, hy));

    let furry = 1, long = 1, shine = b.curly ? 0.5 : 1;
    if (b.curly) {
      // Curls bunch up; face, feet and the root of the tail are clipped short.
      const bump = noise(x * 0.42, y * 0.42, z * 0.42 + 5);
      long = mix(0.7, 1.35, bump);
      o = mix3(o, dark, (1 - bump) * 0.28);
      const bare = clamp(muz + bridge + chin + pw * 1.3 + s.is("cheek") * smooth(-1, 3, hx) + tail - curl * 1.5);
      long *= mix(1, 0.14, bare);
    } else if (b.fur > 1) {
      // Longer hair behind her legs, on her thighs and under the tail.
      long = 1 + legs * smooth(-0.2, -0.8, s.n[0]) * smooth(10, 18, y) * 1.4 + s.is("thigh") * smooth(-0.2, -0.8, s.n[0]) * 1.1 + tail * smooth(0, -0.8, s.n[1]) * 0.5;
    }
    // Dark rims around the eyes and lips, and short hair near them.
    const e = len(sub([x, y, az], eyeAt));
    const rim = smooth(eyeR + 1, eyeR + 0.2, e);
    o = mix3(o, [0.075, 0.055, 0.05], rim * 0.95);
    long *= mix(1, 0.1, smooth(eyeR + 3.6, eyeR + 0.6, e));
    if (rim > 0.5) furry = 0;
    long *= mix(1, 0.15, smooth(9 * K, 3, len(sub([x, y, z], nose))));
    const seam = clamp((muz + chin) * 1.4) * smooth(1.3, 0.3, Math.abs(y - lipLine(hx, hz, b, q)));
    o = mix3(o, gum, seam * 0.3);
    return { c: o, furry, long, shine };
  };
}

const R = (a: number, p: V3, o: V3, m: V3): V3 => {
  const x = p[0] - o[0], y = p[1] - o[1];
  return [m[0] + Math.cos(a) * x - Math.sin(a) * y, m[1] + Math.sin(a) * x + Math.cos(a) * y, 0];
};
const far = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Finds the angle between lo and hi where `v` crosses zero. */
function seek(lo: number, hi: number, v: (a: number) => number) {
  const up = v(hi) > v(lo);
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (v(m) > 0 === up) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

/** How this breed holds herself, worked out from the length of her legs and back so that she always meets the floor. */
export function dogWays(f: Frame, b: Build, nose: V3): Ways {
  const D = b.deep, T = TAILS[b.tail];
  const trunk = (x: number, y: number, rump: number, chest: number) => {
    const hip: V3 = [f.hips[0] + x, f.hips[1] + y, 0];
    const mid = R(rump, f.spine, f.hips, hip), top = R(mix(rump, chest, 0.5), f.chest, f.spine, mid);
    return { hip, arm: R(chest, f.arm, f.chest, top), neck: R(chest, f.neck, f.chest, top), tail: R(rump, f.tail[0]!, f.hips, hip), thigh: R(rump, f.thigh, f.hips, hip) };
  };
  const upper = far(f.arm, f.elbow), lower = far(f.elbow, f.wrist), foot = far(f.wrist, f.paw);
  const reach = f.wrist[1] + (upper + lower) * 0.985;
  const hind = far(f.hock, f.toe);
  const thighL = far(f.thigh, f.knee), shinL = far(f.knee, f.hock);
  /** Where the heel goes, seen from the hip joint, so that the knee stands `rise` above that joint. */
  const heelAt = (hip: V3, rise: number) => seek(-14, 14, (x) => {
    const dx = x, dy = 4.6 - hip[1], l = Math.hypot(dx, dy);
    const m = clamp(l, Math.abs(thighL - shinL) + 0.4, thighL + shinL);
    return Math.sin(Math.atan2(dy, dx) + Math.acos(clamp((thighL * thighL + m * m - shinL * shinL) / (2 * thighL * m), -1, 1))) * thighL - rise;
  }) + hip[0] + hind - f.toe[0];
  /** A tail that sinks to the floor and lies along it. */
  const floor = (y: number) => [0, 1, 2, 3, 4].map((i) => {
    const a = Math.asin(clamp(((b.tail === "plume" ? 7 : 4.4) - i * 0.35 - y) / T, -0.95, 0.6));
    y += Math.sin(a) * T;
    return a;
  });
  const up = b.tail === "pom" || b.tail === "stub";

  // Sitting: rump on the floor, fore legs straight, so her back is as steep as her legs are long.
  const sy = 15 * D + 2 - f.hips[1];
  const rump = seek(0.05, 1.15, (a) => trunk(8, sy, a, a * 0.84).arm[1] - reach);
  const sit = trunk(8, sy, rump, rump * 0.84);
  const seat = sit.arm[0] - f.paw[0] + 1.5;
  const heel = Math.min(sit.thigh[0] + hind + 7 * D - f.toe[0], heelAt(sit.thigh, 9 * D));

  // Lying like a sphinx: chest on the floor, forearms flat in front.
  const ly = 1.2 + 23 * D - f.chest[1];
  const lie = trunk(0, ly, -0.03, 0.02);
  const tuck = Math.min(lie.thigh[0] + hind + 5 * D - f.toe[0], heelAt(lie.thigh, 3 * D));
  const drop = lie.arm[1] - 4.4 * b.bone;
  const paws = lie.arm[0] - Math.sqrt(Math.max(0, upper * upper - drop * drop)) + lower * 0.99 + foot * 0.95 - f.paw[0];

  // Begging: up on her haunches, paws folded in front of her chest.
  const by = 17 * D + 1 - f.hips[1];
  const beg = trunk(4, by, 1.2, 1.26);
  const folded = [beg.arm[0] + lower * 0.72 + 1 - f.paw[0], beg.arm[1] - upper * 0.5 - foot * 0.8 - f.paw[1]] as [number, number];

  // Nose down to the bowl.
  const low = b.leg < 25;
  const bow = clamp((f.neck[1] - 40) / 26) * -0.34;
  const dipped = trunk(-3, f.hips[1] > 45 ? -6 : -1, bow * 0.35, bow);
  const nod = low ? -0.6 : -0.95;
  const neck = seek(-2.5, -0.1, (a) => R(nod, nose, f.head, R(a, f.head, f.neck, dipped.neck))[1] - 11);

  const rest: Record<Tail, number[]> = { plume: [0.25, 0.45, 0.75, 1.05, 1.3], otter: [-0.35, -0.2, 0, 0.12, 0.2], pom: [1.1, 1.2, 1.25, 1.3, 1.3], whip: [-0.12, 0.02, 0.12, 0.22, 0.3], stub: [0.95, 1.05, 1.1, 1.15, 1.15] };
  const stand = rest[b.tail];
  return {
    stand: stance({ tail: stand }),
    sit: stance({ x: 8, y: sy, rump, chest: rump * 0.84, neck: 0.22, head: 0.02, tail: up ? [0.15, 0.4, 0.6, 0.75, 0.85] : floor(sit.tail[1]), curl: up ? 0 : 0.16, feet: [[seat, 0], [seat, 0], [heel, 0], [heel, 0]], heel: [1, 1], splay: 1.4 }),
    lie: stance({ x: 0, y: ly, rump: -0.03, chest: 0.02, neck: 0.1, head: 0.02, tail: up ? [0.3, 0.5, 0.65, 0.8, 0.9] : floor(lie.tail[1]), curl: up ? 0 : 0.3, feet: [[paws, -0.4], [paws, -0.4], [tuck, 0], [tuck, 0]], heel: [1, 1], wrist: [-1.2, -1.2], splay: 3 }),
    rear: stance({ x: 4, y: by, rump: 1.2, chest: 1.26, neck: 0.72, head: 0.06, tail: up ? [-0.1, 0.2, 0.4, 0.6, 0.7] : floor(beg.tail[1]), curl: up ? 0 : 0.1, feet: [folded, [folded[0] - 1, folded[1] - 1.5], [beg.thigh[0] + hind + 6 * D - f.toe[0], 0], [beg.thigh[0] + hind + 6 * D - f.toe[0], 0]], wrist: [0.75, 0.75], heel: [1, 1], splay: 1.5 }),
    dip: stance({ x: -3, y: low ? -1 : -6, rump: bow * 0.35, chest: bow, neck, head: nod, tail: stand.map((v) => v * 0.6), feet: [[low ? 0 : 5, 0], [low ? 0 : -3, 0], [-2, 0], [0, 0]], splay: 0.6 }),
    step: [low ? 7 : 13 * (b.leg / 37), low ? 4 : 8, 0.9],
    wave: [low ? 9 : 17, low ? 13 : b.leg * 0.9],
  };
}

/** Her tongue has a bone of its own, so it can slide out. */
const TONGUE = BONES.length;

export function makeDog(d: Dress, young: boolean): Animal {
  const b0 = BUILDS[d.breed] ?? PLAIN, b = young ? pup(b0) : b0;
  const c = coatOf("dog", d.breed, d.colour);
  const f = dogFrame(b);
  const q = faceOf(f, b);
  const { body, head } = lumps(f, b, q);
  const paint = painter(f, b, c, d, q);
  const look = b.curly
    ? { layers: 15, length: 3, lay: 0.25, droop: 0, dense: 1.5, curl: 1.5 }
    : { layers: Math.round(clamp(8 + b.fur * 5, 9, 17)), length: 3.1, lay: b.fur > 1 ? 0.78 : 0.86, droop: b.fur > 1 ? 0.35 : 0.1, dense: b.fur > 1 ? 1.5 : 1.8, curl: 0 };
  const coats = [
    { coat: painted(skin(body, BONES, 2.35, 4), paint), look },
    { coat: painted(skin(head, BONES, 1.25, 2.4), paint), look: { ...look, dense: b.curly ? 1.5 : 2.1 } },
  ];
  const { nose, at, eyeAt, eyeR } = q;
  const K = b.head, z0 = mix(1, b.snout, 0.7) * K;
  const s = solid();
  const nc = mix3(rgb(c.nose), [0.05, 0.04, 0.04], 0.35);
  const H = B.head!;
  // Wet nose: a broad pad, two wings, dark nostrils, and the groove down to her lip.
  orb(s, [nose[0], nose[1] + 0.3 * z0, 0], [2 * z0, 1.95 * z0, 2.7 * z0], nc, 0.85, H, 1, 14);
  for (const k of [1, -1]) {
    orb(s, [nose[0] + 0.1 * z0, nose[1] - 0.35 * z0, 1.55 * z0 * k], [1.7 * z0, 1.45 * z0, 1.45 * z0], nc, 0.85, H, 1, 10);
    orb(s, [nose[0] + 1.35 * z0, nose[1] - 0.3 * z0, 1.35 * z0 * k], [0.55 * z0, 0.62 * z0, 0.62 * z0], [0.02, 0.015, 0.015], 0.1, H, 1, 8);
  }
  tube(s, [[nose[0] + 0.7 * z0, nose[1] - 1.2 * z0, 0], [nose[0] - 0.1 * z0, nose[1] - 3.6 * z0, 0]], [0.4 * z0, 0.3 * z0], mix3(nc, [0.03, 0.02, 0.02], 0.5), 0.3, H, 6);
  // Lips: a thin dark line that follows the skin, and the inside of her mouth, which opens between head and jaw.
  const lips: V3[] = [];
  const edge = (from: V3, way: V3) => {
    let r = 0, p = from;
    for (; r < 14 * K; r += 0.12) {
      const x = from[0] + way[0] * r;
      p = [x, lipLine((x - f.head[0]) / K - 5, (from[2] + way[2] * r) / K, b, q), from[2] + way[2] * r];
      if (field(head, ...p) > 0) break;
    }
    lips.push([p[0] + way[0] * 0.25, p[1], p[2] + way[2] * 0.25]);
  };
  for (let i = 0; i < 7; i++) edge(at(17, 0, 0), [Math.cos((i / 7) * Math.PI * 0.5), 0, Math.sin((i / 7) * Math.PI * 0.5)]);
  for (let i = 0; i <= 8; i++) edge(at(17 - i * 1.05, 0, 0), [0, 0, 1]);
  const row: V3[] = [...lips.slice(1).reverse().map((p) => [p[0], p[1], -p[2]] as V3), ...lips];
  tube(s, row, row.map((_, i) => mix(0.07, 0.21, clamp(Math.min(i, row.length - 1 - i) / 6)) * z0), [0.09, 0.06, 0.06], 0.3, H, 6);
  const inside = solid();
  row.forEach((p, i) => {
    const a = row[Math.max(0, i - 1)]!, c1 = row[Math.min(row.length - 1, i + 1)]!;
    const n = norm([c1[2] - a[2], 0, a[0] - c1[0]]);
    for (const bone of [H, B.jaw!]) {
      inside.pos.push(p[0] + n[0] * 0.35 * K, p[1], p[2] + n[2] * 0.35 * K);
      inside.nor.push(...n);
      inside.col.push(0.2, 0.035, 0.035, 1);
      inside.how.push(0.12, 0.3, 0, bone);
    }
    if (i) inside.tris.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2);
  });
  // Her tongue lies on the jaw and hangs over the lip in front.
  const front = lips[0]!, gape: V3 = at(12, 0, 0);
  const pink: V3 = [0.84, 0.44, 0.47];
  const blade = [0, 0.25, 0.5, 0.7, 0.85, 0.95, 1].map((u) => {
    const x = mix(gape[0], front[0] + 1.3 * K, Math.min(1, u * 1.4)), y = front[1] + 0.2 * K - smooth(0.6, 1, u) * 5 * K;
    const wide = 2.5 * z0 * (u > 0.8 ? Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.2) ** 2)) : 1), thick = 0.65 * K * (u === 1 ? 0 : 1);
    return Array.from({ length: 14 }, (_, i) => {
      const q1 = (i / 14) * Math.PI * 2, n = Math.sin(q1) * thick - (Math.abs(Math.cos(q1)) < 0.3 && Math.sin(q1) > 0 ? 0.35 * K : 0);
      const slope = smooth(0.55, 1, u) * 1.1;
      return [x + Math.sin(slope) * n, y + Math.cos(slope) * n, -Math.cos(q1) * wide] as V3;
    });
  });
  lathe(s, blade, pink, 0.65, TONGUE);
  if (d.wear) {
    const u = 0.52, r = mix(12.4 * b.deep, 9.6 * b.neck, 0.62) + Math.min(b.fur, 1.3) * 1.1 + (b.curly ? 2.2 : 0);
    collar(s, [mix(f.neck[0], f.head[0], u), mix(f.neck[1], f.head[1], u), 0], -0.63, r, r * 0.97, d.wear, B.neck!, 1.7);
  }
  const eyeC = light(d.eye ?? c.eye);
  const e: Eye = {
    bone: H, p: eyeAt, r: eyeR, out: 0.42, up: 0.04, iris: mix3(eyeC, [0.05, 0.02, 0.01], d.eye ? 0.2 : 0.62), iris2: mix3(eyeC, [0.12, 0.05, 0.015], 0.4), pupil: [0.5, 0.5, 0.99],
    top: 0.46, low: 0.5, lid: mix3(mix3(c.mark === "patches" ? rgb(c.tint!) : rgb(c.base), rgb(c.dark), 0.3), [0.06, 0.045, 0.04], 0.55), rim: [0.05, 0.04, 0.04],
  };
  const eyes = [e, { ...e, p: [eyeAt[0], eyeAt[1], -eyeAt[2]] as V3, out: -e.out }];
  const ways = dogWays(f, b, nose);
  return {
    coats, solids: [{ s }, { s: inside, both: true }], eyes, size: b.size,
    pose: (p, t) => {
      const h = hold(f, ways, p, t, b.size, f.hips[1] * 1.15);
      const out = smooth(0.08, 0.32, p.beak);
      const j = at(9, -6.6, 0), g = Math.max(0.01, out);
      h.bones[TONGUE] = times(h.bones[B.jaw!]!, times(move(...j), times(grow(g), move(-j[0], -j[1], 0))));
      return h;
    },
  };
}
