/** Paints the tortoise: a domed shell painted once, with the head, legs and tail that come and go under it. */
import type { Dress } from "./looks";
import { type Ctx, type Pose, rng, type Sprite, sprite, stamp } from "./art";

type P = [number, number];
interface Look {
  shell: [string, string, string]; // light, mid, dark
  plate: string; // dark markings on each plate
  rim: string;
  skin: [string, string, string];
  star?: boolean;
  spots?: number; // how strong her markings are
  flare?: boolean; // a frill round the back of her shell
}

export const TORTOISE: Record<string, Look> = {
  honey: { shell: ["#f3d583", "#d3a548", "#8b6424"], plate: "#3f2c19", rim: "#e6c067", skin: ["#c9b072", "#a08a4f", "#6b5a30"] },
  sand: { shell: ["#e9d3a4", "#c3a16b", "#7f6239"], plate: "#5f4629", rim: "#d8bc84", skin: ["#d6c08e", "#ae9763", "#75623c"] },
  olive: { shell: ["#bdb66b", "#8c8841", "#555423"], plate: "#33331a", rim: "#a9a357", skin: ["#c3bb74", "#969049", "#5f5c2c"] },
  dark: { shell: ["#7d6a57", "#4c3f36", "#251e1b"], plate: "#d5a95a", rim: "#b98f4c", skin: ["#8f8272", "#62584d", "#3a332d"] },
  star: { shell: ["#8a6a45", "#54402b", "#2c2118"], plate: "#f0d58c", rim: "#e8cb82", skin: ["#dcc894", "#b39e67", "#7a693f"], star: true },
};

export interface TortoiseArt {
  shell: Sprite;
  head: Sprite;
  look: Look;
  young: boolean;
  shape: [number, number];
}
const SHAPE: Record<string, [number, number]> = { horsfield: [0.93, 0.9], spur: [1.02, 1.06], marginated: [1.12, 1.0] };

const SCALE = 1.06;
const DOME = "M-84 -30 C-86 -74 -48 -112 2 -112 C50 -112 82 -78 82 -36 C84 -28 78 -23 70 -22 C30 -14 -36 -13 -72 -20 C-82 -22 -85 -26 -84 -30 Z";

function plate(g: Ctx, pts: P[], c: Look, rnd: () => number) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const ring = (k: number) => {
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length]!;
      const q = (v: number, m: number) => m + (v - m) * k;
      const mx = q((x + nx) / 2, cx);
      const my = q((y + ny) / 2, cy);
      if (!i) {
        const [lx, ly] = pts[pts.length - 1]!;
        g.moveTo(q((x + lx) / 2, cx), q((y + ly) / 2, cy));
      }
      g.quadraticCurveTo(q(x, cx) * 0.7 + mx * 0.15 + q(x, cx) * 0.15, q(y, cy), mx, my);
    });
    g.closePath();
  };
  ring(0.94);
  const f = g.createRadialGradient(cx, cy - 6, 2, cx, cy, 34);
  f.addColorStop(0, c.shell[0]);
  f.addColorStop(0.55, c.shell[1]);
  f.addColorStop(1, c.shell[2]);
  g.fillStyle = f;
  g.fill();
  if (c.star) {
    g.save();
    ring(0.92);
    g.clip();
    g.strokeStyle = c.plate;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      g.stroke();
    }
    g.restore();
    ring(0.26);
    g.fillStyle = c.plate;
    g.fill();
  } else {
    ring(0.24 + 0.12 * (c.spots ?? 1));
    g.globalAlpha = Math.min(0.95, 0.72 * (c.spots ?? 1));
    g.fillStyle = c.plate;
    g.fill();
    g.globalAlpha = 1;
  }
  // Growth rings, one for each summer.
  for (const k of [0.86, 0.74, 0.62, 0.5]) {
    ring(k + (rnd() - 0.5) * 0.02);
    g.strokeStyle = k === 0.62 ? "rgba(255,245,215,.28)" : "rgba(40,25,12,.28)";
    g.lineWidth = 1.3;
    g.stroke();
  }
  ring(0.94);
  g.strokeStyle = "rgba(35,22,12,.62)";
  g.lineWidth = 2.4;
  g.stroke();
}

