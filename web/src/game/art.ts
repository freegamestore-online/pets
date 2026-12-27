/** Paints the budgie's parts once, feather by feather, so moving her each frame is cheap. Its brushes serve the other pets too. */
import type { Dress } from "./looks";

export type Ctx = CanvasRenderingContext2D;

export interface Plumage {
  body: [string, string, string]; // light, mid, shade
  face: string;
  faceShade: string;
  edge: string;
  bar: string;
  tail: string;
  tailEdge: string;
  cheek: string;
  spots: string;
  eye: string;
}

export const PLUMAGE: Record<string, Plumage> = {
  green: { body: ["#a4e05a", "#64bf38", "#2f8427"], face: "#fbe34a", faceShade: "#dfb21f", edge: "#f0e07a", bar: "#23241a", tail: "#1d4a86", tailEdge: "#5fa88a", cheek: "#4c55c4", spots: "#1b1c22", eye: "#120d0c" },
  blue: { body: ["#8fd4f7", "#4aa6e2", "#1f6cb0"], face: "#ffffff", faceShade: "#c9d8e4", edge: "#f1f5f7", bar: "#24272c", tail: "#1b3a80", tailEdge: "#6fb2e0", cheek: "#5b48b4", spots: "#1b1c22", eye: "#120d0c" },
  violet: { body: ["#b9a2f5", "#8566d8", "#5438a4"], face: "#ffffff", faceShade: "#d3cce6", edge: "#f3f0f8", bar: "#28242f", tail: "#33237c", tailEdge: "#9a86dc", cheek: "#4b36a0", spots: "#1b1c22", eye: "#120d0c" },
  yellow: { body: ["#fff07a", "#f8d62c", "#d79f10"], face: "#fff08a", faceShade: "#ecc22c", edge: "#fffbd2", bar: "#f0c535", tail: "#f5e08a", tailEdge: "#fffbe0", cheek: "#fbfbff", spots: "#f3cf4a", eye: "#6b1420" },
  snow: { body: ["#f7fafd", "#d9e3ec", "#a3b4c4"], face: "#ffffff", faceShade: "#d5dee6", edge: "#ffffff", bar: "#9aa6b3", tail: "#8c9db2", tailEdge: "#e8eef4", cheek: "#93a2da", spots: "#7f8b99", eye: "#120d0c" },
};

export interface Sprite {
  c: HTMLCanvasElement;
  x: number;
  y: number;
  k: number;
}

