/** Paints the parrot: she perches and flies as the budgie does, with a big hooked beak and plumage of her own. */
import type { Dress } from "./looks";
import { type BirdArt, BODY, type Ctx, down, feather, HEAD, type Pose, rng, sprite } from "./art";

interface Look {
  body: [string, string, string]; // light, mid, shade
  head: [string, string, string];
  wing: [string, string, string]; // shoulder, middle, long feathers
  rim: string; // edge of each feather
  tail: string;
  tailEdge: string;
  bare: string | null; // skin round her eye
  lines?: string; // fine feathers across the bare skin
  brow?: string;
  crest?: string;
  beak: [string, string, string];
  iris: string;
  long: number; // tail
}

export const PARROT: Record<string, Look> = {
  grey: { body: ["#c9ccd1", "#a3a7ae", "#6d7179"], head: ["#dcdee1", "#b4b7bd", "#7e828a"], wing: ["#9a9ea6", "#858991", "#5b5f68"], rim: "#c6c9ce", tail: "#c8262f", tailEdge: "#ec5a55", bare: "#f1f0ec", beak: ["#5a5558", "#2e2a2d", "#141214"], iris: "#f0d874", long: 0.8 },
  red: { body: ["#f4614c", "#d92f2c", "#93161f"], head: ["#f4614c", "#d92f2c", "#9b1a21"], wing: ["#d92f2c", "#f5c02e", "#2468b8"], rim: "#ffe08a", tail: "#c8242a", tailEdge: "#f0704a", bare: "#fbf3ea", beak: ["#fffaf0", "#eadfca", "#6b5a4b"], iris: "#f3e27c", long: 1.5 },
  blue: { body: ["#ffd95e", "#f4ae1e", "#c67810"], head: ["#58b7ea", "#2a86cc", "#1c5a98"], wing: ["#2f94d6", "#2478c0", "#1b4f94"], rim: "#7cc6ee", tail: "#1f63aa", tailEdge: "#69b4e6", bare: "#fbf7ee", lines: "#2a2a2e", brow: "#5aa84a", beak: ["#54504f", "#2b2829", "#121011"], iris: "#f1e9a4", long: 1.5 },
  green: { body: ["#93d85e", "#4fae3d", "#26742d"], head: ["#ffe45c", "#f1c52d", "#6fb23c"], wing: ["#4fae3d", "#3a9738", "#24507e"], rim: "#a9dc74", tail: "#3f9a38", tailEdge: "#c7dd5a", bare: "#e8ecdf", beak: ["#f1e2c4", "#d3b88c", "#7f6747"], iris: "#ef9a3a", long: 0.85 },
  pink: { body: ["#f9a9b8", "#e97c95", "#b24f6b"], head: ["#fdd3d6", "#f5b0b9", "#df8397"], wing: ["#c3c8cf", "#a4aab3", "#767c87"], rim: "#e2e5e9", tail: "#8b919b", tailEdge: "#c9cdd4", bare: "#e8c3c0", crest: "#fbd9db", beak: ["#fbf3e6", "#e2d4bf", "#9c8b74"], iris: "#4a2622", long: 0.8 },
};
PARROT.timneh = { ...PARROT.grey!, body: ["#9da1a9", "#777c85", "#494d56"], head: ["#b5b9c0", "#898e97", "#575b64"], wing: ["#6d717a", "#5a5e67", "#3b3f47"], rim: "#969ba4", tail: "#5e2632", tailEdge: "#8d4450", beak: ["#cdb39a", "#6b5a52", "#1c181a"] };
PARROT.bluefront = { ...PARROT.green!, head: ["#7cc6ea", "#f3cf3a", "#5fae3c"], crest: undefined };
PARROT.white = { ...PARROT.pink!, body: ["#ffffff", "#f3f1ec", "#c9c6c0"], head: ["#ffffff", "#f6f4ef", "#d5d2cb"], wing: ["#fbfaf6", "#efece5", "#d3cfc6"], rim: "#ffffff", tail: "#efeadd", tailEdge: "#fff6cf", bare: "#eef0f2", crest: "#f2d64a", beak: ["#5a5558", "#2e2a2d", "#141214"], iris: "#2a1a14" };

