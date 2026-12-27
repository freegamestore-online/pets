/** Dog, cat, rabbit, hamster, guinea pig and pony: one skeleton of joints, dressed in fur that is painted once. */
import { type Ctx, down, type Pose, rng, type Sprite, sprite, stamp } from "./art";
import { type Coat, coatOf, type Dress, type Look, lookOf } from "./looks";

type P = [number, number];
interface Joints {
  h: P; // hip
  c: P; // chest
  n: P; // head
  fp: [P, P]; // front paws, near and far
  hp: [P, P];
}
interface Build {
  scale: number;
  rh: number;
  rc: number;
  rn: number; // neck
  leg: [number, number]; // thickness at the top and at the paw
  paw: number;
  thigh: number;
  fuzz: number;
  stand: Joints;
  sit: Joints;
  lie: Joints;
  rear: Joints;
  dip: P; // head when she eats
}
const BUILD: Record<string, Build> = {
  dog: {
    scale: 1.04, rh: 29, rc: 35, rn: 25, leg: [15, 8.5], paw: 11, thigh: 24, fuzz: 6,
    stand: { h: [-52, -84], c: [30, -88], n: [64, -142], fp: [[40, 0], [24, 0]], hp: [[-62, 0], [-42, 0]] },
    sit: { h: [-34, -34], c: [14, -88], n: [34, -150], fp: [[32, 0], [17, 0]], hp: [[-8, 0], [-18, 0]] },
    lie: { h: [-56, -30], c: [22, -36], n: [58, -84], fp: [[80, -1], [66, -1]], hp: [[-28, 0], [-40, 0]] },
    rear: { h: [-22, -58], c: [4, -124], n: [26, -178], fp: [[46, -122], [34, -128]], hp: [[-18, 0], [-4, 0]] },
    dip: [86, -36],
  },
  cat: {
    scale: 1.06, rh: 25, rc: 25, rn: 18, leg: [11, 7], paw: 8.5, thigh: 20, fuzz: 4.5,
    stand: { h: [-46, -62], c: [24, -64], n: [54, -104], fp: [[32, 0], [20, 0]], hp: [[-52, 0], [-38, 0]] },
    sit: { h: [-22, -30], c: [10, -68], n: [24, -120], fp: [[24, 0], [13, 0]], hp: [[2, 0], [-8, 0]] },
    lie: { h: [-44, -25], c: [18, -28], n: [44, -64], fp: [[58, -1], [48, -1]], hp: [[-18, 0], [-28, 0]] },
    rear: { h: [-14, -44], c: [2, -96], n: [16, -148], fp: [[34, -106], [24, -112]], hp: [[-12, 0], [0, 0]] },
    dip: [68, -28],
  },
  rabbit: {
    scale: 1.08, rh: 36, rc: 24, rn: 20, leg: [10, 7], paw: 8, thigh: 26, fuzz: 5,
    stand: { h: [-26, -38], c: [18, -40], n: [42, -74], fp: [[32, 0], [22, 0]], hp: [[-14, 0], [-26, 0]] },
    sit: { h: [-22, -36], c: [12, -48], n: [30, -88], fp: [[26, 0], [16, 0]], hp: [[-6, 0], [-18, 0]] },
    lie: { h: [-44, -27], c: [14, -26], n: [48, -50], fp: [[62, -1], [52, -1]], hp: [[-74, -1], [-64, -1]] },
    rear: { h: [-10, -38], c: [2, -84], n: [14, -128], fp: [[28, -84], [18, -90]], hp: [[4, 0], [-8, 0]] },
    dip: [54, -34],
  },
  hamster: {
    scale: 0.94, rh: 34, rc: 29, rn: 27, leg: [7, 5], paw: 6, thigh: 16, fuzz: 4.5,
    stand: { h: [-24, -36], c: [12, -36], n: [34, -46], fp: [[28, 0], [18, 0]], hp: [[-20, 0], [-30, 0]] },
    sit: { h: [-14, -34], c: [2, -54], n: [16, -78], fp: [[26, -40], [18, -42]], hp: [[4, 0], [-12, 0]] },
    lie: { h: [-26, -31], c: [12, -29], n: [36, -34], fp: [[42, -1], [34, -1]], hp: [[-10, 0], [-22, 0]] },
    rear: { h: [-6, -36], c: [2, -70], n: [10, -102], fp: [[30, -76], [22, -80]], hp: [[8, 0], [-10, 0]] },
    dip: [42, -32],
  },
  guinea: {
    scale: 1.04, rh: 36, rc: 33, rn: 31, leg: [7, 5], paw: 6.5, thigh: 17, fuzz: 6,
    stand: { h: [-32, -38], c: [16, -38], n: [46, -48], fp: [[36, 0], [24, 0]], hp: [[-24, 0], [-36, 0]] },
    sit: { h: [-26, -36], c: [14, -44], n: [38, -62], fp: [[34, 0], [22, 0]], hp: [[-10, 0], [-24, 0]] },
    lie: { h: [-36, -33], c: [14, -31], n: [46, -36], fp: [[56, -1], [46, -1]], hp: [[-16, 0], [-30, 0]] },
    rear: { h: [-12, -38], c: [4, -76], n: [16, -110], fp: [[36, -82], [26, -88]], hp: [[4, 0], [-14, 0]] },
    dip: [56, -34],
  },
  pony: {
    scale: 1, rh: 33, rc: 35, rn: 21, leg: [15, 8], paw: 10, thigh: 25, fuzz: 4,
    stand: { h: [-54, -102], c: [28, -100], n: [66, -164], fp: [[42, 0], [24, 0]], hp: [[-66, 0], [-46, 0]] },
    sit: { h: [-54, -102], c: [28, -100], n: [62, -170], fp: [[42, 0], [24, 0]], hp: [[-66, 0], [-46, 0]] },
    lie: { h: [-52, -34], c: [28, -37], n: [62, -100], fp: [[66, -3], [48, -3]], hp: [[-22, 0], [-38, 0]] },
    rear: { h: [-32, -84], c: [10, -148], n: [38, -212], fp: [[70, -126], [54, -140]], hp: [[-40, 0], [-16, 0]] },
    dip: [90, -60],
  },
};

const MADE = new Map<string, Build>();
/** Her frame, once her breed has stretched or shortened it. */
function buildOf(kind: string, breed = ""): Build {
  const key = `${kind}/${breed}`;
  const had = MADE.get(key);
  if (had) return had;
  const b = BUILD[kind]!;
  const { size = 1, leg = 1, long = 1, girth = 1, thick = 1, fur = 1 } = lookOf(kind, breed);
  const rh = b.rh * girth;
  const rc = b.rc * girth;
  // Shorter legs let her body down, and a longer back pushes her two ends apart.
  const sink = (y: number, r: number) => Math.min(-r * 0.86, y + (1 - leg) * Math.max(0, -y - r * 0.6)) - y;
  const fit = (j: Joints, stretch: number, rear = false): Joints => {
    const dh = sink(j.h[1], rh);
    const dc = rear ? dh - (long - 1) * 26 : sink(j.c[1], rc);
    const far = ((j.c[0] - j.h[0]) / 2) * (long - 1) * stretch;
    const back = (q: P): P => [q[0] - far, q[1]];
    const front = (q: P): P => [q[0] + far, q[1] + (rear ? dc : 0)];
    return { h: [j.h[0] - far, j.h[1] + dh], c: [j.c[0] + far, j.c[1] + dc], n: [j.n[0] + far, j.n[1] + dc], fp: [front(j.fp[0]), front(j.fp[1])], hp: [back(j.hp[0]), back(j.hp[1])] };
  };
  const stand = fit(b.stand, 1);
  const made: Build = {
    scale: b.scale * size, rh, rc, rn: b.rn * (0.4 + girth * 0.6), leg: [b.leg[0] * thick, b.leg[1] * thick], paw: b.paw * (0.4 + thick * 0.6), thigh: b.thigh * girth, fuzz: b.fuzz * fur,
    stand, sit: fit(b.sit, 0.5), lie: fit(b.lie, 1), rear: fit(b.rear, 0, true), dip: [b.dip[0] + stand.c[0] - b.stand.c[0], b.dip[1]],
  };
  MADE.set(key, made);
  return made;
}

