/**
 * Clay. An animal is a handful of soft lumps that melt into each other; this turns them into one smooth skin,
 * and tells every point of it which bones carry it, how long its fur is and which way the fur lies.
 *
 * Animals stand on y = 0, look along +x, and are the same on both sides of z = 0. Lumps are only made for the
 * side with z >= 0; a bone called "…L" gets a twin called "…R" on the other side.
 */
import { clamp, dot, len, mix, norm, sub, type V3 } from "./math";

export interface Lump {
  bone: string;
  /** Two ends and their radii. */
  a: V3;
  b: V3;
  ra: number;
  rb: number;
  /** Squeezes the lump: 1 is round. `flat` presses along `face`, for ears, tails and feathers. */
  flat: number;
  face: V3;
  /** How softly it melts into what came before. Below zero it carves instead. */
  melt: number;
  carve: boolean;
  /** Its name for the painter, and its fur. */
  part: string;
  fur: number;
  /** Which way the fur lies. */
  comb: V3;
}

type More = Partial<Pick<Lump, "flat" | "face" | "melt" | "carve" | "part" | "fur" | "comb">>;

/** A tapering limb from a to b. */
export const limb = (bone: string, a: V3, b: V3, ra: number, rb: number, more: More = {}): Lump => ({
  bone, a, b, ra, rb, flat: 1, face: [0, 0, 1], melt: 4, carve: false, part: bone, fur: 1, comb: len(sub(b, a)) > 0.01 ? norm(sub(b, a)) : [-1, 0, 0], ...more,
});
/** A ball. */
export const ball = (bone: string, p: V3, r: number, more: More = {}): Lump => limb(bone, p, p, r, r, { comb: [-1, -0.3, 0], ...more });

/** How far p is from a lump. Below zero is inside. */
function reach(l: Lump, x: number, y: number, z: number): number {
  let px = x - l.a[0], py = y - l.a[1], pz = z - l.a[2];
  const bx = l.b[0] - l.a[0], by = l.b[1] - l.a[1], bz = l.b[2] - l.a[2];
  if (l.flat !== 1) {
    const k = (px * l.face[0] + py * l.face[1] + pz * l.face[2]) * (1 / l.flat - 1);
    px += l.face[0] * k;
    py += l.face[1] * k;
    pz += l.face[2] * k;
  }
  const bb = bx * bx + by * by + bz * bz;
  const h = bb > 1e-6 ? clamp((px * bx + py * by + pz * bz) / bb) : 0;
  const d = Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(l.ra, l.rb, h);
  return l.flat < 1 ? d * mix(l.flat, 1, 0.35) : d;
}

export function field(lumps: Lump[], x: number, y: number, z: number): number {
  let d = 1e3;
  for (const l of lumps) {
    const r = reach(l, x, y, z);
    const k = l.melt;
    if (l.carve) {
      const h = Math.max(k - Math.abs(-r - d), 0) / k;
      d = Math.max(d, -r) + h * h * k * 0.25;
    } else {
      const h = Math.max(k - Math.abs(r - d), 0) / k;
      d = Math.min(d, r) - h * h * k * 0.25;
    }
  }
  return d;
}

export interface Skin {
  n: number;
  pos: Float32Array;
  nor: Float32Array;
  /** Four bones a point, and how much each one carries it. */
  bone: Uint8Array;
  hold: Uint8Array;
  comb: Float32Array;
  fur: Float32Array;
  /** How open to the light it is, 0 to 1. */
  open: Float32Array;
  tris: Uint32Array;
}

/** What the painter is told about each point. `is` says how much of a part it is, 0 to 1. */
export interface Spot {
  p: V3;
  n: V3;
  is: (part: string) => number;
}

