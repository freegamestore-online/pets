/** One finished animal, and how she is put on the screen. */
import { type Coat, type Easel, type EyeLook, type FurLook, type Lamp, packed, lathe, orb, type Solid, solid } from "./gl";
import { at, grow, type M4, mix, move, mul, times, turn, type V3 } from "./math";
import type { Pose } from "../game/art";
import type { Posed } from "./four";
import type { Skin, Spot } from "./sculpt";

export interface Paint {
  /** Colour, 0 to 1, as a hex would say it. */
  c: V3;
  /** 1 is fur, 0 is bare skin. */
  furry?: number;
  shine?: number;
  /** Times the length of her fur here. */
  long?: number;
}

export const rgb = (hex: string): V3 => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function painted(made: { skin: Skin; spots: (i: number) => Spot }, paint: (s: Spot) => Paint): Coat {
  const { skin, spots } = made;
  const col = new Uint8Array(skin.n * 4), shine = new Float32Array(skin.n);
  for (let i = 0; i < skin.n; i++) {
    const p = paint(spots(i));
    for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.max(0, Math.min(255, Math.round(p.c[c]! * 255)));
    const furry = p.furry ?? 1;
    col[i * 4 + 3] = Math.round(furry * 255);
    shine[i] = p.shine ?? 1;
    skin.fur[i]! *= (p.long ?? 1) * (furry < 0.05 ? 0 : 1);
  }
  return { skin, col, shine };
}

export interface Eye extends EyeLook {
  /** Lids: how high the upper and how low the lower one stand when she is awake, in radians, and their colour. */
  top: number;
  low: number;
  lid: V3;
  rim: V3;
}

export interface Made {
  coats: { coat: Coat; look: FurLook }[];
  solids: { s: Solid; both?: boolean; see?: boolean }[];
  eyes: Eye[];
  /** Times this, to game units. */
  size: number;
}

/** What the game asks of any animal: how she looks when she holds herself like this. */
export interface Animal extends Made {
  pose: (p: Pose, t: number) => Posed;
}

/** A collar: a flat band around `p`, leaning by `tilt`, `ry` by `rz` wide, with a round tag in front. */
export function collar(s: Solid, p: V3, tilt: number, ry: number, rz: number, tint: string, bone: number, wide = 1.5) {
  const m = times(move(...p), turn(0, 0, tilt));
  const rings: V3[][] = [];
  for (const [y, r] of [[-1, 0.9], [-0.95, 1], [0, 1.03], [0.95, 1], [1, 0.9]] as const) rings.push(Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return at(m, [Math.cos(a) * ry * r, y * wide, -Math.sin(a) * rz * r]);
  }));
  lathe(s, rings, rgb(tint), 0.35, bone);
  orb(s, at(m, [ry + 0.6, -wide - 1.6, 0]), [0.7, 2, 2], [0.93, 0.72, 0.25], 0.9, bone, 1, 10);
}

/** Half a shell that covers everything above its rim. */
const LID = (() => {
  const s = solid();
  const rings: V3[][] = [];
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * Math.PI * 0.5;
    rings.push(Array.from({ length: 20 }, (_, j) => {
      const q = (j / 20) * Math.PI * 2;
      return [Math.cos(a) * Math.cos(q), Math.sin(a), -Math.cos(a) * Math.sin(q)] as V3;
    }));
  }
  lathe(s, rings, (r) => (r === 0 ? [0, 0, 0] : [1, 1, 1]), 0.25, 0);
  return s;
})();

export interface Shot {
  mud?: import("./gl").Mud;
  easel: Easel;
  cam: M4;
  eye: V3;
  lamp: Lamp;
}

/** Draws her. `where` puts her in the room; `open` is her eyes, `puff` her fluffed-up fur. */
export function show(k: Shot, a: Made, bones: M4[], where: M4, open = 1, puff = 0, fine = 1, wind: [number, number] = [0, 0]) {
  const all = packed(bones.map((b) => times(where, b)));
  const s = Math.hypot(where[0]!, where[1]!, where[2]!);
  const { easel, cam, eye, lamp } = k;
  for (const c of a.coats) easel.coat(c.coat, { ...c.look, layers: Math.max(4, Math.round(c.look.layers * fine)), length: c.look.length * s }, all, cam, eye, lamp, puff, wind, k.mud);
  for (const e of a.eyes) {
    const place = times(move(...e.p), turn(0, -e.out, e.up));
    if (open > 0.08) easel.eye(e, place, all, cam, eye, lamp);
    const shut = -0.28;
    const g = e.r * 1.07;
    const cap = (tilt: number, down: boolean, c: V3) => {
      const m = times(times(place, times(turn(down ? Math.PI : 0, 0, 0), turn(0, 0, tilt))), grow(g));
      easel.solid(LID, all, cam, eye, lamp, { bone: e.bone, place: m, tint: [...mul(c, 1), 1] as [number, number, number, number], both: true });
    };
    const lid = e.lid.map((v) => v * v) as V3;
    cap(mix(shut, e.top, open), false, lid);
    cap(mix(-shut, e.low, open), true, lid);
  }
  for (const q of a.solids) easel.solid(q.s, all, cam, eye, lamp, { both: q.both, see: q.see, mud: q.see ? undefined : k.mud });
}

export const present = (k: Shot, a: Animal, p: Pose, t: number, fine = 1) => {
  const h = a.pose(p, t);
  show(k, a, h.bones, h.place, h.open, h.puff, fine);
  return h;
};