export interface BeastArt {
  wear?: string; // colour of her collar
  kind: string;
  b: Build;
  look: Look;
  coat: Coat;
  fur: CanvasPattern | string;
  pawFur: CanvasPattern | string;
  underFur: CanvasPattern | string;
  tintFur: CanvasPattern | string;
  head: Sprite;
  ear: Sprite;
  young: boolean;
}

/** True while a curly coat is being drawn: every edge turns into little curls instead of tufts. */
let curly = false;

function ringlets(q: Ctx, n: number, at: () => P, light: string, dark: string, r: () => number) {
  q.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const [x, y] = at();
    const a = r() * 6.3;
    const w = 2.1 + r() * 2.2;
    q.globalAlpha = 0.22 + r() * 0.26;
    q.strokeStyle = r() > 0.5 ? light : dark;
    q.lineWidth = 0.9 + r() * 0.7;
    q.beginPath();
    q.arc(x, y, w, a, a + 4.2);
    q.stroke();
  }
  q.globalAlpha = 1;
}

/** A tile of fur that repeats without a seam. */
function furTile(g: Ctx, base: string, light: string, dark: string, seed: number): CanvasPattern | string {
  const c = document.createElement("canvas");
  const N = 96;
  const k = 3;
  c.width = c.height = N * k;
  const q = c.getContext("2d");
  if (!q) return base;
  q.scale(k, k);
  q.fillStyle = base;
  q.fillRect(0, 0, N, N);
  q.lineCap = "round";
  const r = rng(seed);
  if (curly) ringlets(q, 620, () => [5 + r() * (N - 10), 5 + r() * (N - 10)], light, dark, r);
  else for (let i = 0; i < 1500; i++) {
    const x = r() * N;
    const y = r() * N;
    const a = 2.3 + (r() - 0.5) * 0.9;
    const l = 5 + r() * 6;
    q.globalAlpha = 0.1 + r() * 0.2;
    q.strokeStyle = r() > 0.5 ? light : dark;
    q.lineWidth = 0.6 + r() * 0.9;
    for (const ox of [0, N, -N]) {
      for (const oy of [0, N, -N]) {
        if (x + ox < -14 || x + ox > N + 14 || y + oy < -14 || y + oy > N + 14) continue;
        q.beginPath();
        q.moveTo(x + ox, y + oy);
        q.quadraticCurveTo(x + ox + Math.cos(a + 0.3) * l * 0.5, y + oy + Math.sin(a + 0.3) * l * 0.5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
        q.stroke();
      }
    }
  }
  const p = g.createPattern(c, "repeat");
  p?.setTransform?.(new DOMMatrix().scale(1 / k));
  return p ?? base;
}

/** A closed, smooth line through the points, as a fine polygon. */
function smooth(pts: P[], n = 6): P[] {
  const out: P[] = [];
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const [a, b, c, d] = [pts[(i + m - 1) % m]!, pts[i]!, pts[(i + 1) % m]!, pts[(i + 2) % m]!];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}

function trace(g: Ctx, poly: P[]) {
  g.beginPath();
  poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

/** Fill with fur and let the edge break up into little tufts that lie towards the tail. */
function furry(g: Ctx, poly: P[], fill: CanvasPattern | string, len: number, w = 2.2) {
  trace(g, poly);
  g.fillStyle = fill;
  g.fill();
  if (len <= 0) return;
  if (curly && len > 2) {
    const n = Math.min(4.6, 2 + len * 0.42);
    let gone = 9;
    g.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let at = 0; at < d; at += 1) {
        if ((gone += 1) < n * 1.35) continue;
        gone = 0;
        const [x, y] = [a[0] + ((b[0] - a[0]) * at) / d, a[1] + ((b[1] - a[1]) * at) / d];
        g.moveTo(x + n, y);
        g.arc(x, y, n, 0, 7);
      }
    }
    g.fill();
    return;
  }
  g.strokeStyle = fill;
  g.lineWidth = w;
  g.beginPath();
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const s = area > 0 ? 1 : -1;
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.hypot(dx, dy) || 1;
    const steps = Math.max(1, Math.round(d / 2.1));
    for (let j = 0; j < steps; j++) {
      const [x, y] = [a[0] + (dx * j) / steps, a[1] + (dy * j) / steps];
      const l = len * (0.3 + (((i * 37 + j * 23) * 7919) % 11) * 0.075);
      const nx = (dy / d) * s;
      const ny = (-dx / d) * s;
      g.moveTo(x - nx * 1.5, y - ny * 1.5);
      g.lineTo(x + nx * l * 0.6 - l * 0.45, y + ny * l * 0.6 + l * 0.5);
    }
  }
  g.stroke();
}

function oval(x: number, y: number, rx: number, ry: number, a = 0, n = 26): P[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(t) * rx, Math.sin(t) * ry];
    return [x + c * Math.cos(a) - s * Math.sin(a), y + c * Math.sin(a) + s * Math.cos(a)] as P;
  });
}

/** A tapering limb along a curve. */
function limb(a: P, mid: P, b: P, w0: number, w1: number, wm = (w0 + w1) / 2): P[] {
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0];
    const y = u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1];
    const dx = 2 * u * (mid[0] - a[0]) + 2 * t * (b[0] - mid[0]);
    const dy = 2 * u * (mid[1] - a[1]) + 2 * t * (b[1] - mid[1]);
    const d = Math.hypot(dx, dy) || 1;
    const w = u * u * w0 + 2 * u * t * wm + t * t * w1;
    left.push([x - (dy / d) * w, y + (dx / d) * w]);
    right.push([x + (dy / d) * w, y - (dx / d) * w]);
  }
  return [...left, ...right.reverse()];
}

/* ---------- heads: centre at 0, 0, turned a little to the right ---------- */