function paintShell(g: Ctx, c: Look) {
  const rnd = rng(4);
  const path = new Path2D(DOME);
  if (c.flare) {
    // Scalloped plates sweep out behind her.
    for (const [x, y, r] of [[-74, -25, 0.12], [-79, -34, 0.42]] as const) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.scale(0.8, 1.05);
      g.fillStyle = c.rim;
      g.strokeStyle = c.shell[2];
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(6, -9);
      g.quadraticCurveTo(-20, -9, -27, 5);
      g.quadraticCurveTo(-13, 10, 8, 8);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = c.shell[2];
      g.beginPath();
      g.moveTo(5, -7);
      g.quadraticCurveTo(-10, -6, -15, 2);
      g.lineTo(5, 2);
      g.fill();
      g.restore();
    }
  }
  g.fillStyle = c.shell[2];
  g.fill(path);
  g.save();
  g.clip(path);
  // Edge plates first, then the ribs, then the row along the top.
  for (let i = 0; i < 10; i++) {
    const x = -88 + i * 17.6;
    const lift = Math.sin((i / 9) * Math.PI) * 3;
    plate(g, [[x, -46 - lift], [x + 17, -46 - lift], [x + 19, -12], [x + 1, -12]], { ...c, shell: [c.rim, c.shell[1], c.shell[2]] }, rnd);
  }
  plate(g, [[-92, -44], [-62, -84], [-44, -76], [-40, -46]], c, rnd);
  plate(g, [[-44, -76], [-4, -80], [0, -47], [-40, -46]], c, rnd);
  plate(g, [[-4, -80], [36, -78], [42, -47], [0, -47]], c, rnd);
  plate(g, [[36, -78], [56, -88], [90, -46], [42, -47]], c, rnd);
  plate(g, [[-64, -84], [-40, -108], [-24, -122], [-20, -78], [-44, -76]], c, rnd);
  plate(g, [[-24, -122], [24, -122], [18, -80], [-20, -78]], c, rnd);
  plate(g, [[24, -122], [44, -108], [60, -86], [38, -78], [18, -80]], c, rnd);
  const l = g.createLinearGradient(-20, -116, 20, -14);
  l.addColorStop(0, "rgba(255,246,215,.42)");
  l.addColorStop(0.36, "rgba(255,246,215,0)");
  l.addColorStop(0.7, "rgba(30,16,8,0)");
  l.addColorStop(1, "rgba(30,16,8,.45)");
  g.fillStyle = l;
  g.fillRect(-100, -130, 200, 130);
  g.restore();
}

function scales(g: Ctx, c: Look, box: [number, number, number, number], n: number, seed: number) {
  const rnd = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = box[0] + rnd() * box[2];
    const y = box[1] + rnd() * box[3];
    g.fillStyle = [c.skin[0], c.skin[0], c.skin[2]][i % 3]!;
    g.globalAlpha = 0.45;
    g.beginPath();
    g.ellipse(x, y, 2.6 + rnd() * 2, 2 + rnd() * 1.4, 0.3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Her head and neck, the neck's root at 0, 0. */
function paintHead(g: Ctx, c: Look) {
  const path = new Path2D("M-30 12 C-16 10 2 2 10 -8 C12 -24 26 -34 44 -32 C60 -30 68 -19 66 -7 C64 3 54 7 42 7 C30 14 6 27 -28 31 Z");
  const f = g.createLinearGradient(0, -34, 6, 30);
  f.addColorStop(0, c.skin[0]);
  f.addColorStop(0.5, c.skin[1]);
  f.addColorStop(1, c.skin[2]);
  g.fillStyle = f;
  g.fill(path);
  g.save();
  g.clip(path);
  scales(g, c, [-30, -34, 78, 64], 120, 5);
  g.strokeStyle = "rgba(50,35,18,.35)";
  g.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-24 + i * 10, 8 - i * 3);
    g.quadraticCurveTo(-18 + i * 10, 18 - i * 2, -21 + i * 11, 32);
    g.stroke();
  }
  g.fillStyle = c.skin[2];
  g.globalAlpha = 0.55;
  g.beginPath();
  g.ellipse(62, -9, 9, 13, 0.1, 0, 7);
  g.fill();
  g.restore();
  g.globalAlpha = 1;
  g.fillStyle = "rgba(35,22,14,.8)";
  g.beginPath();
  g.arc(62, -17, 1.6, 0, 7);
  g.fill();
}