/** Makes the skin. `step` is the size of the finest detail. */
export function skin(lumps: Lump[], bones: string[], step: number, spread = 3): { skin: Skin; spots: (i: number) => Spot } {
  const lo: V3 = [1e9, 1e9, 0], hi: V3 = [-1e9, -1e9, -1e9];
  for (const l of lumps) {
    if (l.carve) continue;
    for (const [p, r] of [[l.a, l.ra], [l.b, l.rb]] as const) {
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i]!, p[i]! - r - 2 * step);
        hi[i] = Math.max(hi[i]!, p[i]! + r + 2 * step);
      }
    }
  }
  lo[2] = -hi[2];
  const half = Math.ceil(hi[2] / step / 4) * 4;
  const nx = Math.ceil((hi[0] - lo[0]) / step / 4) * 4 + 1, ny = Math.ceil((hi[1] - lo[1]) / step / 4) * 4 + 1, nz = half * 2 + 1;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz).fill(9);
  // Far from the skin a rough look is enough; close to it every point is measured. Only one side is, then mirrored.
  const C = 4;
  const near = C * step * 1.05;
  for (let k = 0; k < half; k += C) {
    for (let j = 0; j < ny - 1; j += C) {
      for (let i = 0; i < nx - 1; i += C) {
        const m = field(lumps, lo[0] + (i + C / 2) * step, lo[1] + (j + C / 2) * step, (k + C / 2) * step);
        const far = Math.abs(m) > near * 1.35;
        for (let c = 0; c <= C; c++) for (let b = 0; b <= C; b++) for (let a = 0; a <= C; a++) {
          const u = at(i + a, j + b, half + k + c);
          if (far) {
            if (val[u] === 9) val[u] = m < 0 ? -8 : 9;
          } else if (val[u] === 9 || val[u] === -8) val[u] = field(lumps, lo[0] + (i + a) * step, lo[1] + (j + b) * step, (k + c) * step);
        }
      }
    }
  }
  for (let k = 1; k <= half; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, half - k)] = val[at(i, j, half + k)]!;

  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pts: number[] = [];
  const g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      g[c] = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!;
      if (g[c]! < 0) mask |= 1 << c;
    }
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      const e = c | bit;
      if (e === c || (g[c]! < 0) === (g[e]! < 0)) continue;
      const t = g[c]! / (g[c]! - g[e]!);
      x += (c & 1) + (bit === 1 ? t : 0);
      y += ((c >> 1) & 1) + (bit === 2 ? t : 0);
      z += (c >> 2) + (bit === 4 ? t : 0);
      m++;
    }
    id[at(i, j, k)] = pts.length / 3;
    pts.push(lo[0] + (i + x / m) * step, lo[1] + (j + y / m) * step, (k - half + z / m) * step);
  }
  const tris: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, back: boolean) => (back ? tris.push(a, c, b, a, d, c) : tris.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)]! < 0;
    if (s !== val[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !s);
    if (s !== val[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !s);
    if (s !== val[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !s);
  }

  const n = pts.length / 3;
  const out: Skin = { n, pos: new Float32Array(pts), nor: new Float32Array(n * 3), bone: new Uint8Array(n * 4), hold: new Uint8Array(n * 4), comb: new Float32Array(n * 3), fur: new Float32Array(n), open: new Float32Array(n), tris: new Uint32Array(tris) };
  const solid = lumps.filter((l) => !l.carve);
  const twin = (b: string, right: boolean) => bones.indexOf(right && b.endsWith("L") ? `${b.slice(0, -1)}R` : b);
  const names = [...new Set(solid.map((l) => l.part))];
  const share = new Float32Array(n * names.length);
  const e = step * 0.6;
  const w = new Float32Array(solid.length);
  for (let v = 0; v < n; v++) {
    let x = pts[v * 3]!, y = pts[v * 3 + 1]!;
    const side = pts[v * 3 + 2]! < 0 ? -1 : 1;
    let z = Math.abs(pts[v * 3 + 2]!);
    let nn: V3 = [0, 1, 0];
    for (let it = 0; it < 2; it++) {
      const d = field(lumps, x, y, z);
      const q: V3 = [field(lumps, x + e, y, z) - field(lumps, x - e, y, z), field(lumps, x, y + e, z) - field(lumps, x, y - e, z), field(lumps, x, y, z + e) - field(lumps, x, y, Math.max(0, z - e))];
      if (z < e) q[2] = q[2] * (z / e);
      const gl = len(q) / (2 * e);
      nn = norm(q);
      if (it === 0 && gl > 0.2) {
        const s = clamp(d / gl, -step, step);
        x -= nn[0] * s;
        y -= nn[1] * s;
        z = Math.max(0, z - nn[2] * s);
      }
    }
    out.pos.set([x, y, z * side], v * 3);
    out.nor.set([nn[0], nn[1], nn[2] * side], v * 3);
    let o = 0;
    for (const h of [2, 5, 10]) o += clamp(field(lumps, x + nn[0] * h, y + nn[1] * h, z + nn[2] * h) / h, 0, 1) / 3;
    out.open[v] = o;
    // Which lumps are nearby, and so which bones, fur and parts.
    let best = 1e9;
    for (let i = 0; i < solid.length; i++) best = Math.min(best, (w[i] = reach(solid[i]!, x, y, z)));
    let all = 0;
    for (let i = 0; i < solid.length; i++) all += w[i] = Math.exp(-(w[i]! - best) / (spread * 0.55));
    const load = new Map<number, number>();
    let fur = 0;
    const c: V3 = [0, 0, 0];
    for (let i = 0; i < solid.length; i++) {
      const l = solid[i]!;
      const k = w[i]! / all;
      if (k < 0.004) continue;
      const b = twin(l.bone, side < 0);
      load.set(b, (load.get(b) ?? 0) + k);
      fur += l.fur * k;
      for (let q = 0; q < 3; q++) c[q] = c[q]! + l.comb[q]! * k;
      share[v * names.length + names.indexOf(l.part)]! += k;
    }
    const top = [...load].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((a, b) => a + b[1], 0);
    top.forEach(([b, k], i) => {
      out.bone[v * 4 + i] = Math.max(0, b);
      out.hold[v * 4 + i] = Math.round((k / sum) * 255);
    });
    out.fur[v] = fur;
    c[2] *= side;
    const nw: V3 = [nn[0], nn[1], nn[2] * side];
    const lift = dot(c, nw);
    const t = norm([c[0] - nw[0] * lift, c[1] - nw[1] * lift, c[2] - nw[2] * lift]);
    out.comb.set(t, v * 3);
  }
  return {
    skin: out,
    spots: (i) => ({
      p: [out.pos[i * 3]!, out.pos[i * 3 + 1]!, out.pos[i * 3 + 2]!],
      n: [out.nor[i * 3]!, out.nor[i * 3 + 1]!, out.nor[i * 3 + 2]!],
      is: (part) => {
        const u = names.indexOf(part);
        return u < 0 ? 0 : share[i * names.length + u]!;
      },
    }),
  };
}