const SKULL: Record<string, P[]> = {
  dog: [[-6, -40], [16, -39], [34, -24], [38, -2], [34, 18], [24, 34], [8, 40], [-10, 35], [-24, 20], [-32, 0], [-27, -24]],
  cat: [[2, -32], [22, -30], [37, -12], [38, 6], [28, 23], [8, 31], [-14, 24], [-32, 9], [-34, -10], [-20, -28]],
  rabbit: [[0, -30], [16, -27], [28, -10], [31, 8], [24, 24], [8, 31], [-10, 27], [-25, 12], [-27, -8], [-16, -25]],
  hamster: [[2, -29], [20, -25], [34, -8], [39, 10], [28, 25], [8, 30], [-16, 27], [-33, 12], [-32, -8], [-18, -25]],
  guinea: [[0, -32], [20, -29], [35, -13], [42, 6], [38, 22], [24, 32], [2, 33], [-18, 28], [-34, 12], [-34, -10], [-19, -28]],
  pony: [[-12, -30], [6, -33], [21, -20], [33, 2], [46, 20], [50, 33], [44, 43], [31, 44], [20, 36], [8, 29], [-10, 26], [-24, 12], [-26, -14]],
};
const EYES: Record<string, { at: P[]; r: number }> = {
  dog: { at: [[-10, -7], [22, -7]], r: 7.2 },
  cat: { at: [[-13, -3], [20, -3]], r: 8.8 },
  rabbit: { at: [[-13, -5], [19, -6]], r: 7.4 },
  hamster: { at: [[-10, -5], [23, -5]], r: 7 },
  guinea: { at: [[-15, -8], [27, -8]], r: 6.8 },
  pony: { at: [[13, -7]], r: 6.6 },
};
const EARS: Record<string, { at: [P, P]; turn: [number, number] }> = {
  dog: { at: [[-22, -25], [25, -26]], turn: [0.12, -0.18] },
  cat: { at: [[-21, -19], [23, -20]], turn: [-0.32, 0.36] },
  rabbit: { at: [[-9, -24], [11, -25]], turn: [-0.26, 0.12] },
  hamster: { at: [[-20, -21], [21, -22]], turn: [-0.5, 0.46] },
  guinea: { at: [[-24, -20], [27, -21]], turn: [-0.18, 0.12] },
  pony: { at: [[-9, -27], [6, -30]], turn: [-0.16, 0.2] },
};

function soft(g: Ctx, x: number, y: number, rx: number, ry: number, col: string, a = 1) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const r = g.createRadialGradient(0, 0, 0.25, 0, 0, 1);
  r.addColorStop(0, col);
  r.addColorStop(1, `${col}00`);
  g.globalAlpha = a;
  g.fillStyle = r;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function paintHead(g: Ctx, kind: string, c: Coat, fuzz: number, look: Look, blaze = false) {
  const rnd = rng(5);
  const poly = smooth(SKULL[kind]!);
  const up = look.flat ?? 0;
  if (look.topknot) {
    furry(g, oval(3, -33, 31, 19), c.base, 6);
    ringlets(g, 60, () => [3 + (rnd() - 0.5) * 52, -36 + (rnd() - 0.5) * 24], c.light, c.dark, rnd);
  }
  furry(g, poly, c.base, fuzz * 0.8, 2.4);
  const path = new Path2D(`M${poly.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`);
  g.save();
  g.clip(path);
  soft(g, -2, -34, 40, 34, c.light, 0.75);
  soft(g, -34, 26, 40, 34, c.dark, 0.55);
  const under = (x: number, y: number, rx: number, ry: number) => {
    furry(g, oval(x, y, rx, ry), c.under, 3, 2);
  };
  if (blaze) {
    if (kind === "pony") furry(g, limb([10, -40], [27, -12], [45, 20], 12, 17, 13), SNOW, 2.4, 2);
    else furry(g, limb([5, -50], [6, -24], [7, 12], 5, 13, 7), SNOW, 2.4, 2);
  }
  if (kind === "dog") {
    if (c.mark === "patches") furry(g, oval(25, -10, 19, 22, 0.2), c.tint!, 4, 2.4);
    else if (c.under !== c.base) {
      g.fillStyle = c.under;
      for (const x of [-10, 21]) {
        g.beginPath();
        g.ellipse(x, -19, 5, 3.2, 0, 0, 7);
        g.fill();
      }
    }
    under(7, 19, 21, 17);
    if (c.mark === "patches") under(5, -18, 6, 26);
  } else if (kind === "cat") {
    if (c.mark === "points") {
      soft(g, 6, 10, 33, 31, c.tint!, 0.96);
      soft(g, 6, -8, 13, 24, c.tint!, 0.7);
    } else {
      under(-1, 14 - up, 13, 10);
      under(13, 14 - up, 12, 10);
      under(6, 24 - up, 13, 9);
    }
    if (c.mark === "stripes") {
      g.strokeStyle = c.tint!;
      g.lineWidth = 4;
      g.globalAlpha = 0.8;
      for (const [x0, y0, x1, y1] of [[3, -30, 3, -15], [-7, -29, -5, -16], [13, -29, 11, -16], [-33, -2, -21, 1], [-32, 8, -20, 8], [38, -2, 28, 1], [37, 8, 27, 8]] as const) {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  } else if (kind === "rabbit") {
    if (c.mark === "dutch") {
      furry(g, smooth([[0, -32], [6, -32], [9, -10], [24, 6], [30, 30], [-14, 32], [-14, 10], [-1, -10]]), c.under, 2, 2);
    } else {
      under(5, 18, 14, 10);
      soft(g, -13, -5, 15, 14, c.under, 0.7);
      soft(g, 19, -6, 14, 14, c.under, 0.7);
    }
  } else if (kind === "guinea") {
    // One side of the face, a pale blaze, and the other.
    if (c.mark) {
      furry(g, smooth([[-2, -36], [-6, -10], [-10, 12], [-30, 26], [-44, 10], [-40, -20], [-20, -36]]), c.tint!, 4, 2.4);
      furry(g, smooth([[9, -36], [14, -12], [24, 6], [44, 14], [50, -12], [30, -36]]), c.mark === "patches" && c.base < "#a" ? c.tint! : c.dark === "#d3c6b4" ? "#3b3335" : c.tint!, 4, 2.4);
      furry(g, smooth([[0, -34], [8, -34], [12, -10], [26, 8], [30, 30], [-14, 32], [-12, 10], [-3, -10]]), c.under, 2, 2);
    } else under(6, 18, 21, 14);
  } else if (kind === "pony") {
    if (c.under !== c.base) furry(g, smooth([[4, -34], [12, -30], [24, -12], [36, 6], [48, 22], [42, 28], [28, 8], [16, -10]]), c.under, 2, 2);
    if (c.mark === "mealy") soft(g, 13, -7, 17, 15, c.tint!, 1);
    soft(g, 45, 36, 19, 16, c.nose, 1);
    soft(g, -4, 6, 18, 18, c.light, 0.35);
  } else {
    under(-18, 16, 17, 15);
    under(28, 16, 15, 15);
    under(6, 18, 17, 15);
    if (c.mark === "line") furry(g, smooth([[-3, -33], [8, -33], [9, -20], [6, -8], [3, -8], [-1, -20]]), c.tint!, 1.5, 2);
    else furry(g, smooth([[1, -31], [9, -31], [9, -10], [7, 2], [4, 2], [2, -10]]), c.light, 1, 2);
    if (look.brow) for (const x of [-11, 23]) furry(g, oval(x, -15, 7.5, 5.5), "#ffffff", 2, 2);
  }
  if (curly) ringlets(g, 170, () => [-34 + rnd() * 72, -40 + rnd() * 78], c.light, c.dark, rnd);
  else down(g, path, [-40, -44, 84, 90], 900, [c.light, "#ffffff", c.dark], (x, y) => Math.atan2(y - 8, x - 6) + 0.2, rnd, 6);
  soft(g, 4, 40, 44, 14, c.dark, 0.4);
  g.restore();
  // Long fur falls over the forehead.
  if (look.ruff && kind === "rabbit") furry(g, oval(1, -29, 15, 7), c.light, 13, 2.6);
  if (look.swirl) furry(g, oval(3, -30, 11, 6), c.mark ? c.under : c.light, 13, 2.6);
  if (look.skirt) furry(g, oval(4, -28, 17, 9), c.mark ? c.under : c.light, 19, 2.8);
  if (kind === "pony") {
    // From the side: a nostril, and the line of her lips.
    g.strokeStyle = "rgba(45,28,24,.6)";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(47, 37);
    g.quadraticCurveTo(38, 39, 32, 34);
    g.stroke();
    g.fillStyle = "rgba(35,18,16,.72)";
    g.beginPath();
    g.ellipse(43, 25, 3, 4.6, -0.5, 0, 7);
    g.fill();
    return;
  }
  // Nose.
  const [nx, ny, nw, nh] = ({ dog: [9, 8, 8.6, 6.2], cat: [6, 9, 4.6, 3.4], rabbit: [6, 11, 4, 2.8], hamster: [7, 7, 3.8, 2.8], guinea: [8, 8, 5, 3.4] } as Record<string, number[]>)[kind]! as [number, number, number, number];
  g.translate(0, -up);
  g.strokeStyle = "rgba(45,28,24,.62)";
  g.lineWidth = kind === "dog" ? 2 : 1.4;
  g.beginPath();
  g.moveTo(nx, ny + nh * 0.6);
  g.lineTo(nx, ny + nh + (kind === "dog" ? 6 : 4));
  const my = ny + nh + (kind === "dog" ? 6 : 4);
  const mw = kind === "dog" ? 13 : 7.5;
  g.moveTo(nx - mw, my + 1);
  g.quadraticCurveTo(nx - mw * 0.4, my + 6, nx, my);
  g.quadraticCurveTo(nx + mw * 0.4, my + 6, nx + mw, my + 1);
  g.stroke();
  g.fillStyle = c.nose;
  g.beginPath();
  g.moveTo(nx - nw, ny - nh * 0.5);
  g.bezierCurveTo(nx - nw * 0.6, ny - nh * 1.15, nx + nw * 0.6, ny - nh * 1.15, nx + nw, ny - nh * 0.5);
  g.bezierCurveTo(nx + nw, ny + nh * 0.4, nx + nw * 0.3, ny + nh, nx, ny + nh);
  g.bezierCurveTo(nx - nw * 0.3, ny + nh, nx - nw, ny + nh * 0.4, nx - nw, ny - nh * 0.5);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.5)";
  g.beginPath();
  g.ellipse(nx - nw * 0.25, ny - nh * 0.5, nw * 0.4, nh * 0.22, -0.1, 0, 7);
  g.fill();
  if (kind !== "dog") {
    g.strokeStyle = kind === "hamster" || kind === "guinea" || c.base > "#a" ? "rgba(90,75,65,.45)" : "rgba(255,255,255,.7)";
    g.lineWidth = 0.9;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(nx + s * 9, ny + 3 + i * 2.2);
        g.quadraticCurveTo(nx + s * 24, ny - 3 + i * 4, nx + s * 41, ny - 5 + i * 7);
        g.stroke();
      }
    }
  }
}