function limb(g: Ctx, c: Look, x: number, y: number, fx: number, fy: number, w: number, far: boolean, seed: number) {
  g.save();
  const a = Math.atan2(fy - y, fx - x) - Math.PI / 2;
  g.translate(x, y);
  g.rotate(a);
  const len = Math.hypot(fx - x, fy - y);
  const path = new Path2D(`M${-w} -6 C${-w * 1.05} ${len * 0.5} ${-w * 0.86} ${len - 6} ${-w * 0.95} ${len - 1} C${-w * 0.6} ${len + 2} ${w * 0.8} ${len + 2} ${w * 1.08} ${len - 1} C${w * 0.96} ${len * 0.6} ${w * 1.06} ${len * 0.3} ${w} -6 Z`);
  const f = g.createLinearGradient(-w, 0, w, 0);
  f.addColorStop(0, c.skin[2]);
  f.addColorStop(0.55, c.skin[1]);
  f.addColorStop(1, c.skin[0]);
  g.fillStyle = f;
  g.fill(path);
  g.save();
  g.clip(path);
  scales(g, c, [-w, -4, w * 2, len + 4], 34, seed);
  if (far) {
    g.fillStyle = "rgba(30,18,8,.36)";
    g.fillRect(-40, -20, 80, 100);
  }
  g.restore();
  g.fillStyle = "#e9dcc0";
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(-w * 0.62 + i * w * 0.46, len - 1, 2.5, 3.6, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

export function paintTortoise({ breed, colour, mark }: Dress, young: boolean, k: number): TortoiseArt {
  const base = TORTOISE[colour] ?? TORTOISE.honey!;
  const look: Look = { ...base, flare: breed === "marginated", spots: mark === "bold" ? 1.4 : mark === "soft" ? 0.45 : 1 };
  return {
    look,
    young,
    shape: SHAPE[breed] ?? [1, 1],
    shell: sprite(-112, -120, 204, 114, k, (g) => paintShell(g, look)),
    head: sprite(-36, -42, 112, 80, k, (g) => paintHead(g, look)),
  };
}

/** How far out of her shell she is, 0 to 1. */
const outside = (q: Pose) => Math.max(0, 1 - q.fluff * 1.15 - q.lie * 0.34 - q.roll * 2);

export function drawTortoise(g: Ctx, a: TortoiseArt, q: Pose) {
  const c = a.look;
  const turn = Math.abs(q.face) < 0.2 ? 0.2 * Math.sign(q.face || 1) : q.face;
  const size = SCALE * (a.young ? 0.84 : 1);
  const out = outside(q);
  const low = Math.max(q.lie, q.fluff) * 11;
  g.save();
  g.translate(q.x, q.y);
  const high = Math.max(0, -q.y);
  g.fillStyle = `rgba(35,20,8,${0.28 * Math.max(0, 1 - high / 260)})`;
  g.beginPath();
  g.ellipse(4 * turn, 2 + high, 96 * size * Math.abs(turn), 8 * size, 0, 0, 7);
  g.fill();
  g.scale(turn * size * a.shape[0], size * a.shape[1] * (1 - q.squash * 0.02));
  const up = q.rear;
  g.save();
  // Reaching up she rocks back on her hind legs.
  g.translate(-46, 0);
  g.rotate(q.lean * 0.3 - up * 0.42);
  g.translate(46, low);
  const s = (f: number): P => [Math.cos(q.step + f) * 13 * q.run, -Math.max(0, Math.sin(q.step + f)) * 9 * q.run];
  const foot = (x: number, f: number, back: boolean): P => {
    const [dx, dy] = s(f);
    const y = back ? dy : dy - up * 8;
    return [x * (0.6 + out * 0.4) + dx, y - low];
  };
  // Tail.
  g.fillStyle = c.skin[2];
  g.beginPath();
  g.moveTo(-74, -30);
  g.quadraticCurveTo(-96 - out * 6, -20 + q.tail * 5, -94 - out * 8, -10 + q.tail * 8);
  g.quadraticCurveTo(-84, -12, -70, -18);
  g.fill();
  if (out > 0.7) {
    limb(g, c, -46, -28, ...foot(-48, 3.4, true), 14, true, 2);
    limb(g, c, 40, -28, ...foot(46, 2.6, false), 13, true, 3);
  }
  // Head: in and out along her neck.
  if (out > 0.05) {
    const d = q.dip;
    g.save();
    g.beginPath();
    g.rect(-60, -260, 300, 340);
    g.clip();
    g.translate(58 - (1 - out) * 62 + d * 4 + q.hx, -36 + q.hy + d * 4);
    g.rotate(d * 0.62 - 0.06 + q.head * 0.8 - up * 0.2 - q.sit * 0.1);
    stamp(g, a.head);
    if (q.beak > 0.05) {
      g.fillStyle = "#6b2a2c";
      g.beginPath();
      g.moveTo(66, -7);
      g.quadraticCurveTo(58, -5, 46, -4);
      g.quadraticCurveTo(54, 2 + q.beak * 9, 65, -1 + q.beak * 9);
      g.fill();
      g.fillStyle = "#e08d8c";
      g.beginPath();
      g.ellipse(58, -1 + q.beak * 4, 5, 1.6 + q.beak * 1.8, 0.1, 0, 7);
      g.fill();
    } else {
      g.strokeStyle = "rgba(45,28,14,.75)";
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(66, -8);
      g.quadraticCurveTo(56, -2, 44, -7);
      g.stroke();
    }
    const e = Math.max(0, Math.min(1, q.eye));
    g.translate(47, -18);
    g.fillStyle = c.skin[2];
    g.beginPath();
    g.ellipse(0, 0, 8.4, 7.8, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(0, 0, 6.6, 0, 7);
    g.clip();
    g.fillStyle = "#1a0f0a";
    g.fillRect(-8, -8, 16, 16);
    g.fillStyle = "#6a4422";
    g.beginPath();
    g.arc(-0.5, 2, 4.4, 0, 7);
    g.fill();
    g.fillStyle = "#120a07";
    g.beginPath();
    g.arc(0.5, 0, 4.2, 0, 7);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(2.2, -2.4, 2, 0, 7);
    g.fill();
    if (e < 0.99) {
      g.fillStyle = c.skin[1];
      g.fillRect(-8, 8 - (1 - e) * 13, 16, 16);
      g.fillRect(-8, -9, 16, (1 - e) * 5);
      g.strokeStyle = "rgba(45,28,14,.7)";
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-8, 8 - (1 - e) * 13);
      g.lineTo(8, 8 - (1 - e) * 13);
      g.stroke();
    }
    g.restore();
  }
  stamp(g, a.shell);
  if (out > 0.12) {
    limb(g, c, -58, -26, ...foot(-64, 0, true), 15, false, 7);
    const lift = q.foot;
    const [fx, fy] = foot(58, 5.8, false);
    limb(g, c, 52, -27, fx + lift * 22, fy - lift * 30, 14, false, 8);
  } else {
    // Tucked in: two scaly elbows close the front of her shell.
    g.fillStyle = c.skin[2];
    for (const x of [-62, 62]) {
      g.beginPath();
      g.ellipse(x, -17, 15, 8, 0, 0, 7);
      g.fill();
    }
  }
  // The lip of the shell hangs over the tops of her legs.
  g.save();
  g.beginPath();
  g.rect(-92, -44, 184, 20);
  g.clip();
  stamp(g, a.shell);
  g.restore();
  g.restore();
  g.restore();
}

/** Middle of her shell, for brushing, stroking and a drying towel. */
export const shellAt = (t: number, u: number): P => [(-48 + t * 96 + u * 8) * SCALE, (-62 - Math.sin(t * Math.PI) * 14) * SCALE];