export interface BirdArt {
  tail: Sprite;
  body: Sprite;
  wing: Sprite;
  open: Sprite;
  head: Sprite;
  cheek: string;
  eye: string;
  young: boolean;
  big?: number; // a show budgie's head
  ring?: string; // colour of her leg ring
  face?: (g: Ctx, art: BirdArt, q: Pose) => void; // another bird's beak and eye
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sprite(x: number, y: number, w: number, h: number, k: number, paint: (g: Ctx) => void): Sprite {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext("2d");
  if (g) {
    g.scale(k, k);
    g.translate(-x, -y);
    g.lineCap = "round";
    g.lineJoin = "round";
    paint(g);
  }
  return { c, x, y, k };
}

export function stamp(g: Ctx, s: Sprite) {
  g.drawImage(s.c, s.x, s.y, s.c.width / s.k, s.c.height / s.k);
}

/** One feather, root at (x, y), pointing along `a`. */
export function feather(g: Ctx, x: number, y: number, len: number, w: number, a: number, edge: string, fill: string | null, rim = 1.4, point = 0.55) {
  const shape = (l: number, h: number) => {
    g.beginPath();
    g.moveTo(-len * 0.15, 0);
    g.bezierCurveTo(l * 0.15, -h, l * point, -h, l, 0);
    g.bezierCurveTo(l * point, h, l * 0.15, h, -len * 0.15, 0);
  };
  g.save();
  g.translate(x, y);
  g.rotate(a);
  shape(len, w * 0.68);
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowBlur = 2.5;
  g.fillStyle = edge;
  g.fill();
  g.shadowBlur = 0;
  if (fill) {
    shape(len - rim * 1.6, w * 0.68 - rim);
    g.fillStyle = fill;
    g.fill();
  }
  g.strokeStyle = "rgba(255,255,255,.14)";
  g.lineWidth = 0.5;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(len * 0.9, 0);
  g.stroke();
  g.restore();
}

/** Thousands of tiny strokes that make a flat shape read as down. */
export function down(g: Ctx, path: Path2D, box: [number, number, number, number], n: number, tones: string[], flow: (x: number, y: number) => number, rnd: () => number, len = 7) {
  g.save();
  g.clip(path);
  for (let i = 0; i < n; i++) {
    const x = box[0] + rnd() * box[2];
    const y = box[1] + rnd() * box[3];
    const a = flow(x, y) + (rnd() - 0.5) * 0.5;
    const l = len * (0.6 + rnd() * 0.7);
    g.globalAlpha = 0.1 + rnd() * 0.2;
    g.strokeStyle = tones[Math.floor(rnd() * tones.length)]!;
    g.lineWidth = 0.7 + rnd() * 1.1;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 1;
}

export const BODY = "M-9 -132 C-26 -122 -40 -92 -43 -62 C-46 -34 -42 -14 -36 2 C-30 12 -16 12 -6 6 C14 0 33 -20 38 -50 C42 -76 38 -104 27 -126 C16 -140 0 -140 -9 -132 Z";
export const HEAD = "M-27 -112 C-36 -134 -29 -163 -2 -169 C20 -173 38 -160 40 -141 C41 -126 38 -110 32 -96 C20 -84 -14 -86 -27 -112 Z";

/** Fine dark waves across the back of the head and neck. */
function waves(g: Ctx, col: string, rows: number[], from: number, to: number, cx: number, cy: number, rnd: () => number) {
  g.strokeStyle = col;
  for (const r of rows) {
    g.lineWidth = 1.35;
    g.beginPath();
    let pen = false;
    for (let a = from; a <= to; a += 0.045) {
      const w = r + Math.sin(a * 26 + r) * 0.7 + (rnd() - 0.5) * 0.5;
      const x = cx + Math.cos(a) * w * 0.95;
      const y = cy + Math.sin(a) * w;
      if (pen && rnd() > 0.06) g.lineTo(x, y);
      else g.moveTo(x, y);
      pen = true;
    }
    g.stroke();
  }
}

function paintTail(g: Ctx, p: Plumage) {
  const long: [number, number, number][] = [[-31, -8, 74], [-28, -6, 84], [-34, -8, 58], [-24, -5, 90]];
  for (const [x, y, l] of long) feather(g, x, y, l, 13, 1.97 + (x + 28) * 0.006, p.tailEdge, p.tail, 1.3, 0.75);
  for (const [x, y, l] of [[-37, -14, 40], [-22, -10, 38], [-30, -14, 42]] as [number, number, number][]) feather(g, x, y, l, 15, 1.95, p.body[0], p.body[1], 1.2, 0.6);
}

function paintBody(g: Ctx, p: Plumage, rnd: () => number) {
  const path = new Path2D(BODY);
  const base = g.createRadialGradient(18, -78, 6, -2, -62, 78);
  base.addColorStop(0, p.body[0]);
  base.addColorStop(0.5, p.body[1]);
  base.addColorStop(1, p.body[2]);
  g.fillStyle = base;
  g.fill(path);
  down(g, path, [-48, -140, 92, 154], 2300, [p.body[0], p.body[0], p.body[1], p.body[2], "#ffffff"], (x, y) => 1.75 + x * 0.006 - (y + 60) * 0.002, rnd);
  // Rows of soft contour feathers over the breast.
  g.save();
  g.clip(path);
  for (let y = -112; y < 4; y += 8.5) {
    for (let x = -12; x < 42; x += 8.5) {
      const ox = x + ((y / 8.5) % 2 ? 4 : 0) + rnd() * 2;
      g.globalAlpha = 0.13;
      g.strokeStyle = p.body[2];
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(ox, y + rnd() * 2, 5.2, 0.35, 2.7);
      g.stroke();
      g.globalAlpha = 0.16;
      g.strokeStyle = "#ffffff";
      g.beginPath();
      g.arc(ox, y - 1.6, 5.2, 0.5, 2.5);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  // Bars run on down the neck to the shoulder.
  g.globalAlpha = 0.9;
  waves(g, p.edge, [46, 52, 58, 64], 1.75, 3.2, 8, -138, rnd);
  waves(g, p.bar, [43, 49, 55, 61, 67], 1.75, 3.2, 8, -138, rnd);
  g.globalAlpha = 1;
  const rim = g.createLinearGradient(-6, 12, 14, -34);
  rim.addColorStop(0, "rgba(10,20,30,.42)");
  rim.addColorStop(1, "rgba(10,20,30,0)");
  g.fillStyle = rim;
  g.fillRect(-60, -60, 120, 80);
  g.restore();
  // Downy "trousers" where the legs come out.
  for (let i = 0; i < 90; i++) {
    const x = -20 + rnd() * 30;
    g.globalAlpha = 0.35;
    g.strokeStyle = [p.body[0], p.body[1], "#ffffff"][Math.floor(rnd() * 3)]!;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, 0 + rnd() * 3 - Math.max(0, x) * 0.3);
    g.lineTo(x - 2 + rnd() * 3, 7 + rnd() * 5 - Math.max(0, x) * 0.4);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function paintWing(g: Ctx, p: Plumage, young: boolean) {
  const at = (t: number, u: number, w: number) => {
    // Along the shoulder-to-tip axis, with u across it.
    const x = -5 + (-45) * t;
    const y = -106 + 130 * t;
    return [x + 0.945 * u * w, y + 0.327 * u * w] as const;
  };
  const dir = 1.9;
  // Primaries: long, dark, thinly edged, reaching over the tail.
  for (let i = 5; i >= 0; i--) {
    const [x, y] = at(0.5 - i * 0.012, -0.5 + i * 0.17, 20);
    feather(g, x, y, 72 - i * 6, 13, dir + 0.03 - i * 0.022, p.edge, p.bar, 0.8, 0.8);
  }
  // Secondaries.
  for (let i = 0; i < 7; i++) {
    const u = 0.95 - i * 0.3;
    const [x, y] = at(0.4 + Math.abs(u) * 0.02, u, 21);
    feather(g, x, y, 40 - Math.max(0, u) * 9, 13.5, dir + 0.05 - u * 0.12, p.edge, p.bar, 1.9, 0.72);
  }
  // Coverts: scalloped rows getting smaller to the shoulder.
  const rows = 9;
  for (let r = rows - 1; r >= 0; r--) {
    const t = 0.02 + r * 0.05;
    const half = 11 + Math.sin(Math.min(1, (r + 1.4) / rows) * 2.4) * 13;
    const size = 9 + r * 1.55;
    const n = Math.round(half / 4.1) + 1;
    for (let i = 0; i < n; i++) {
      const u = -1 + (2 * (i + (r % 2) * 0.35)) / (n - 0.65);
      if (u > 1.08) continue;
      const [x, y] = at(t, u, half);
      feather(g, x, y, size * 1.5, size * 0.98, dir - u * 0.34, p.edge, p.bar, 1.7 + r * 0.06 + (young ? 0.2 : 0), 0.78);
    }
  }
  // Light from the window along the shoulder.
  g.globalCompositeOperation = "source-atop";
  const l = g.createLinearGradient(-50, -60, 22, -50);
  l.addColorStop(0, "rgba(8,14,26,.32)");
  l.addColorStop(0.45, "rgba(8,14,26,0)");
  l.addColorStop(1, "rgba(255,250,220,.16)");
  g.fillStyle = l;
  g.fillRect(-80, -120, 130, 180);
  g.globalCompositeOperation = "source-over";
}

/** Spread wing seen from the side, shoulder at the origin, pointing up and back. */
function paintOpen(g: Ctx, p: Plumage) {
  for (let i = 0; i < 9; i++) feather(g, -8 - i * 2.2, -46 + i * 3.5, 66 - i * 3, 14, -1.72 - i * 0.12, p.edge, p.bar, 0.9, 0.82);
  for (let i = 0; i < 8; i++) feather(g, -6 - i * 1.5, -34 + i * 5.4, 52 - i * 1.6, 15, -2.55 - i * 0.12, p.edge, p.bar, 1.8, 0.8);
  for (let r = 4; r >= 0; r--) {
    for (let i = 0; i < 8; i++) {
      const k = i / 7;
      feather(g, -2 - r * 4.6 - k * 3, -52 + k * 56 + r * 1.2, 17 - r * 0.6, 12.5, -2.0 - k * 1.35, p.edge, p.bar, 2, 0.78);
    }
  }
  g.fillStyle = p.body[1];
  g.beginPath();
  g.ellipse(-1, -24, 5.5, 34, 0.04, 0, 7);
  g.fill();
  g.strokeStyle = p.body[0];
  g.globalAlpha = 0.6;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(2, -54);
  g.quadraticCurveTo(5, -24, 1, 6);
  g.stroke();
  g.globalAlpha = 1;
}

function paintHead(g: Ctx, p: Plumage, young: boolean, rnd: () => number) {
  const path = new Path2D(HEAD);
  g.save();
  g.clip(path);
  // Neck colour first, then the mask and the barred nape over it.
  g.fillStyle = p.body[1];
  g.fillRect(-50, -180, 110, 110);
  const nape = new Path2D("M4 -172 C-40 -176 -46 -120 -22 -84 L2 -84 C2 -112 6 -136 8 -150 C10 -160 12 -166 14 -174 Z");
  g.fillStyle = p.edge;
  if (young) g.fillRect(-50, -180, 110, 76);
  g.fill(nape);
  waves(g, p.bar, [20, 24.4, 28.8, 33.2, 37.6, 42, 46.4, 50.8, 55.2, 59.6], 1.7, young ? 5.7 : 4.55, 16, -138, rnd);
  const mask = new Path2D(young
    ? "M12 -152 C24 -156 40 -150 42 -138 C43 -120 40 -106 32 -94 C22 -88 8 -92 3 -104 C-1 -116 4 -128 6 -138 Z"
    : "M6 -174 C28 -176 44 -160 43 -140 C43 -120 40 -106 32 -94 C22 -87 7 -91 2 -104 C-3 -116 4 -128 5 -140 C5 -152 0 -164 6 -174 Z");
  const f = g.createRadialGradient(24, -150, 4, 14, -134, 52);
  f.addColorStop(0, "#ffffff");
  f.addColorStop(0.18, p.face);
  f.addColorStop(0.7, p.face);
  f.addColorStop(1, p.faceShade);
  g.fillStyle = f;
  g.fill(mask);
  down(g, mask, [-4, -176, 50, 92], 620, [p.face, "#ffffff", p.faceShade], (x, y) => 1.9 - (x - 20) * 0.02 + (y < -150 ? 1 : 0), rnd, 5);
  // Soften where the face meets the bars.
  if (!young) {
    for (let i = 0; i < 90; i++) {
      const y = -170 + rnd() * 66;
      g.strokeStyle = rnd() > 0.3 ? p.face : p.faceShade;
      g.globalAlpha = 0.7;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(8, y);
      g.lineTo(3 - rnd() * 5, y + 2 + rnd() * 4);
      g.stroke();
    }
  }
  // The lower edge of the mask breaks up into the breast.
  for (let i = 0; i < 70; i++) {
    const t = i / 69;
    const x = 1 + t * 34;
    const y = -100 + Math.sin(t * Math.PI) * 9;
    g.strokeStyle = rnd() > 0.35 ? p.face : p.faceShade;
    g.globalAlpha = 0.75;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 1.5 + rnd() * 2, y + 3 + rnd() * 4);
    g.stroke();
  }
  g.globalAlpha = 1;
  const sh = g.createRadialGradient(12, -146, 18, 4, -132, 50);
  sh.addColorStop(0, "rgba(20,20,30,0)");
  sh.addColorStop(1, "rgba(20,20,30,.3)");
  g.fillStyle = sh;
  g.fillRect(-50, -180, 110, 110);
  g.restore();

  // Cheek patch and throat spots.
  g.save();
  g.translate(11, -119);
  g.rotate(0.45);
  const c = g.createLinearGradient(0, -8, 0, 10);
  c.addColorStop(0, p.cheek);
  c.addColorStop(1, p.cheek);
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(0, 0, 5.6, 10, 0, 0, 7);
  g.fill();
  g.globalAlpha = 0.35;
  g.strokeStyle = "#ffffff";
  g.lineWidth = 0.7;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(i * 1.4, -7 + Math.abs(i));
    g.lineTo(i * 1.6, 8 - Math.abs(i));
    g.stroke();
  }
  g.restore();
  g.fillStyle = p.spots;
  for (const [x, y, r] of [[12, -99, 3.1], [21, -95.5, 3.3], [30, -99, 2.7]] as [number, number, number][]) {
    g.beginPath();
    g.ellipse(x, y, r * 0.9, r, 0, 0, 7);
    g.fill();
  }

  // Fade the neck into the body underneath.
  g.globalCompositeOperation = "destination-out";
  const fade = g.createLinearGradient(-16, -104, -22, -86);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = fade;
  g.beginPath();
  g.rect(-50, -112, 52, 40);
  g.fill();
  g.globalCompositeOperation = "source-over";
}

/** Clear patches where a pied bird has no body colour. */
function patchy(g: Ctx, p: Plumage, at: [number, number, number, number][]) {
  const r = rng(21);
  g.save();
  g.globalCompositeOperation = "source-atop";
  for (const [x, y, w, h] of at)
    for (let i = 0; i < 170; i++) {
      const a = r() * 6.283;
      const d = Math.sqrt(r());
      g.strokeStyle = r() > 0.4 ? p.face : r() > 0.5 ? "#ffffff" : p.faceShade;
      g.globalAlpha = 0.85;
      g.lineWidth = 2.6;
      const px = x + Math.cos(a) * w * d;
      const py = y + Math.sin(a) * h * d;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px - 2, py + 6);
      g.stroke();
    }
  g.restore();
}

function crest(g: Ctx, p: Plumage) {
  for (let i = 0; i < 9; i++) feather(g, 6 + i * 1.4, -165 + Math.abs(i - 4) * 0.7, 27 - Math.abs(i - 4) * 1.6, 9, -2.35 + i * 0.3, p.faceShade, p.face, 0.8, 0.6);
}

/** Long feathers over her brow, as show budgies have. */
function brow(g: Ctx, p: Plumage) {
  const r = rng(31);
  g.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const t = r();
    const x = -20 + t * 44;
    const y = -160 - Math.sin(t * Math.PI) * 9 + r() * 16;
    g.strokeStyle = t < 0.3 ? (r() > 0.5 ? p.edge : p.bar) : r() > 0.35 ? p.face : p.faceShade;
    g.globalAlpha = 0.9;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 3, y - 1, x + 5 + t * 2, y + 6 + t * 3);
    g.stroke();
  }
  g.globalAlpha = 1;
}