/** One ear, its root at 0, 0. */
function paintEar(g: Ctx, kind: string, c: Coat, look: Look) {
  const rnd = rng(8);
  const hang = kind === "dog" || !!look.drop;
  const shape: P[] = look.ear ? look.ear : kind === "dog" ? [[-9, -7], [7, -8], [15, 8], [14, 30], [4, 43], [-9, 38], [-15, 18]]
    : kind === "cat" ? [[-15, 6], [-11, -14], [1, -34], [12, -14], [15, 7], [0, 12]]
      : kind === "rabbit" ? [[-7, 6], [-11, -24], [-9, -50], [0, -70], [9, -50], [11, -24], [7, 6]]
        : kind === "guinea" ? [[9, -9], [12, 4], [4, 17], [-9, 24], [-22, 16], [-21, 0], [-8, -11]]
          : kind === "pony" ? [[-8, 5], [-9, -12], [0, -31], [8, -13], [8, 5]]
        : [[-9, 6], [-13, -6], [-6, -17], [6, -17], [13, -6], [9, 6]];
  const poly = smooth(shape);
  furry(g, poly, c.ear, hang ? (look.fur ?? 1) < 0.6 ? 2 : 5 : 2.6, 2);
  if (look.tuft) {
    g.strokeStyle = c.dark;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = -3; i <= 3; i++) {
      g.moveTo(1 + i * 0.7, -29);
      g.lineTo(2 + i * 1.5, -44 + Math.abs(i) * 2.4);
    }
    g.stroke();
  }
  const path = new Path2D(`M${poly.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`);
  g.save();
  g.clip(path);
  soft(g, -4, hang ? 0 : -10, 16, 26, c.light, 0.4);
  if (hang) soft(g, 6, 38, 22, 22, c.dark, 0.6);
  if (curly) ringlets(g, 70, () => [-18 + rnd() * 36, -10 + rnd() * 54], c.light, c.dark, rnd);
  else down(g, path, [-18, -74, 36, 128], 420, [c.light, c.dark, "#ffffff"], () => (hang ? 1.5 : -1.5), rnd, 7);
  g.restore();
  if (hang || kind === "guinea") return;
  const [sx, sy, dy] = kind === "cat" ? [0.62, 0.66, -1] : kind === "rabbit" ? [0.5, 0.8, -4] : kind === "pony" ? [0.5, 0.74, -3] : [0.66, 0.7, -1];
  const inner = smooth(shape.map(([x, y]) => [x * sx, y * sy + dy] as P));
  trace(g, inner);
  g.fillStyle = c.inner;
  g.fill();
  g.save();
  g.clip();
  soft(g, 0, 2, 16, 24, c.dark, 0.35);
  g.restore();
}

