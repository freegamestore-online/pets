/** The goldfish: scales, a deep body and a long tail that never stops moving. Her middle is at x, y. */
import type { Dress } from "./looks";
import { type Ctx, type Pose, rng, type Sprite, sprite, stamp } from "./art";

interface Look {
  back: string;
  side: string;
  belly: string;
  fin: string;
  edge: string;
  patch?: string;
  spots?: string;
}
export const FISH: Record<string, Look> = {
  gold: { back: "#e65a12", side: "#ff9a2b", belly: "#ffd58a", fin: "#ff8a24", edge: "#ffd9a0" },
  ruby: { back: "#d9361f", side: "#f4573a", belly: "#fff3ea", fin: "#fbd9cd", edge: "#ffffff", patch: "#fff6ef" },
  redcap: { back: "#e9e2da", side: "#fbf7f1", belly: "#ffffff", fin: "#f4efe8", edge: "#ffffff" },
  bronze: { back: "#3d2c17", side: "#7a5a2e", belly: "#c49a55", fin: "#6b4d26", edge: "#a98148" },
  lemon: { back: "#e8a50f", side: "#ffd640", belly: "#fff5bd", fin: "#ffd65a", edge: "#fff6c8" },
  ink: { back: "#1f1d27", side: "#494755", belly: "#8b8797", fin: "#35333f", edge: "#6d6a7a" },
  calico: { back: "#5f86ad", side: "#9cbfdc", belly: "#f3f1ec", fin: "#c9dbe8", edge: "#ffffff", patch: "#f08a3c", spots: "#262a38" },
};

export interface FishArt {
  look: Look;
  body: Sprite;
  young: boolean;
  breed: string;
  long: number;
}

const OUTLINE = "M66 -2C62 -20 40 -36 10 -37C-18 -37 -42 -22 -58 -5C-60 -2 -60 4 -58 7C-42 24 -20 37 8 36C38 35 60 18 66 4C67 2 67 0 66 -2Z";