export function paintBird({ breed, colour, mark, wear }: Dress, young: boolean, k: number): BirdArt {
  const base = PLUMAGE[colour] ?? PLUMAGE.green!;
  const p = mark === "clear" ? { ...base, bar: base.edge, edge: "#fffdf2" } : base;
  const rnd = rng(7);
  return {
    tail: sprite(-80, -30, 90, 125, k, (g) => paintTail(g, p)),
    body: sprite(-52, -146, 102, 166, k, (g) => { paintBody(g, p, rnd); if (mark === "pied") patchy(g, p, [[6, -40, 26, 21], [-8, -72, 14, 12], [20, -6, 16, 12]]); }),
    wing: sprite(-84, -124, 130, 190, k, (g) => { paintWing(g, p, young); if (mark === "pied") patchy(g, p, [[-22, -56, 15, 20], [-46, 4, 12, 26]]); }),
    open: sprite(-100, -125, 130, 160, k, (g) => paintOpen(g, p)),
    head: sprite(-42, -204, 92, 130, k, (g) => { paintHead(g, p, young, rnd); if (breed === "crested") crest(g, p); if (breed === "show") brow(g, p); }),
    big: breed === "show" ? 1.17 : 1,
    ring: wear,
    cheek: p.cheek,
    eye: p.eye,
    young,
  };
}