type Art = BirdArt & { look: Look };

function plumed(g: Ctx, d: string, c: [string, string, string], box: [number, number, number, number], n: number, rnd: () => number, cx: number, cy: number, r: number) {
  const path = new Path2D(d);
  const base = g.createRadialGradient(cx, cy, 5, cx - 14, cy + 12, r);
  base.addColorStop(0, c[0]);
  base.addColorStop(0.5, c[1]);
  base.addColorStop(1, c[2]);
  g.fillStyle = base;
  g.fill(path);
  down(g, path, box, n, [c[0], c[0], c[1], c[2], "#ffffff"], (x, y) => 1.75 + x * 0.006 - (y - cy) * 0.002, rnd);
  return path;
}

function paintBody(g: Ctx, p: Look, rnd: () => number) {
  const path = plumed(g, BODY, p.body, [-48, -140, 92, 154], 1900, rnd, 18, -78, 80);
  g.save();
  g.clip(path);
  // Scales of feathers over her breast.
  for (let y = -110; y < 6; y += 11) {
    for (let x = -20; x < 44; x += 11) {
      const ox = x + ((y / 11) % 2 ? 5.5 : 0);
      g.strokeStyle = p.body[2];
      g.globalAlpha = 0.24;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(ox, y, 7, 0.3, 2.8);
      g.stroke();
      g.strokeStyle = "#ffffff";
      g.globalAlpha = 0.22;
      g.beginPath();
      g.arc(ox, y - 1.8, 7, 0.5, 2.5);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  const rim = g.createLinearGradient(-6, 12, 14, -34);
  rim.addColorStop(0, "rgba(10,16,26,.44)");
  rim.addColorStop(1, "rgba(10,16,26,0)");
  g.fillStyle = rim;
  g.fillRect(-60, -60, 120, 80);
  g.restore();
}

function paintTail(g: Ctx, p: Look) {
  const n = p.long;
  for (const [x, y, l] of [[-31, -8, 74], [-28, -6, 84], [-34, -8, 58], [-24, -5, 92]] as const) feather(g, x, y, l * n, n > 1 ? 14 : 19, 1.97 + (x + 28) * 0.012, p.tailEdge, p.tail, 1.5, n > 1 ? 0.8 : 0.5);
  for (const [x, y, l] of [[-37, -14, 38], [-22, -10, 36], [-30, -14, 40]] as const) feather(g, x, y, l, 16, 1.95, p.rim, p.wing[0], 1.2, 0.6);
}

function paintWing(g: Ctx, p: Look) {
  const at = (t: number, u: number, w: number) => [-5 - 45 * t + 0.945 * u * w, -106 + 130 * t + 0.327 * u * w] as const;
  const dir = 1.9;
  for (let i = 5; i >= 0; i--) {
    const [x, y] = at(0.5 - i * 0.012, -0.5 + i * 0.17, 21);
    feather(g, x, y, 74 - i * 6, 15, dir + 0.03 - i * 0.022, p.rim, p.wing[2], 0.8, 0.8);
  }
  for (let i = 0; i < 7; i++) {
    const u = 0.95 - i * 0.3;
    const [x, y] = at(0.39 + Math.abs(u) * 0.02, u, 22);
    feather(g, x, y, 42 - Math.max(0, u) * 9, 15.5, dir + 0.05 - u * 0.12, p.rim, p.wing[2], 1.1, 0.7);
  }
  const rows = 7;
  for (let r = rows - 1; r >= 0; r--) {
    const t = 0.02 + r * 0.064;
    const half = 12 + Math.sin(Math.min(1, (r + 1.4) / rows) * 2.4) * 13;
    const size = 11 + r * 2;
    const n = Math.round(half / 4.8) + 1;
    for (let i = 0; i < n; i++) {
      const u = -1 + (2 * (i + (r % 2) * 0.35)) / (n - 0.65);
      if (u > 1.08) continue;
      const [x, y] = at(t, u, half);
      feather(g, x, y, size * 1.5, size * 1.05, dir - u * 0.34, p.rim, r > 3 ? p.wing[1] : p.wing[0], 0.9, 0.7);
    }
  }
  g.globalCompositeOperation = "source-atop";
  const l = g.createLinearGradient(-50, -60, 22, -50);
  l.addColorStop(0, "rgba(8,14,26,.3)");
  l.addColorStop(0.45, "rgba(8,14,26,0)");
  l.addColorStop(1, "rgba(255,250,220,.2)");
  g.fillStyle = l;
  g.fillRect(-80, -120, 130, 180);
  g.globalCompositeOperation = "source-over";
}

function paintOpen(g: Ctx, p: Look) {
  for (let i = 0; i < 9; i++) feather(g, -8 - i * 2.2, -46 + i * 3.5, 70 - i * 3, 16, -1.72 - i * 0.12, p.rim, p.wing[2], 0.9, 0.82);
  for (let i = 0; i < 8; i++) feather(g, -6 - i * 1.5, -34 + i * 5.4, 52 - i * 1.6, 17, -2.55 - i * 0.12, p.rim, p.wing[2], 1.2, 0.8);
  for (let r = 4; r >= 0; r--) {
    for (let i = 0; i < 8; i++) {
      const k = i / 7;
      feather(g, -2 - r * 4.6 - k * 3, -52 + k * 56 + r * 1.2, 18 - r * 0.6, 14, -2.0 - k * 1.35, p.rim, r > 2 ? p.wing[1] : p.wing[0], 1, 0.7);
    }
  }
  g.fillStyle = p.wing[0];
  g.beginPath();
  g.ellipse(-1, -24, 5.5, 34, 0.04, 0, 7);
  g.fill();
}

function paintHead(g: Ctx, p: Look, rnd: () => number) {
  if (p.crest) for (let i = 0; i < 6; i++) feather(g, 12 - i * 6, -156 + i * 2.4, 36 - i * 2.2, 11, -1.72 - i * 0.24, "#ffffff", p.crest, 1, 0.6);
  const path = plumed(g, HEAD, p.head, [-42, -176, 92, 98], 900, rnd, 16, -150, 60);
  g.save();
  g.clip(path);
  // Neck feathers run into the body.
  const n = g.createLinearGradient(0, -112, 0, -92);
  n.addColorStop(0, `${p.body[1]}00`);
  n.addColorStop(1, p.body[1]);
  g.fillStyle = n;
  g.fillRect(-50, -114, 110, 40);
  if (p.brow) {
    g.fillStyle = p.brow;
    g.beginPath();
    g.ellipse(33, -160, 13, 11, 0.5, 0, 7);
    g.fill();
  }
  if (p.bare) {
    g.fillStyle = p.bare;
    g.beginPath();
    if (p.long > 1) g.ellipse(23, -134, 18, 19, 0.3, 0, 7);
    else g.ellipse(19, -142, 13, 11, 0.1, 0, 7);
    g.fill();
    if (p.long > 1) {
      g.strokeStyle = p.lines ?? p.head[1];
      g.lineWidth = 1;
      g.setLineDash([2.4, 1.8]);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(8 + i, -132 + i * 4.4);
        g.quadraticCurveTo(20, -128 + i * 4.6, 36, -128 + i * 3.6);
        g.stroke();
      }
      g.setLineDash([]);
    }
  }
  g.restore();
}

function face(g: Ctx, art: BirdArt, q: Pose) {
  const p = (art as Art).look;
  const o = q.beak;
  if (o > 0.05) {
    g.fillStyle = "#4a2023";
    g.beginPath();
    g.ellipse(41, -124, 7, 4 + o * 7, 0.2, 0, 7);
    g.fill();
    g.fillStyle = "#8d6a70";
    g.beginPath();
    g.ellipse(41, -121 + o * 3, 4.4, 2.6 + o * 2, 0.2, 0, 7);
    g.fill();
  }
  // Lower half of the beak.
  g.save();
  g.translate(30, -124);
  g.rotate(o * 0.5);
  g.fillStyle = p.beak[2];
  g.beginPath();
  g.moveTo(-3, -4);
  g.quadraticCurveTo(-2, 10, 9, 11);
  g.quadraticCurveTo(15, 7, 14, 0);
  g.closePath();
  g.fill();
  g.restore();
  // Upper half: deep, and curved over to a point.
  g.save();
  g.translate(34, -142);
  g.rotate(-o * 0.22);
  const b = g.createLinearGradient(-6, -10, 22, 24);
  b.addColorStop(0, p.beak[0]);
  b.addColorStop(0.55, p.beak[1]);
  b.addColorStop(1, p.beak[2]);
  g.fillStyle = b;
  g.beginPath();
  g.moveTo(-9, -7);
  g.bezierCurveTo(8, -16, 28, -4, 20, 33);
  g.bezierCurveTo(17, 22, 12, 17, 4, 18);
  g.bezierCurveTo(-6, 17, -12, 6, -9, -7);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,.5)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(3, -7);
  g.quadraticCurveTo(16, -4, 17.5, 11);
  g.stroke();
  g.fillStyle = "rgba(30,20,18,.65)";
  g.beginPath();
  g.ellipse(-3, -5, 1.8, 1.5, 0.4, 0, 7);
  g.fill();
  g.restore();
  // Eye: a pale ring round a dark centre that narrows when she is keen.
  const e = Math.max(0, Math.min(1, q.eye));
  g.save();
  g.translate(16, -145);
  g.fillStyle = "rgba(40,30,30,.55)";
  g.beginPath();
  g.arc(0, 0, 8, 0, 7);
  g.fill();
  g.beginPath();
  g.arc(0, 0, 6.8, 0, 7);
  g.save();
  g.clip();
  g.fillStyle = art.young ? "#8a8078" : p.iris;
  g.fillRect(-8, -8, 16, 16);
  g.fillStyle = "#100b0b";
  g.beginPath();
  g.arc(0.4, 0, 4.6 - q.open * 1.4, 0, 7);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(2.2, -2.4, 1.9, 0, 7);
  g.fill();
  if (e < 0.99) {
    g.fillStyle = p.bare ?? p.head[1];
    g.fillRect(-8, 7 - (1 - e) * 9, 16, 16);
    g.fillRect(-8, -8, 16, (1 - e) * 7);
    g.strokeStyle = "rgba(60,40,40,.7)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-7, 7 - (1 - e) * 8);
    g.lineTo(7, 7 - (1 - e) * 8);
    g.stroke();
  }
  g.restore();
  g.restore();
}

export function paintParrot({ colour, wear }: Dress, young: boolean, k: number): Art {
  const look = PARROT[colour] ?? PARROT.red!;
  const rnd = rng(11);
  return {
    tail: sprite(-100, -30, 110, 175, k, (g) => paintTail(g, look)),
    body: sprite(-52, -146, 102, 166, k, (g) => paintBody(g, look, rnd)),
    wing: sprite(-84, -124, 130, 190, k, (g) => paintWing(g, look)),
    open: sprite(-105, -130, 135, 165, k, (g) => paintOpen(g, look)),
    head: sprite(-46, -196, 100, 122, k, (g) => paintHead(g, look, rnd)),
    ring: wear,
    cheek: look.bare ?? look.head[0],
    eye: look.iris,
    young,
    face,
    look,
  };
}