export function paintFish({ breed, colour, mark }: Dress, young: boolean, k: number): FishArt {
  const c = FISH[colour] ?? FISH.gold!;
  const body = sprite(-66, -46, 140, 92, k, (g) => {
    const p = new Path2D(OUTLINE);
    const l = g.createLinearGradient(0, -38, 0, 38);
    l.addColorStop(0, c.back);
    l.addColorStop(0.42, c.side);
    l.addColorStop(0.78, c.belly);
    l.addColorStop(1, c.belly);
    g.fillStyle = l;
    g.fill(p);
    g.save();
    g.clip(p);
    const r = rng(12);
    if (c.patch) {
      g.fillStyle = c.patch;
      for (const [x, y, w, h] of [[-28, -18, 24, 17], [14, 16, 26, 14], [22, -30, 15, 10], [-50, 10, 12, 12]] as const) {
        g.beginPath();
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12) * 6.283;
          const m = 0.82 + r() * 0.3;
          g.lineTo(x + Math.cos(a) * w * m, y + Math.sin(a) * h * m);
        }
        g.fill();
      }
    }
    if (c.spots) {
      g.fillStyle = c.spots;
      for (let i = 0; i < 26; i++) {
        g.globalAlpha = 0.75;
        g.beginPath();
        g.ellipse(-50 + r() * 90, -30 + r() * 46, 1 + r() * 2.6, 1 + r() * 2, r() * 3, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    // Scales: rows of small arcs, light on the leading edge, dark behind.
    for (let row = -5; row <= 5; row++) {
      for (let i = 0; i < 13; i++) {
        const x = 30 - i * 7.6 - (row % 2 ? 3.8 : 0);
        const y = row * 6.6;
        g.strokeStyle = "rgba(60,20,5,.26)";
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(x + 2, y, 5.6, 1.9, 4.38);
        g.stroke();
        g.strokeStyle = "rgba(255,250,225,.42)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(x + 3.8, y, 5.4, 2.3, 3.98);
        g.stroke();
      }
    }
    // Head and gill plate.
    const h = g.createLinearGradient(0, -36, 0, 34);
    h.addColorStop(0, c.back);
    h.addColorStop(0.5, c.side);
    h.addColorStop(1, c.belly);
    g.fillStyle = h;
    g.beginPath();
    g.moveTo(34, -40);
    g.quadraticCurveTo(25, 0, 33, 40);
    g.lineTo(80, 40);
    g.lineTo(80, -40);
    g.fill();
    g.strokeStyle = "rgba(70,20,5,.42)";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(35, -21);
    g.bezierCurveTo(23, -8, 24, 13, 36, 24);
    g.stroke();
    const s = g.createRadialGradient(4, -20, 4, 4, -14, 54);
    s.addColorStop(0, "rgba(255,255,240,.55)");
    s.addColorStop(1, "rgba(255,255,240,0)");
    g.fillStyle = s;
    g.fillRect(-70, -40, 140, 60);
    const d = g.createLinearGradient(0, 10, 0, 38);
    d.addColorStop(0, "rgba(90,30,10,0)");
    d.addColorStop(1, "rgba(90,30,10,.34)");
    g.fillStyle = d;
    g.fillRect(-70, 8, 140, 32);
    g.fillStyle = "rgba(255,150,120,.35)";
    g.beginPath();
    g.ellipse(45, 9, 8, 5, 0, 0, 7);
    g.fill();
    g.restore();
  });
  return { look: c, body, young, breed, long: mark === "long" ? 1.42 : 1 };
}

/** A fin as a fan of rays from its root, each ray's tip moved by the water. */
function fin(g: Ctx, c: Look, root: [number, number][], tips: [number, number][], notch = 0.12) {
  g.beginPath();
  g.moveTo(...root[0]!);
  tips.forEach(([x, y], i) => {
    if (!i) g.quadraticCurveTo((root[0]![0] + x) / 2, (root[0]![1] + y) / 2 + (y > root[0]![1] ? -3 : 3), x, y);
    else {
      const [px, py] = tips[i - 1]!;
      const mx = (px + x) / 2;
      const my = (py + y) / 2;
      const end = root[root.length - 1]!;
      g.quadraticCurveTo(mx + (end[0] - mx) * notch, my + (end[1] - my) * notch, x, y);
    }
  });
  g.lineTo(...root[root.length - 1]!);
  g.closePath();
  const a = root[0]!;
  const f = tips[Math.floor(tips.length / 2)]!;
  const l = g.createLinearGradient(a[0], a[1], f[0], f[1]);
  l.addColorStop(0, c.side);
  l.addColorStop(0.35, c.fin);
  l.addColorStop(1, c.edge);
  g.globalAlpha = 0.86;
  g.fillStyle = l;
  g.fill();
  g.globalAlpha = 0.4;
  g.strokeStyle = c.back;
  g.lineWidth = 1;
  g.beginPath();
  tips.forEach(([x, y], i) => {
    const t = i / Math.max(1, tips.length - 1);
    const s = root[0]!;
    const e = root[root.length - 1]!;
    g.moveTo(s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t);
    g.lineTo(x * 0.96 + (s[0] + (e[0] - s[0]) * t) * 0.04, y);
  });
  g.stroke();
  g.globalAlpha = 1;
}

export function drawFish(g: Ctx, a: FishArt, q: Pose) {
  const c = a.look;
  const s = a.young ? 0.84 : 1;
  const turn = Math.abs(q.face) < 0.22 ? 0.22 * Math.sign(q.face || 1) : q.face;
  const w = q.swim;
  const clamp = 1 - q.fluff * 0.45; // an ill fish holds her fins in
  g.save();
  g.translate(q.x, q.y);
  g.scale(turn * s, s);
  g.rotate(q.lean);
  if (q.roll) g.rotate(q.roll);
  g.lineCap = "round";
  g.lineJoin = "round";
  const beat = Math.sin(w);
  const lag = Math.sin(w - 1.1);
  // Tail: two long lobes.
  const fancy = a.breed !== "";
  const L = a.long;
  if (fancy) g.scale(0.94, 1.14);
  const reach = 62 * L * (fancy ? 0.92 : 1) * (1 - Math.abs(beat) * 0.16);
  const lobes = (dy: number): [number, number][] =>
    [0, 1, 2, 3, 4].map((i) => {
      const t = i / 4;
      return [-56 - reach * (1 - t * 0.44), dy * (44 - t * 38) * clamp * (0.6 + L * 0.4) + lag * 9 * L * (1 - t * 0.5)];
    });
  if (fancy) {
    // The second half of a double tail, spread behind the first.
    const far = (dy: number) => lobes(dy).map(([x, y]): [number, number] => [x * 0.9 - 4, y * 1.18 + dy * 13]);
    g.save();
    g.globalAlpha = 0.8;
    fin(g, c, [[-48, -14], [-54, 0]], far(-1));
    fin(g, c, [[-48, 14], [-54, 2]], far(1));
    g.restore();
  }
  fin(g, c, [[-52, -8], [-54, 4]], lobes(-1));
  fin(g, c, [[-52, 9], [-54, -2]], lobes(1));
  // Back fin and the two under her.
  const back: [number, number][] = [0, 1, 2, 3, 4, 5].map((i) => [22 - i * 13 - lag * 2 - 6, -34 - (31 - i * 3.4) * (0.4 + L * 0.6) * clamp * (i === 0 ? 0.72 : 1) + beat * i * 0.6]);
  fin(g, c, [[25, -34], [-30, -28]], back, 0.1);
  fin(g, c, [[-22, 28], [-38, 19]], [0, 1, 2, 3].map((i) => [-32 - i * 7 + lag * 3, 28 + (24 - i * 5) * clamp]));
  fin(g, c, [[12, 34], [0, 34]], [0, 1, 2, 3].map((i) => [6 - i * 8 + lag * 3, 34 + (20 - i * 3) * clamp]));
  g.save();
  g.scale(1, 1 + q.squash * 0.02);
  stamp(g, a.body);
  g.restore();
  if (a.breed === "oranda") {
    // Her cap of soft bumps.
    const col = c === FISH.redcap ? "#dd3d24" : c.back;
    const lit = c === FISH.redcap ? "#f5745a" : c.side;
    for (const [x, y, r] of [[22, -30, 9], [33, -31, 10], [44, -27, 10], [54, -19, 9], [28, -23, 9], [40, -20, 9], [58, -10, 6], [30, -13, 7]] as const) {
      const b = g.createRadialGradient(x - r * 0.3, y - r * 0.45, 1, x, y, r);
      b.addColorStop(0, lit);
      b.addColorStop(1, col);
      g.fillStyle = b;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  }
  // Mouth.
  const o = Math.max(0.12, q.beak);
  g.fillStyle = "#5a1d14";
  g.beginPath();
  g.ellipse(64, 5, 2.6 + o * 2.4, 1.2 + o * 5, 0.1, 0, 7);
  g.fill();
  g.strokeStyle = c.side;
  g.lineWidth = 3.4;
  g.stroke();
  g.save();
  if (a.breed === "moor") {
    // Her eyes stand out from her head on domes.
    const dome = g.createRadialGradient(44, -14, 2, 47, -9, 17);
    dome.addColorStop(0, c.belly);
    dome.addColorStop(0.5, c.side);
    dome.addColorStop(1, c.back);
    g.fillStyle = dome;
    g.beginPath();
    g.arc(47, -10, 16, 0, 7);
    g.fill();
    g.translate(47, -9);
    g.scale(1.3, 1.3);
    g.translate(-47, 8);
  }
  // Eye.
  g.fillStyle = "#fff4d6";
  g.beginPath();
  g.arc(47, -8, 9.2, 0, 7);
  g.fill();
  g.fillStyle = c === FISH.ink ? "#d9a63a" : "#e2a531";
  g.beginPath();
  g.arc(47.4, -8, 7.6, 0, 7);
  g.fill();
  g.fillStyle = "#171212";
  g.beginPath();
  g.arc(48, -7.600, 5.6, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(50.2, -10.4, 2, 0, 7);
  g.fill();
  if (q.eye < 0.95) {
    // Fish can't blink; a droop of the brow reads as sleepy.
    g.save();
    g.beginPath();
    g.arc(47, -8, 9.6, 0, 7);
    g.clip();
    g.fillStyle = c.side;
    g.fillRect(36, -19, 24, 20 * (1 - q.eye) * 0.62);
    g.restore();
  }
  g.restore();
  // Side fin, paddling.
  const f = Math.sin(w * 0.7) * 0.5 + q.foot * 0.8;
  fin(g, c, [[22, 8], [18, 17]], [0, 1, 2, 3].map((i) => [2 - i * 3 + f * 4, 12 + i * 7 * clamp + f * 9]));
  g.restore();
}