export interface Pose {
  x: number;
  y: number;
  face: number; // 1 looks right, -1 left; between the two while she turns
  lean: number; // whole body, radians
  head: number; // head tilt, radians
  hx: number;
  hy: number;
  fluff: number;
  open: number; // wings, 0 folded to 1 spread
  flap: number; // -1 to 1
  eye: number; // 1 open
  beak: number;
  foot: number; // lifted foot
  tail: number;
  squash: number;
  // Four-legged pets and fish
  sit: number;
  lie: number;
  rear: number; // up on her hind legs
  dip: number; // head down to the bowl
  roll: number; // 0 to 1, once over
  run: number; // how fast her legs go
  step: number; // where they are
  swim: number; // tail beat
  /** In 3D only: where she looks, in radians, when it is neither side. */
  turn?: number;
  /** In 3D only: her head turned to us, in radians. */
  look?: number;
  /** In 3D only: fast asleep, 0 to 1. */
  doze?: number;
}

export const POSE: Pose = { x: 0, y: 0, face: 1, lean: 0, head: 0, hx: 0, hy: 0, fluff: 0, open: 0, flap: 0, eye: 1, beak: 0, foot: 0, tail: 0, squash: 0, sit: 0, lie: 0, rear: 0, dip: 0, roll: 0, run: 0, step: 0, swim: 0 };