const SNOW = "#fbf8f3";
export function paintBeast(g: Ctx, kind: string, d: Dress, young: boolean, k: number): BeastArt {
  const { breed } = d;
  const c = { ...coatOf(kind, breed, d.colour) };
  const all = d.mark === "all";
  if (d.eye) c.eye = d.eye;
  if (all || d.mark === "socks") c.paw = SNOW;
  if ((all && kind !== "pony") || d.mark === "bib") c.under = SNOW;
  const blaze = all || d.mark === "blaze";
  const look = lookOf(kind, breed);
  const b = buildOf(kind, breed);
  curly = !!look.curl;
  const tone = (hex: string, d: number) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) + d)).toString(16).padStart(2, "0")).join("")}`;
  const tile = (hex: string, seed: number) => (hex === c.base ? furTile(g, c.base, c.light, c.dark, seed) : furTile(g, hex, tone(hex, 28), tone(hex, -34), seed));
  const art: BeastArt = {
    kind,
    b,
    look,
    coat: c,
    young,
    fur: tile(c.base, 3),
    pawFur: tile(c.paw, 4),
    underFur: tile(c.under, 6),
    tintFur: tile(c.tint ?? c.dark, 9),
    head: sprite(-60, -64, 124, 120, k, (q) => paintHead(q, kind, c, b.fuzz, look, blaze)),
    wear: d.wear,
    ear: sprite(-26, -78, 52, 142, k, (q) => paintEar(q, kind, c, look)),
  };
  curly = false;
  return art;
}

const mixP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function pose(b: Build, q: Pose): Joints {
  const at = (get: (j: Joints) => P): P => {
    let p = get(b.stand);
    p = mixP(p, get(b.sit), q.sit);
    p = mixP(p, get(b.lie), q.lie);
    return mixP(p, get(b.rear), q.rear);
  };
  const j: Joints = { h: at((x) => x.h), c: at((x) => x.c), n: at((x) => x.n), fp: [at((x) => x.fp[0]), at((x) => x.fp[1])], hp: [at((x) => x.hp[0]), at((x) => x.hp[1])] };
  if (q.dip) {
    j.n = mixP(j.n, b.dip, q.dip);
    j.c = [j.c[0] + q.dip * 5, j.c[1] + q.dip * 12];
  }
  if (q.run) {
    const s = b.rc * 0.62 * q.run;
    const go = (p: P, f: number): P => [p[0] + Math.cos(q.step + f) * s, p[1] - Math.max(0, Math.sin(q.step + f)) * s * 0.6];
    j.fp = [go(j.fp[0], 0), go(j.fp[1], 2.6)];
    j.hp = [go(j.hp[0], 3.4), go(j.hp[1], 5.8)];
    j.c[1] += Math.sin(q.step * 2) * 2 * q.run;
    j.h[1] -= Math.sin(q.step * 2) * 2 * q.run;
  }
  if (q.foot > 0.02) j.fp[0] = mixP(j.fp[0], [j.c[0] + b.rc * 1.55, j.c[1] + b.rc * 0.5], q.foot);
  return j;
}

/** How far her mouth is from her middle when she eats. */
export const reach = (kind: string, breed = "") => (buildOf(kind, breed).dip[0] + 14) * buildOf(kind, breed).scale;
/** Where her head is, for hearts and speech. */
export const tall = (kind: string, breed = "") => -(buildOf(kind, breed).sit.n[1] - 40) * buildOf(kind, breed).scale;
export const bodyAt = (kind: string, t: number, u: number, breed = ""): P => {
  const b = buildOf(kind, breed);
  const p = mixP(b.sit.h, b.sit.c, t);
  return [(p[0] + u * b.rc * 0.7) * b.scale, p[1] * b.scale];
};

function drawHoof(g: Ctx, [x, y]: P, r: number, up: boolean) {
  g.save();
  g.translate(x, y);
  if (up) g.rotate(0.7);
  g.fillStyle = "#4b3d36";
  g.beginPath();
  g.moveTo(-r * 0.78, -r * 1.15);
  g.lineTo(r * 0.8, -r * 1.15);
  g.lineTo(r * 1.25, 0);
  g.lineTo(-r * 1.02, 0);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(255,240,220,.2)";
  g.fillRect(-r * 0.1, -r * 1.1, r * 0.55, r);
  g.restore();
}

function drawPaw(g: Ctx, [x, y]: P, r: number, fill: CanvasPattern | string, up: boolean) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x + r * 0.45, y - r * 0.55, r * 1.18, r * 0.72, up ? -0.7 : 0, 0, 7);
  g.fill();
  g.strokeStyle = "rgba(40,25,18,.4)";
  g.lineWidth = 1.3;
  for (const d of [0.55, 1.05]) {
    g.beginPath();
    g.moveTo(x + r * d, y - r * 0.55);
    g.lineTo(x + r * (d + 0.06), y - r * 0.02);
    g.stroke();
  }
}

export function drawBeast(g: Ctx, a: BeastArt, p: Pose) {
  const pony = a.kind === "pony";
  // Ponies rest on their feet.
  const q = pony && p.sit ? { ...p, sit: 0 } : p;
  const { b, look, coat: c } = a;
  curly = !!look.curl;
  const j = pose(b, q);
  const turn = Math.abs(q.face) < 0.2 ? 0.2 * Math.sign(q.face || 1) : q.face;
  const size = b.scale * (a.young ? 0.86 : 1);
  const puff = 1 + q.fluff * 0.07;
  const rh = b.rh * puff * (1 + q.squash * 0.02);
  const rc = b.rc * puff * (1 + q.squash * 0.03);
  g.save();
  g.translate(q.x, q.y);
  // The shadow stays on the ground when she jumps.
  const high = Math.max(0, -q.y);
  const thin = Math.max(0, 1 - high / 260);
  g.fillStyle = `rgba(35,20,8,${0.26 * thin})`;
  g.beginPath();
  g.ellipse((j.h[0] + j.c[0]) * 0.5 * size * turn, 2 + high, (Math.abs(j.c[0] - j.h[0]) * 0.5 + b.rc * 1.25) * size * (0.6 + 0.4 * thin), 7 * size * (0.6 + 0.4 * thin), 0, 0, 7);
  g.fill();
  g.scale(turn * size, size * (1 - q.squash * 0.015));
  if (q.roll > 0.01 && q.roll < 0.99) {
    const s = Math.cos(q.roll * Math.PI * 2);
    g.translate(0, -b.rh);
    g.scale(1, Math.abs(s) < 0.3 ? 0.3 * (s < 0 ? -1 : 1) : s);
    g.translate(0, b.rh);
  }
  g.rotate(q.lean * 0.35);
  g.lineCap = "round";
  g.lineJoin = "round";

  tail(g, a, b, j, q);
  const shade = (x: number) => {
    g.fillStyle = `rgba(30,16,8,${x})`;
    g.fill();
  };
  const leg = (from: P, paw: P, hind: boolean, far: boolean) => {
    const bend = hind ? -b.rh * 0.42 : b.rc * 0.06;
    const mid: P = [(from[0] + paw[0]) / 2 + bend, (from[1] + paw[1]) / 2 + (hind ? 4 : 0)];
    const top = mixP(paw, [paw[0], paw[1] - b.leg[1]], 1);
    const poly = limb(from, mid, top, b.leg[0], b.leg[1]);
    furry(g, poly, a.fur, 2.5, 2);
    if (c.paw !== c.base && a.kind !== "hamster") furry(g, limb(mixP(from, top, 0.62), mixP(mid, top, 0.55), top, b.leg[1] + 2.2, b.leg[1] + 0.4), a.pawFur, 2, 2);
    if (far) {
      trace(g, poly);
      shade(0.28);
    }
    if (pony) drawHoof(g, paw, b.paw, paw[1] < -20);
    else drawPaw(g, paw, b.paw, a.pawFur, paw[1] < -20);
    if (far) shade(0);
  };
  const hipTop: P = [j.h[0] - 2, j.h[1] + rh * 0.2];
  const shoulder: P = [j.c[0] + rc * 0.12, j.c[1] + rc * 0.25];
  leg(hipTop, j.hp[1], true, true);
  leg([shoulder[0] - 2, shoulder[1]], j.fp[1], false, true);

  // Body: two circles, hip and chest, joined over the back and under the belly.
  const ang = Math.atan2(j.c[1] - j.h[1], j.c[0] - j.h[0]);
  const ring: P[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = ang + Math.PI / 2 + (i / 5) * Math.PI;
    ring.push([j.h[0] + Math.cos(t) * rh, j.h[1] + Math.sin(t) * rh]);
  }
  const tuck = a.kind === "dog" || a.kind === "cat" ? 0.86 : pony ? 0.96 : 1.04;
  const mid = mixP(j.h, j.c, 0.5);
  const rm = ((rh + rc) / 2) * tuck;
  ring.push([mid[0] + Math.cos(ang - Math.PI / 2) * (rm + 1), mid[1] + Math.sin(ang - Math.PI / 2) * (rm + 1)]);
  for (let i = 0; i <= 5; i++) {
    const t = ang - Math.PI / 2 + (i / 5) * Math.PI;
    ring.push([j.c[0] + Math.cos(t) * rc, j.c[1] + Math.sin(t) * rc]);
  }
  ring.push([mid[0] + Math.cos(ang + Math.PI / 2) * rm, mid[1] + Math.sin(ang + Math.PI / 2) * rm]);
  const body = smooth(ring, 4);
  const neck = limb(j.c, mixP(j.c, j.n, 0.5), [j.n[0] - 5, j.n[1] + 8], rc * 0.86, b.rn * 0.94);
  furry(g, body, a.fur, b.fuzz);
  furry(g, neck, a.fur, b.fuzz * 0.8);
  g.save();
  g.beginPath();
  for (const poly of [body, neck]) {
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }
  g.clip();
  marks(g, a, b, j, ang, rh, rc);
  if (look.swirl) rosettes(g, a, j, rh);
  // The chest shows its lighter side as she turns to you.
  const up = Math.max(q.sit, q.rear);
  if (c.under !== c.base && q.dip < 0.3 && !pony) {
    const bib = a.kind === "hamster" ? oval(j.c[0] + rc * 0.45, (j.c[1] + j.h[1]) / 2 + rc * 0.3, rc * 0.95, rc * 0.95 + Math.abs(j.c[1] - j.h[1]) * 0.5) : oval(j.c[0] + rc * (0.98 - up * 0.36), j.c[1] + rc * 0.15, rc * (0.36 + up * 0.14), rc * 0.95, 0.18);
    furry(g, bib, a.underFur, 6, 2.6);
  }
  const l = g.createLinearGradient(0, Math.min(j.c[1], j.h[1]) - rc, 0, Math.max(j.h[1] + rh, j.c[1] + rc));
  l.addColorStop(0, "rgba(255,246,220,.26)");
  l.addColorStop(0.42, "rgba(255,246,220,0)");
  l.addColorStop(0.62, "rgba(35,18,10,0)");
  l.addColorStop(1, "rgba(35,18,10,.36)");
  g.fillStyle = l;
  g.fillRect(-160, -240, 320, 260);
  // A shadow under her chin sets the head off from the chest.
  soft(g, j.n[0] - 2, j.n[1] + 40, 34, 20, "#23120a", 0.34);
  g.restore();

  leg(shoulder, j.fp[0], false, false);
  if (a.kind === "hamster" && (q.sit > 0.5 || q.rear > 0.5)) drawPaw(g, [j.fp[0][0] - 4, j.fp[0][1]], b.paw * 0.9, a.pawFur, true);
  // Near thigh over the body.
  const fold = Math.max(q.sit, q.lie);
  const th = b.thigh * (1 + fold * 0.18);
  const tx = j.h[0] + (a.kind === "dog" || a.kind === "cat" || pony ? 0 : 4) + fold * 5;
  const ty = Math.min(j.h[1] + rh * 0.3, -th * 0.72);
  if (fold < 0.5 && q.rear < 0.5) leg([tx, ty + 2], j.hp[0], true, false);
  else {
    const paw: P = j.hp[0];
    furry(g, limb([tx - 4, ty + th * 0.4], [(tx + paw[0]) / 2, -b.paw * 0.6], [paw[0], paw[1] - b.paw * 0.6], b.leg[1] + 3, b.leg[1]), a.fur, 2, 2);
    if (pony) drawHoof(g, paw, b.paw, false);
    else drawPaw(g, paw, b.paw, a.pawFur, false);
  }
  const thigh = oval(tx, ty, th * 0.92, th, 0.25);
  trace(g, thigh);
  g.fillStyle = a.fur;
  g.fill();
  g.save();
  g.clip();
  marks(g, a, b, j, ang, rh, rc);
  const s = g.createRadialGradient(tx - 6, ty - th * 0.5, 3, tx, ty, th * 1.15);
  s.addColorStop(0, "rgba(255,246,220,.16)");
  s.addColorStop(0.7, "rgba(35,18,10,0)");
  s.addColorStop(1, "rgba(35,18,10,.3)");
  g.fillStyle = s;
  g.fillRect(tx - 60, ty - 60, 120, 120);
  g.restore();

  if (look.skirt) skirt(g, a, j, rh, rc);
  if (pony) mane(g, a, j, q);
  if (look.ruff) {
    if (a.kind === "rabbit") furry(g, oval(j.n[0] - 5 + q.hx * 0.6, j.n[1] + 3 + q.hy * 0.6, 21 * look.ruff, 19 * look.ruff), a.fur, 13, 2.8);
    else furry(g, oval(j.n[0] - 1 + q.hx * 0.4, j.n[1] + 27, 26 * look.ruff, 17 * look.ruff), c.under === c.base ? a.fur : a.underFur, 13, 2.8);
  }
  if (a.wear && !pony) collar(g, a, b, j);
  head(g, a, b, j, q);
  curly = false;
  g.restore();
}

/** A collar across her neck, square to the line from chest to head, with a tag. */
function collar(g: Ctx, a: BeastArt, b: Build, j: Joints) {
  const dx = j.c[0] - j.n[0];
  const dy = j.c[1] - j.n[1];
  const len = Math.hypot(dx, dy) || 1;
  const down = Math.min(len * 0.7, 36);
  const w = b.rn * (a.look.ruff ? 1.25 : 1.02);
  g.save();
  g.translate(j.n[0] - 4 + (dx / len) * down, j.n[1] + 4 + (dy / len) * down);
  g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
  g.lineCap = "round";
  for (const [col, lw, up] of [["rgba(20,10,6,.35)", 9, 2.5], [a.wear!, 7.5, 0], ["rgba(255,255,255,.35)", 1.8, -2]] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(-w, -5 + up);
    g.quadraticCurveTo(0, 9 + up, w, -5 + up);
    g.stroke();
  }
  g.fillStyle = "#e9c25a";
  g.strokeStyle = "#8f6a1e";
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(4, 9, 5.4, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

/** Whorls where her fur grows out in a star. */
function rosettes(g: Ctx, a: BeastArt, j: Joints, rh: number) {
  const r = rng(31);
  g.save();
  g.lineCap = "round";
  for (const [t, up, w] of [[-0.35, -0.35, 1], [0.35, -0.55, 0.9], [0.05, 0.35, 0.85], [0.95, -0.1, 0.8]] as const) {
    const [x, y] = mixP(j.h, j.c, t);
    const n = rh * 0.62 * w;
    for (let i = 0; i < 46; i++) {
      const v = (i / 46) * 6.283;
      const l = n * (0.75 + r() * 0.35);
      g.strokeStyle = i % 2 ? a.coat.dark : a.coat.light;
      g.globalAlpha = 0.4 + r() * 0.25;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x + Math.cos(v) * 2, y + up * rh + Math.sin(v) * 2);
      g.quadraticCurveTo(x + Math.cos(v + 0.25) * l * 0.6, y + up * rh + Math.sin(v + 0.25) * l * 0.6, x + Math.cos(v) * l, y + up * rh + Math.sin(v) * l);
      g.stroke();
    }
    soft(g, x, y + up * rh, 6, 6, a.coat.dark, 0.6);
  }
  g.restore();
}

/** Hair so long that it hides her feet. */
function skirt(g: Ctx, a: BeastArt, j: Joints, rh: number, rc: number) {
  const { base, tint, under, mark, light } = a.coat;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const [x, y] = mixP([j.h[0] - rh * 0.72, j.h[1]], [j.c[0] + rc * 0.35, j.c[1]], t);
    const top = y - (rh + (rc - rh) * t) * (0.35 + Math.sin(t * Math.PI) * 0.4);
    const end = Math.min(-1, top + 74);
    lock(g, a, [x, top], [x - 3, (top + end) / 2], [x - 5, end], 10, 6.5, mark ? (i < 3 ? tint! : i < 6 ? under : base) : i % 2 ? base : light);
  }
}

/** A lock of hair from a to b, drawn in strands. */
function lock(g: Ctx, a: BeastArt, from: P, mid: P, to: P, w0: number, w1: number, col = a.coat.mane!) {
  furry(g, limb(from, mid, to, w0, w1), col, 3, 2.2);
  g.save();
  g.lineWidth = 1.3;
  for (let i = -2; i <= 2; i++) {
    g.strokeStyle = i % 2 ? "rgba(60,35,20,.22)" : "rgba(255,248,230,.3)";
    g.beginPath();
    g.moveTo(from[0] + i * w0 * 0.32, from[1]);
    g.quadraticCurveTo(mid[0] + i * w0 * 0.36, mid[1], to[0] + i * w1 * 0.4, to[1]);
    g.stroke();
  }
  g.restore();
}

function mane(g: Ctx, a: BeastArt, j: Joints, q: Pose) {
  const top: P = [j.n[0] - 19, j.n[1] - 16];
  const low: P = [j.c[0] - 22, j.c[1] - 29];
  for (let i = 5; i >= 0; i--) {
    const t = i / 5;
    const p = mixP(top, low, t);
    const bow = Math.sin(t * Math.PI) * 5;
    const sway = Math.sin(q.step * 2 + i) * 4 * q.run;
    const m = a.look.mane ?? 1;
    lock(g, a, [p[0] - bow, p[1] - bow * 0.4], [p[0] + 1 - sway, p[1] + 15 * m], [p[0] + 4 - sway * 2, p[1] + (32 - t * 6) * m], 9 * (0.5 + m * 0.5), 3.5 * m);
  }
}

function marks(g: Ctx, a: BeastArt, _b: Build, j: Joints, ang: number, rh: number, rc: number) {
  const m = a.coat.mark;
  if (!m) return;
  g.save();
  g.translate(j.h[0], j.h[1]);
  g.rotate(ang);
  const len = Math.hypot(j.c[0] - j.h[0], j.c[1] - j.h[1]);
  if (m === "stripes") {
    g.strokeStyle = a.coat.tint!;
    g.globalAlpha = 0.62;
    g.lineWidth = 5.5;
    for (let x = -rh * 0.8; x < len + rc * 0.5; x += 13) {
      g.beginPath();
      g.moveTo(x + 5, -rh - 6);
      g.quadraticCurveTo(x - 5, -rh * 0.3, x + 1, rh * 0.34);
      g.stroke();
    }
  } else if (m === "patches") {
    furry(g, oval(-6, -rh * 0.5, rh * 0.9, rh * 0.72, 0.3), a.tintFur, 5);
    furry(g, oval(len * 0.86, -rc * 0.75, rc * 0.62, rc * 0.5, -0.2), a.tintFur, 5);
  } else if (m === "line") {
    furry(g, smooth([[-rh * 0.95, -rh * 0.55], [-rh * 0.3, -rh * 1.02], [len * 0.6, -rc * 1.12], [len + rc * 0.7, -rc * 0.95], [len + rc * 0.7, -rc * 0.72], [len * 0.6, -rc * 0.86], [-rh * 0.25, -rh * 0.78], [-rh * 0.8, -rh * 0.36]]), a.tintFur, 3);
  } else if (m === "mealy") {
    soft(g, len * 0.45, rh * 0.95, len * 0.8, rh * 0.5, a.coat.tint!, 0.7);
  } else if (m === "dutch") {
    furry(g, smooth([[len * 0.42, -rc * 1.5], [len * 0.52, 0], [len * 0.4, rc * 1.6], [len + rc * 2, rc * 1.8], [len + rc * 2, -rc * 1.8]]), a.underFur, 5);
  }
  g.restore();
}

function tail(g: Ctx, a: BeastArt, b: Build, j: Joints, q: Pose) {
  const x = j.h[0] - b.rh * 0.72;
  const y = j.h[1] - b.rh * (0.42 - q.sit * 0.9 - q.lie * 0.4);
  const w = q.tail;
  const how = a.look.tail;
  if (how === "plume") {
    const s = Math.max(q.sit, q.lie);
    const fill = a.fur;
    if (s > 0.5) furry(g, limb([x + 8, -12], [x - 38, -10 - w * 8], [x - 34 + w * 10, -44 - w * 16], 9, 10, 17), fill, 12, 2.8);
    else furry(g, limb([x + 10, y + 2], [x - 50, y + 2 - w * 10], [x - 40 + w * 20, y - 62], 9, 9, 18), fill, 12, 2.8);
  } else if (how === "pom") {
    const tip: P = [x - 16 + w * 16, y - 40 * (1 - q.lie * 0.5) - w * 4];
    g.strokeStyle = a.coat.base;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x + 10, y + 4);
    g.quadraticCurveTo(x - 10, y - 8, ...tip);
    g.stroke();
    furry(g, oval(...tip, 13, 13), a.fur, 6);
  } else if (how === "whip") {
    furry(g, limb([x + 10, y + 2], [x - 26, y + 2 - w * 8], [x - 56 + w * 8, y - 20 * (1 - q.lie * 0.8) - w * 22], 6, 2, 4.5), a.fur, 1.6, 1.6);
  } else if (how === "short") {
    furry(g, limb([x + 10, y + 4], [x - 6, y - 8], [x - 10 + w * 12, y - 32], 6.5, 3.6, 5.5), a.fur, 2, 2);
  } else if (how === "thin" && a.kind === "dog") {
    furry(g, limb([x + 10, y + 4], [x - 30, y + 4 - w * 16], [x - 54 + w * 12, y - 26 * (1 - q.lie * 0.8) - w * 20], 9.5, 3, 8), a.fur, 2, 2);
  } else if (how === "thin" && a.kind === "cat") {
    const s = Math.max(q.sit, q.lie);
    furry(g, s > 0.5 ? limb([x + 8, -8], [x - 34, -5 - w * 8], [x - 32 + w * 10, -36 - w * 16], 5, 3, 5) : limb([x + 8, y + 2], [x - 46, y - 2 - w * 10], [x - 36 + w * 20, y - 74], 5, 3, 5), a.coat.mark === "points" ? a.tintFur : a.fur, 1.6, 1.8);
  } else if (how === "thin") {
    furry(g, limb([x + 4, y + 16], [x - 14, y + 20], [x - 26, y + 14 - w * 8], 3.4, 1.6), a.fur, 1.2, 1.4);
  } else if (a.kind === "dog") {
    const up = 1 - q.lie * 0.6 - q.sit * 0.35;
    furry(g, limb([x + 10, y + 4], [x - 34, y - 10 * up - w * 18], [x - 40 + w * 24, y - 52 * up - w * 6], 8, 4.5, 11), a.fur, 7);
  } else if (a.kind === "cat") {
    const s = Math.max(q.sit, q.lie);
    const poly = s > 0.5 ? limb([x + 8, -10], [x - 34, -6 - w * 8], [x - 30 + w * 10, -34 - w * 16], 7, 5.5, 7.5) : limb([x + 8, y + 2], [x - 46, y - 2 - w * 10], [x - 34 + w * 20, y - 66], 7, 5.5, 7.5);
    furry(g, poly, a.fur, 3.5);
    if (a.coat.mark === "stripes") {
      g.save();
      trace(g, poly);
      g.clip();
      g.strokeStyle = a.coat.tint!;
      g.globalAlpha = 0.6;
      g.lineWidth = 4.5;
      g.beginPath();
      for (let i = 2; i < 10; i += 2) {
        const [l, r] = [poly[i]!, poly[poly.length - 1 - i]!];
        g.moveTo(l[0], l[1]);
        g.lineTo(r[0], r[1]);
      }
      g.stroke();
      g.restore();
    }
  } else if (a.kind === "pony") {
    const down = 1 - q.lie * 0.72;
    lock(g, a, [j.h[0] - b.rh * 0.82, j.h[1] - b.rh * 0.42], [x - 26 - w * 12, y + 22 * down], [x - 16 - w * 20 - q.run * 16, y + 74 * down - q.run * 22], 7, 9);
  } else if (a.kind === "guinea") {
    return;
  } else if (a.kind === "rabbit") {
    furry(g, oval(x - 7, y + 6 + w * 3, 13, 13), a.underFur, 6, 3);
  } else {
    g.fillStyle = a.coat.inner;
    g.beginPath();
    g.ellipse(x - 4, y + 22, 7, 4, 0.5, 0, 7);
    g.fill();
  }
}

function head(g: Ctx, a: BeastArt, _b: Build, j: Joints, q: Pose) {
  const kind = a.kind;
  g.save();
  g.translate(j.n[0] + q.hx, j.n[1] + q.hy + q.fluff * 4);
  g.rotate(q.head + q.dip * (kind === "dog" || kind === "cat" ? 0.42 : kind === "pony" ? 0.6 : 0.2));
  const big = (a.young ? 1.1 : 1) * (kind === "dog" ? 0.98 : kind === "cat" ? 0.94 : 1);
  const [hw, hh] = a.look.head ?? [1, 1];
  g.scale(big * hw, big * hh);
  const { drop, earSize = 1, earAt, earTurn } = a.look;
  const e = { at: earAt ?? EARS[kind]!.at, turn: earTurn ?? EARS[kind]!.turn };
  const over = kind === "dog" || kind === "guinea" || !!drop;
  const back = Math.min(1, q.lie * 0.7 + q.fluff * 0.8 + q.run * 0.5);
  const ear = (i: 0 | 1) => {
    g.save();
    g.translate(...e.at[i]);
    const s = i ? 1 : -1;
    const sway = kind === "dog" || drop ? q.run * Math.sin(q.step * 2) * 0.3 * s : 0;
    g.rotate(e.turn[i] + sway + (over ? 0 : kind === "rabbit" ? -back * 1.15 : kind === "pony" ? -back * 0.7 : s * back * 0.42) + q.open * 0.12 * s);
    if (i && (drop || (kind !== "rabbit" && kind !== "pony"))) g.scale(-0.94, 1);
    g.scale(earSize, earSize);
    stamp(g, a.ear);
    g.restore();
  };
  if (!over) {
    ear(1);
    ear(0);
  }
  stamp(g, a.head);
  if (over) {
    ear(0);
    ear(1);
  }
  if (kind === "pony") {
    const m = a.look.mane ?? 1;
    lock(g, a, [2, -34], [11, -24], [13 + m * 2, -24 + m * 12], 6 * m, 2 * m);
  }
  // Mouth.
  if (q.beak > 0.08) {
    const [mx, my, s] = kind === "dog" ? [9, 21, 1] : kind === "cat" ? [6, 17 - (a.look.flat ?? 0), 0.62] : kind === "rabbit" ? [6, 19, 0.45] : kind === "pony" ? [39, 38, 0.6] : kind === "guinea" ? [8, 18, 0.5] : [7, 15, 0.45];
    g.save();
    g.translate(mx, my);
    g.scale(s, s);
    g.fillStyle = "#5e2226";
    g.beginPath();
    g.moveTo(-11, 0);
    g.quadraticCurveTo(0, 5, 11, 0);
    g.quadraticCurveTo(9, 6 + q.beak * 13, 0, 7 + q.beak * 13);
    g.quadraticCurveTo(-9, 6 + q.beak * 13, -11, 0);
    g.fill();
    g.fillStyle = "#e8848a";
    g.beginPath();
    g.ellipse(0, 5 + q.beak * 10, 6.5, 3 + q.beak * (kind === "dog" ? 8 : 3), 0, 0, 7);
    g.fill();
    g.restore();
  }
  if (a.wear && kind === "pony") {
    // Her headcollar: a noseband, a cheek strap and one behind her ears.
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const [col, lw, o] of [["rgba(20,10,6,.35)", 6.5, 1.6], [a.wear, 5, 0]] as const) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(17, 21 + o);
      g.quadraticCurveTo(27, 14 + o, 42, 6 + o);
      g.moveTo(19, 20 + o);
      g.lineTo(-10, 2 + o);
      g.quadraticCurveTo(-14, -14 + o, -8, -32 + o);
      g.stroke();
    }
    g.fillStyle = "#e9c25a";
    g.beginPath();
    g.arc(18, 20, 4, 0, 7);
    g.fill();
  }
  const { at, r } = EYES[kind]!;
  at.forEach(([x, y], i) => eye(g, a, x, y, r * (i ? 0.94 : 1), q));
  g.restore();
}

function eye(g: Ctx, a: BeastArt, x: number, y: number, r: number, q: Pose) {
  const cat = a.kind === "cat";
  const e = Math.max(0, Math.min(1, q.eye));
  g.save();
  g.translate(x, y);
  g.fillStyle = "rgba(25,14,10,.85)";
  g.beginPath();
  g.ellipse(0, 0, r * 1.14, r * (cat ? 1.0 : 1.12), 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(0, 0, r, r * (cat ? 0.88 : 1), 0, 0, 7);
  g.clip();
  const i = g.createRadialGradient(0, r * 0.35, 0.5, 0, 0, r);
  i.addColorStop(0, a.coat.mark === "points" ? "#cfeaff" : cat ? "#eef0a8" : a.coat.eye);
  i.addColorStop(0.55, a.coat.eye);
  i.addColorStop(1, "#1d100b");
  g.fillStyle = i;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.fillStyle = "#0d0807";
  g.beginPath();
  if (cat) g.ellipse(0.4, 0, r * (0.34 + q.open * 0.3), r * 0.8, 0, 0, 7);
  else g.arc(0.4, 0, r * (a.kind === "hamster" ? 0.95 : a.kind === "guinea" || a.kind === "pony" ? 0.8 : 0.64), 0, 7);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(r * 0.34, -r * 0.38, r * 0.3, 0, 7);
  g.fill();
  g.globalAlpha = 0.45;
  g.beginPath();
  g.arc(-r * 0.32, r * 0.4, r * 0.16, 0, 7);
  g.fill();
  g.globalAlpha = 1;
  if (e < 0.98) {
    // A guinea pig's eyes sit in her coloured patches, so her lids have that colour.
    g.fillStyle = (a.kind === "guinea" && a.coat.tint) || a.coat.base;
    g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, (1 - e) * r * 2.3);
    g.strokeStyle = "rgba(30,16,10,.8)";
    g.lineWidth = 1.8;
    g.beginPath();
    const ly = -r * 1.2 + (1 - e) * r * 2.3;
    g.moveTo(-r, Math.min(ly, r * 0.4) - 1);
    g.quadraticCurveTo(0, Math.min(ly, r * 0.75) + 1.5, r, Math.min(ly, r * 0.4) - 1);
    g.stroke();
  }
  g.restore();
}