function leg(g: Ctx, x: number, lift: number, air: number, ring?: string) {
  const fx = x + lift * 24;
  const fy = -lift * 34 + air * -4;
  g.strokeStyle = "#a98a86";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x - 1, -10);
  g.quadraticCurveTo(x + lift * 16, -6 - lift * 10, fx, fy - 1);
  g.stroke();
  if (ring) {
    g.strokeStyle = ring;
    g.lineWidth = 7.5;
    g.beginPath();
    g.moveTo(x - 0.6, -8.5);
    g.lineTo(x - 0.2, -4);
    g.stroke();
  }
  // Two toes forward, two back, curled over the perch.
  for (const [dx, dy, w] of [[-5, 5, 3.6], [8, 5, 4], [3, 7, 4], [-1.5, 7, 3.6]] as const) {
    const ex = fx + dx * (1 + lift * 0.5);
    const ey = fy + (lift > 0.3 || air > 0.3 ? -dy * 0.7 : dy);
    g.strokeStyle = "#b99a94";
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(fx, fy);
    g.quadraticCurveTo(fx + dx * 0.9, fy - 1.5, ex, ey);
    g.stroke();
    g.strokeStyle = "#4b3b3a";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(ex - 1, ey + (lift > 0.3 ? -3 : 3));
    g.stroke();
  }
}

function face(g: Ctx, art: BirdArt, q: Pose) {
  // Beak: short, hooked and tucked under the cere.
  const o = q.beak;
  g.fillStyle = "#3b2523";
  if (o > 0.05) {
    g.beginPath();
    g.ellipse(38, -128, 4.5, 3 + o * 5, 0.2, 0, 7);
    g.fill();
  }
  g.save();
  g.translate(32, -128);
  g.rotate(o * 0.42);
  g.fillStyle = "#b9975c";
  g.beginPath();
  g.moveTo(-1, -1);
  g.quadraticCurveTo(6, 7, 9, 1);
  g.quadraticCurveTo(5, -3, -1, -1);
  g.fill();
  g.restore();
  g.save();
  g.translate(36, -140);
  g.rotate(-o * 0.16);
  const b = g.createLinearGradient(-6, -4, 11, 12);
  b.addColorStop(0, "#f4dca0");
  b.addColorStop(0.55, "#dcb468");
  b.addColorStop(1, "#8f6a34");
  g.fillStyle = b;
  g.beginPath();
  g.moveTo(-7, -2);
  g.bezierCurveTo(4, -6, 12, 0, 9.5, 17);
  g.bezierCurveTo(8, 13, 4, 11.5, -1, 12);
  g.bezierCurveTo(-7, 9, -9, 3, -7, -2);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,.55)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(1, -1);
  g.quadraticCurveTo(7, 1, 7.4, 8);
  g.stroke();
  // Cere: tan on a grown hen, pinkish on a young one.
  const cere = g.createRadialGradient(-1, -6, 1, 0, -4, 9);
  cere.addColorStop(0, art.young ? "#efc6cd" : "#e0b99a");
  cere.addColorStop(1, art.young ? "#c48f9f" : "#a9775a");
  g.fillStyle = cere;
  g.beginPath();
  g.ellipse(-0.5, -4.6, 7.4, 4.6, 0.42, 0, 7);
  g.fill();
  g.fillStyle = "#5c3b33";
  g.beginPath();
  g.ellipse(0.8, -5.2, 1.4, 1.1, 0.4, 0, 7);
  g.fill();
  g.restore();

  // Eye.
  const e = Math.max(0, Math.min(1, q.eye));
  g.save();
  g.translate(18, -143);
  g.fillStyle = "rgba(90,70,60,.35)";
  g.beginPath();
  g.ellipse(0, 0, 7.6, 7.4, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(0, 0, 6.3, 6.3, 0, 0, 7);
  g.save();
  g.clip();
  g.fillStyle = art.young ? art.eye : "#f2efe6";
  g.fillRect(-8, -8, 16, 16);
  g.fillStyle = art.eye;
  g.beginPath();
  g.arc(0.4, 0, art.young ? 6.4 : 4.7, 0, 7);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(2.1, -2.2, 1.7, 0, 7);
  g.fill();
  g.globalAlpha = 0.4;
  g.beginPath();
  g.arc(-1.8, 2.2, 1, 0, 7);
  g.fill();
  g.globalAlpha = 1;
  // Budgies close their eyes mostly from below.
  if (e < 0.99) {
    g.fillStyle = "#d6cdbf";
    g.fillRect(-8, 7 - (1 - e) * 11, 16, 16);
    g.fillRect(-8, -8, 16, (1 - e) * 5.2);
    g.strokeStyle = "#6d5a50";
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(-7, 7 - (1 - e) * 11);
    g.quadraticCurveTo(0, 8.5 - (1 - e) * 11, 7, 7 - (1 - e) * 11);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = "rgba(60,45,40,.75)";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, 0, 6.4, 0, 7);
  g.stroke();
  g.restore();
}

export function drawBird(g: Ctx, art: BirdArt, q: Pose) {
  const turn = Math.abs(q.face) < 0.18 ? 0.18 * Math.sign(q.face || 1) : q.face;
  g.save();
  g.translate(q.x, q.y);
  g.scale(turn, 1);
  const legs = q.open < 0.5;
  if (legs) leg(g, 6, 0, 0);
  g.save();
  g.translate(0, -58);
  g.rotate(q.lean);
  g.translate(0, 58);
  g.scale(1 + q.squash * 0.08, 1 - q.squash * 0.1);

  // A beat swings the wing from high, through edge on, to low.
  const lean = Math.max(0, q.lean);
  const swing = 0.16 - q.flap * 0.84;
  const beat = Math.abs(swing) < 0.14 ? (swing < 0 ? -0.14 : 0.14) : swing;
  if (q.open > 0.05) {
    // Far wing.
    g.save();
    g.translate(8, -92);
    g.rotate(0.2 - lean * 0.55 - q.flap * 0.18);
    g.scale(q.open * 0.92, 0.95 * q.open * beat);
    stamp(g, art.open);
    g.restore();
  }
  g.save();
  g.translate(-30, -10);
  g.rotate(q.tail);
  g.translate(30, 10);
  stamp(g, art.tail);
  g.restore();

  const w = 1 + q.fluff * 0.13;
  g.save();
  g.translate(-2, -4);
  g.scale(w, 1 - q.fluff * 0.03);
  g.translate(2, 4);
  stamp(g, art.body);
  g.restore();

  if (legs) {
    g.save();
    g.scale(1 / (1 + q.squash * 0.08), 1 / (1 - q.squash * 0.1));
    g.translate(0, -58);
    g.rotate(-q.lean);
    g.translate(0, 58);
    leg(g, -9, 0, 0, art.ring);
    g.restore();
  }
  if (q.foot > 0.02) leg(g, 10, q.foot, 0);

  if (q.open < 0.95) {
    g.save();
    g.globalAlpha = 1 - q.open;
    g.translate(-q.fluff * 3, q.fluff * 2);
    stamp(g, art.wing);
    g.restore();
  }

  // The near wing opens behind her head, so her face shows through every beat.
  if (q.open > 0.05) {
    g.save();
    g.translate(-10, -82);
    g.rotate(-0.12 - lean * 0.62 - q.flap * 0.18);
    g.scale(q.open, q.open * beat);
    stamp(g, art.open);
    g.restore();
  }

  g.save();
  g.translate(4 + q.hx, -106 + q.hy + q.fluff * 7);
  g.rotate(q.head);
  if (art.big) g.scale(art.big, art.big);
  g.scale(1 + q.fluff * 0.05, 1 - q.fluff * 0.02);
  g.translate(-4, 106);
  stamp(g, art.head);
  (art.face ?? face)(g, art, q);
  g.restore();

  g.restore();
  g.restore();
}
