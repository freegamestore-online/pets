/** The kitchen itself, the budgie's cage, and the sink. World units: the worktop starts at `counter`; in floor scenes it sits higher. */
import { type Ctx, rng } from "./art";
import type { Pet } from "./sim";

export interface View {
  w: number; // world units across
  top: number; // y at the top of the canvas
  bottom: number;
  counter: number; // where wall meets worktop
  floor?: number; // where cupboards meet floor, when she lives down there
}

export const FLOOR = 98; // cage tray
const WALLS: Record<string, [string, string, string]> = {
  cream: ["#efe6d6", "#e4d8c3", "#cfc0a6"],
  sage: ["#c3d3bd", "#b3c6ac", "#97ad90"],
  sky: ["#c0d6e2", "#aec8d7", "#8fadbf"],
  rose: ["#efcfc9", "#e6bfb8", "#cc9f98"],
};

export const hobX = (v: View) => (v.w < 420 ? v.w / 2 - 20 : Math.min(v.w / 2 - 76, 300));
export const windowBox = (v: View) => {
  const x = v.w < 420 ? -v.w / 2 - 18 : -v.w / 2 + Math.min(60, (v.w - 420) * 0.22);
  const y = Math.max(v.top + 14, -262);
  return { x, y, w: 148, h: Math.min(225, v.counter - 38 - y) };
};

function round(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function grad(g: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) l.addColorStop(o, c);
  return l;
}

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(",")})`;

/** How bright it is outside, 0 to 1, and how orange. */
export function sun(clock: number) {
  const up = Math.max(0, Math.min(1, (clock - 0.22) / 0.1, (0.86 - clock) / 0.1));
  const low = Math.max(0, 1 - Math.abs(clock - 0.28) / 0.08, 1 - Math.abs(clock - 0.79) / 0.08);
  return { up, low };
}

/** The garden outside, seen through an opening. */
export function paintGarden(g: Ctx, b: { x: number; y: number; w: number; h: number }, clock: number) {
  const { up, low } = sun(clock);
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  const top = mix([16, 24, 54], [104, 172, 226], up);
  const mid = mix([40, 50, 88], [206, 232, 244], up);
  g.fillStyle = grad(g, 0, b.y, 0, b.y + b.h, [[0, top], [0.75, mid], [1, mid]]);
  g.fillRect(b.x, b.y, b.w, b.h);
  if (low > 0) {
    g.globalAlpha = low * 0.75;
    g.fillStyle = grad(g, 0, b.y + 40, 0, b.y + b.h, [[0, "rgba(255,150,90,0)"], [0.8, "#ffb27a"]]);
    g.fillRect(b.x, b.y, b.w, b.h);
    g.globalAlpha = 1;
  }
  if (up < 0.5) {
    g.fillStyle = `rgba(255,255,255,${(0.5 - up) * 1.6})`;
    const r = rng(3);
    for (let i = 0; i < 26; i++) g.fillRect(b.x + r() * b.w, b.y + r() * b.h * 0.6, 1.3, 1.3);
    g.beginPath();
    g.arc(b.x + b.w * 0.62, b.y + 46, 12, 0, 7);
    g.fill();
  } else {
    g.fillStyle = "rgba(255,255,255,.8)";
    const cx = b.x + ((clock * 900) % (b.w + 120)) - 60;
    for (const [dx, dy, r] of [[0, 0, 13], [15, -5, 16], [32, 1, 12], [16, 5, 14]] as const) {
      g.beginPath();
      g.arc(cx + dx, b.y + 62 + dy, r, 0, 7);
      g.fill();
    }
  }
  const dim = 0.25 + up * 0.75;
  const tone = (c: number[]) => `rgb(${c.map((n) => Math.round(n * dim)).join(",")})`;
  g.fillStyle = tone([146, 186, 142]);
  g.beginPath();
  g.ellipse(b.x + 30, b.y + b.h + 10, 90, 62, 0, 0, 7);
  g.fill();
  g.fillStyle = tone([108, 158, 96]);
  g.beginPath();
  g.ellipse(b.x + 120, b.y + b.h + 24, 100, 62, 0, 0, 7);
  g.fill();
  for (const [x, r] of [[24, 17], [108, 21], [132, 15]] as const) {
    g.fillStyle = tone([72, 124, 74]);
    g.beginPath();
    g.arc(b.x + x, b.y + b.h - 48, r, 0, 7);
    g.arc(b.x + x + 9, b.y + b.h - 36, r * 0.8, 0, 7);
    g.fill();
  }
  g.restore();
}

export function paintSky(g: Ctx, v: View, clock: number, open: number) {
  const b = windowBox(v);
  paintGarden(g, b, clock);
  // Glass: the right-hand pane swings in when the window is open.
  const mx = b.x + b.w / 2;
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  g.fillStyle = "rgba(255,255,255,.13)";
  g.beginPath();
  g.moveTo(b.x, b.y + 90);
  g.lineTo(b.x + 60, b.y);
  g.lineTo(b.x + 84, b.y);
  g.lineTo(b.x, b.y + 130);
  g.fill();
  g.restore();
  g.lineJoin = "round";
  const frame = (x: number, w: number, skew: number) => {
    g.strokeStyle = "#cfc6b8";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(x, b.y + 3);
    g.lineTo(x + w, b.y + 3 + skew);
    g.lineTo(x + w, b.y + b.h - 3 + skew * 0.6);
    g.lineTo(x, b.y + b.h - 3);
    g.closePath();
    g.stroke();
    g.strokeStyle = "#fbf8f1";
    g.lineWidth = 6;
    g.stroke();
  };
  frame(b.x + 3, b.w / 2 - 4, 0);
  if (open > 0.02) {
    g.fillStyle = `rgba(200,230,245,${0.25 * open})`;
    g.fillRect(mx, b.y, b.w / 2, b.h);
    frame(b.x + b.w - 3, -(b.w / 2 - 6) * (1 - open * 0.62), 12 * open);
  } else frame(mx + 1, b.w / 2 - 4, 0);
}

function jar(g: Ctx, x: number, y: number, w: number, h: number, fill: string, lid: string, seed: number) {
  const r = rng(seed);
  g.save();
  round(g, x, y - h, w, h, 5);
  g.fillStyle = "rgba(235,244,246,.65)";
  g.fill();
  g.clip();
  g.fillStyle = fill;
  g.fillRect(x, y - h * 0.72, w, h);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.28)" : "rgba(60,30,0,.2)";
    g.beginPath();
    g.ellipse(x + r() * w, y - r() * h * 0.72, 1.9, 1.2, r() * 3, 0, 7);
    g.fill();
  }
  g.fillStyle = grad(g, x, 0, x + w, 0, [[0, "rgba(255,255,255,.6)"], [0.2, "rgba(255,255,255,.05)"], [0.8, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.2)"]]);
  g.fillRect(x, y - h, w, h);
  g.restore();
  round(g, x - 1.5, y - h - 7, w + 3, 9, 3);
  g.fillStyle = lid;
  g.fill();
}

/** Everything that never moves. Painted once at low size, which also throws it gently out of focus. */
export function paintRoom(g: Ctx, v: View, pet: Pet) {
  const [tile, tile2, grout] = WALLS[pet.wall] ?? WALLS.cream!;
  const L = -v.w / 2;
  const R = v.w / 2;
  const counter = v.counter;
  const down = counter - 66;
  const b = windowBox(v);
  const r = rng(11);
  g.fillStyle = grout;
  g.fillRect(L, v.top, v.w, counter - v.top);
  for (let row = 0, y = counter - 25; y > v.top - 25; row++, y -= 25) {
    for (let x = L - 25 * (row % 2) - ((v.w / 2) % 50); x < R; x += 50) {
      g.fillStyle = grad(g, x, y, x + 10, y + 25, [[0, r() > 0.5 ? tile : tile2], [1, tile2]]);
      round(g, x + 1, y + 1, 48, 23, 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.4)";
      g.fillRect(x + 3, y + 2.5, 43, 1.6);
      g.fillStyle = "rgba(0,0,0,.05)";
      g.fillRect(x + 2, y + 21, 46, 2);
    }
  }
  // Light falling from the window.
  g.fillStyle = grad(g, L, v.top, L + 380, v.top + 260, [[0, "rgba(255,250,225,.55)"], [1, "rgba(255,250,225,0)"]]);
  g.fillRect(L, v.top, v.w, counter - v.top);

  // Shelf, jars and mugs on the right.
  const sx = Math.max(v.w < 420 ? 62 : 150, R - 190);
  const sy = v.floor ? Math.min(counter - 44, Math.max(v.top + 74, -160)) : Math.max(v.top + 104, -186);
  g.fillStyle = "rgba(60,40,20,.18)";
  g.fillRect(sx + 6, sy + 10, R - sx, 12);
  jar(g, sx + 12, sy, 27, 48, "#e0a44e", "#a9744a", 1);
  jar(g, sx + 46, sy, 24, 38, "#8c5a34", "#a9744a", 2);
  jar(g, sx + 77, sy, 29, 56, "#e9dcb4", "#a9744a", 3);
  if (v.w > 420) {
    for (const [i, c] of [[0, "#c8553d"], [1, "#3f7f8c"]] as const) {
      const x = sx + 118 + i * 32;
      round(g, x, sy - 24, 21, 24, 4);
      g.fillStyle = c;
      g.fill();
      g.strokeStyle = c;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(x + 22, sy - 12, 6, -1.4, 1.4);
      g.stroke();
      g.fillStyle = "rgba(255,255,255,.3)";
      g.fillRect(x + 3, sy - 21, 3, 17);
    }
  }
  g.fillStyle = grad(g, 0, sy, 0, sy + 11, [[0, "#c1905c"], [1, "#8e6237"]]);
  g.fillRect(sx, sy, R - sx + 5, 11);

  // Rail with hanging tools.
  const ry = sy + 40;
  if (!v.floor) {
  g.strokeStyle = "#8d8f92";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(sx + 10, ry);
  g.lineTo(R + 5, ry);
  g.stroke();
  const tool = (x: number, kind: number) => {
    g.strokeStyle = kind === 1 ? "#a8733f" : "#96999d";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x, ry + 2);
    g.lineTo(x, ry + 48);
    g.stroke();
    g.fillStyle = kind === 1 ? "#b98249" : "#a9acb0";
    g.beginPath();
    if (kind === 0) g.ellipse(x, ry + 56, 11, 9, 0, 0, 7);
    else if (kind === 1) g.ellipse(x, ry + 57, 8, 12, 0, 0, 7);
    else g.roundRect(x - 9, ry + 46, 18, 24, 3);
    g.fill();
  };
  for (let i = 0, x = sx + 66; x < R - 6; i++, x += 32) tool(x, i % 3);
  }

  // Window sill and herbs (the glass itself is drawn live).
  g.fillStyle = "rgba(60,40,20,.2)";
  g.fillRect(b.x - 6, b.y + b.h + 8, b.w + 18, 9);
  g.fillStyle = "#f6f1e6";
  g.fillRect(b.x - 9, b.y + b.h, b.w + 18, 11);
  g.fillStyle = "#d9cfbe";
  g.fillRect(b.x - 9, b.y + b.h + 8, b.w + 18, 3);

  // Worktop.
  const edge = v.floor ? counter + 36 : v.bottom;
  const wood = grad(g, 0, counter, 0, edge, [[0, "#b98755"], [0.1, "#cfa06b"], [1, "#a87443"]]);
  g.fillStyle = wood;
  g.fillRect(L, counter, v.w, edge - counter + 2);
  for (let i = 0; i < 130; i++) {
    const y = counter + 3 + r() ** 1.3 * (edge - counter - 5);
    const x = L + r() * v.w;
    g.strokeStyle = r() > 0.5 ? "rgba(90,50,20,.17)" : "rgba(255,225,170,.17)";
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 40, y + r() * 4 - 2, x + 90, y + r() * 4 - 2, x + 130, y + r() * 3);
    g.stroke();
  }
  g.fillStyle = "rgba(50,25,10,.25)";
  g.fillRect(L, counter - 2, v.w, 4);

  if (v.floor) downstairs(g, v, edge, v.floor);

  // Hob.
  g.translate(0, down);
  const hx = hobX(v);
  g.fillStyle = "rgba(40,20,10,.3)";
  round(g, hx - 47, 76, 112, 27, 6);
  g.fill();
  g.fillStyle = grad(g, 0, 72, 0, 98, [[0, "#3a3d42"], [1, "#17191c"]]);
  round(g, hx - 49, 72, 112, 27, 6);
  g.fill();

  // Fruit bowl, when there's room for it.
  if (v.w > 500) {
    const fx = L + 74;
    for (const [dx, dy, c] of [[-16, -21, "#d9483b"], [4, -26, "#e58f2f"], [20, -19, "#7fae3c"], [-2, -16, "#d9483b"]] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(fx + dx, 88 + dy, 14, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.35)";
      g.beginPath();
      g.arc(fx + dx - 4, 83 + dy, 4, 0, 7);
      g.fill();
    }
    g.fillStyle = "#e9e4da";
    g.beginPath();
    g.moveTo(fx - 42, 70);
    g.bezierCurveTo(fx - 32, 106, fx + 32, 106, fx + 42, 70);
    g.fill();
    g.fillStyle = "rgba(60,90,120,.35)";
    g.fillRect(fx - 37, 76, 74, 4);
  }
  g.translate(0, -down);
}

/** Cupboards and a tiled floor, for the pets who live down there. */
function downstairs(g: Ctx, v: View, edge: number, floor: number) {
  const L = -v.w / 2;
  g.fillStyle = "#8a5f38";
  g.fillRect(L, edge, v.w, 9);
  g.fillStyle = "rgba(255,230,180,.35)";
  g.fillRect(L, edge, v.w, 2);
  g.fillStyle = grad(g, 0, edge, 0, floor, [[0, "#4b8486"], [1, "#3c7072"]]);
  g.fillRect(L, edge + 9, v.w, floor - edge - 9);
  g.fillStyle = "rgba(10,30,30,.32)";
  g.fillRect(L, edge + 9, v.w, 7);
  const wide = 104;
  for (let x = -wide * Math.ceil(v.w / 2 / wide); x < v.w / 2; x += wide) {
    round(g, x + 6, edge + 21, wide - 12, floor - edge - 36, 4);
    g.fillStyle = "#54908f";
    g.fill();
    g.strokeStyle = "rgba(8,40,42,.45)";
    g.lineWidth = 2;
    g.stroke();
    round(g, x + 15, edge + 30, wide - 30, floor - edge - 54, 3);
    g.strokeStyle = "rgba(8,40,42,.25)";
    g.stroke();
    g.strokeStyle = "#e0ba74";
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(x + wide / 2 - 14, edge + 26);
    g.lineTo(x + wide / 2 + 14, edge + 26);
    g.stroke();
  }
  g.fillStyle = "#274b4d";
  g.fillRect(L, floor - 9, v.w, 10);
  // Tiles run to a point behind the cupboards.
  const eye = floor - 190;
  const rows = [0, 13, 30, 53, 84, 126, 184, 262, 370];
  const at = (x: number, y: number) => (x * (y - eye)) / 190;
  for (let i = 0; i < rows.length - 1; i++) {
    const a = floor + rows[i]!;
    const b = floor + rows[i + 1]!;
    if (a > v.bottom) break;
    for (let c = -14; c < 14; c++) {
      g.fillStyle = (c + i) % 2 ? "#e7d6b8" : "#c98f66";
      g.beginPath();
      g.moveTo(at(c * 38, a), a);
      g.lineTo(at((c + 1) * 38, a) + 0.5, a);
      g.lineTo(at((c + 1) * 38, b) + 0.5, b + 0.5);
      g.lineTo(at(c * 38, b), b + 0.5);
      g.fill();
    }
  }
  g.fillStyle = grad(g, 0, floor, 0, floor + 60, [[0, "rgba(40,20,10,.5)"], [1, "rgba(40,20,10,0)"]]);
  g.fillRect(L, floor, v.w, 60);
  g.fillStyle = grad(g, L, floor, L + v.w * 0.9, v.bottom, [[0, "rgba(255,248,215,.32)"], [1, "rgba(255,248,215,0)"]]);
  g.fillRect(L, floor, v.w, v.bottom - floor);
}

export function drawPan(g: Ctx, v: View, heat: number, t: number) {
  const x = hobX(v);
  g.save();
  g.translate(0, v.counter - 66);
  if (heat > 0) {
    g.fillStyle = `rgba(255,70,30,${0.55 * heat})`;
    g.beginPath();
    g.ellipse(x, 80, 38, 7, 0, 0, 7);
    g.fill();
  }
  g.strokeStyle = "#26282c";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(x + 28, 66);
  g.lineTo(x + 78, 55);
  g.stroke();
  g.fillStyle = grad(g, x - 34, 0, x + 34, 0, [[0, "#5a5e65"], [0.25, "#8a8f97"], [0.5, "#44474d"], [1, "#22242a"]]);
  g.beginPath();
  g.moveTo(x - 35, 58);
  g.lineTo(x + 35, 58);
  g.lineTo(x + 28, 80);
  g.quadraticCurveTo(x, 86, x - 28, 80);
  g.fill();
  g.fillStyle = "#1c1d21";
  g.beginPath();
  g.ellipse(x, 58, 35, 6, 0, 0, 7);
  g.fill();
  if (heat > 0) {
    for (let i = 0; i < 9; i++) {
      const p = (t * 0.32 + i / 9) % 1;
      g.fillStyle = `rgba(90,88,92,${heat * 0.42 * Math.sin(p * Math.PI)})`;
      g.beginPath();
      g.arc(x - p * 60 + Math.sin(i * 3 + p * 6) * 14, 52 - p * 190, 9 + p * 30, 0, 7);
      g.fill();
    }
  }
  g.restore();
}

export const TOP = -206;
/** Half as wide as the cage is: it grows with every bird who moves in, because birds need room to fly past each other. */
export const halfOf = (p: Pick<Pet, "mates">) => 121 + 21 * p.mates.length;
/** How far either side of the middle the dishes hang. */
export const dishAt = (p: Pick<Pet, "mates">) => halfOf(p) - 33;

export function cageBack(g: Ctx, pet: Pet, t: number, night: number) {
  const HALF = halfOf(pet);
  // Bars behind her.
  g.strokeStyle = "rgba(120,96,56,.75)";
  g.lineWidth = 1.6;
  for (let i = -8; i <= 8; i++) {
    const x = (i / 9) * HALF;
    const lift = Math.sqrt(1 - (i / 9) ** 2) * 60;
    g.beginPath();
    g.moveTo(x, FLOOR - 12);
    g.lineTo(x, TOP + 74);
    g.quadraticCurveTo(x * 0.96, TOP + 74 - lift * 0.75, x * 0.14, TOP + 14);
    g.stroke();
  }
  g.lineWidth = 2.2;
  for (const y of [-132, -40, 40]) {
    g.beginPath();
    g.moveTo(-HALF, y);
    g.quadraticCurveTo(0, y - 9, HALF, y);
    g.stroke();
  }
  if (night > 0.02) {
    g.fillStyle = `rgba(20,24,48,${0.35 * night})`;
    g.beginPath();
    g.moveTo(-HALF, FLOOR);
    g.lineTo(-HALF, TOP + 74);
    g.quadraticCurveTo(-HALF + 8, TOP + 12, 0, TOP + 10);
    g.quadraticCurveTo(HALF - 8, TOP + 12, HALF, TOP + 74);
    g.lineTo(HALF, FLOOR);
    g.fill();
  }
  const sway = Math.sin(t * 1.3) * 0.05;
  if (pet.owned.includes("swing")) {
    g.save();
    g.translate(54, TOP + 34);
    g.rotate(sway * 1.6);
    g.strokeStyle = "#a27c3e";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-3, 0);
    g.lineTo(-22, 66);
    g.moveTo(3, 0);
    g.lineTo(22, 66);
    g.stroke();
    g.strokeStyle = "#8a5a32";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-26, 67);
    g.lineTo(26, 67);
    g.stroke();
    g.restore();
  }
  if (pet.owned.includes("beads")) {
    g.save();
    g.translate(-64, TOP + 42);
    g.rotate(-sway);
    g.strokeStyle = "#d8c9a8";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 78);
    g.stroke();
    ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6", "#9a62b8", "#e2574c"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      if (i % 2) g.roundRect(-8, 10 + i * 12, 16, 11, 3);
      else g.arc(0, 15 + i * 12, 7, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.4)";
      g.fillRect(-4, 12 + i * 12, 3, 5);
    });
    g.restore();
  }
  if (pet.owned.includes("mirror")) {
    g.fillStyle = "#b9853f";
    g.beginPath();
    g.ellipse(-98, -76, 14, 23, 0, 0, 7);
    g.fill();
    g.fillStyle = grad(g, -108, -96, -88, -56, [[0, "#f2fafd"], [0.5, "#a9c8d6"], [1, "#dcecf2"]]);
    g.beginPath();
    g.ellipse(-98, -76, 10.5, 19, 0, 0, 7);
    g.fill();
  }
  if (pet.owned.includes("ladder")) {
    g.strokeStyle = "#b07a45";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(66, FLOOR - 4);
    g.lineTo(94, 14);
    g.moveTo(88, FLOOR - 1);
    g.lineTo(114, 18);
    g.stroke();
    g.lineWidth = 4;
    ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6"].forEach((c, i) => {
      const k = i / 4 + 0.1;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(66 + 28 * k, FLOOR - 4 - 80 * k);
      g.lineTo(88 + 26 * k, FLOOR - 1 - 79 * k);
      g.stroke();
    });
  }
}

export const BELL = { x: 8, y: TOP + 22 };

export function drawBell(g: Ctx, swing: number) {
  g.save();
  g.translate(BELL.x, BELL.y);
  g.rotate(swing);
  g.strokeStyle = "#a27c3e";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -8);
  g.lineTo(0, 4);
  g.stroke();
  g.fillStyle = grad(g, -11, 0, 11, 0, [[0, "#b98324"], [0.35, "#ffe08a"], [1, "#a06d18"]]);
  g.beginPath();
  g.moveTo(-3, 4);
  g.bezierCurveTo(-10, 5, -8, 17, -12, 22);
  g.lineTo(12, 22);
  g.bezierCurveTo(8, 17, 10, 5, 3, 4);
  g.fill();
  g.fillStyle = "#6e4a10";
  g.beginPath();
  g.arc(0, 24, 3.4, 0, 7);
  g.fill();
  g.restore();
}

export function dish(g: Ctx, x: number, fill: number, water: boolean, tint: string, stale: number, y = 8, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = "#8f979c";
  g.beginPath();
  g.ellipse(0, 0, 25, 8, 0, 0, 7);
  g.fill();
  g.fillStyle = "#5f676c";
  g.beginPath();
  g.ellipse(0, 0.6, 22, 6.4, 0, 0, 7);
  g.fill();
  if (fill > 3) {
    const k = 0.62 + 0.38 * (fill / 100);
    if (water) {
      g.fillStyle = grad(g, -20, 0, 20, 0, [[0, stale > 0.5 ? "#a7b48a" : "#bfe6f7"], [1, stale > 0.5 ? "#8b9a6c" : "#7fc4e4"]]);
      g.beginPath();
      g.ellipse(0, 1 + (1 - k) * 6, 21 * k, 5.8 * k, 0, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.7)";
      g.beginPath();
      g.ellipse(-7, (1 - k) * 6, 5, 1.2, 0, 0, 7);
      g.fill();
    } else {
      const r = rng(21);
      g.fillStyle = tint;
      g.beginPath();
      g.ellipse(0, 1 - 3 * (fill / 100), 21 * k, 5.5 + 5 * (fill / 100), 0, 0, 7);
      g.fill();
      for (let i = 0; i < 34; i++) {
        const a = r() * 6.28;
        const d = Math.sqrt(r()) * 19 * k;
        g.fillStyle = r() > 0.5 ? "rgba(255,240,200,.5)" : "rgba(60,30,0,.28)";
        g.beginPath();
        g.ellipse(Math.cos(a) * d, 0.5 - 3 * (fill / 100) + Math.sin(a) * d * 0.4, 2.3, 1.3, a, 0, 7);
        g.fill();
      }
    }
  }
  g.fillStyle = grad(g, -25, 0, 25, 0, [[0, "#8a9297"], [0.3, "#eef2f4"], [0.6, "#aab2b7"], [1, "#6f777c"]]);
  g.beginPath();
  g.moveTo(-25, 0);
  g.bezierCurveTo(-24, 9, 24, 9, 25, 0);
  g.lineTo(20, 17);
  g.quadraticCurveTo(0, 23, -20, 17);
  g.fill();
  g.restore();
}

export interface Mess {
  x: number;
  y: number;
  kind: number;
  left: number;
}

/** Husks, droppings and lost feathers, always in the same spots for the same number. */
export function messAt(i: number): Mess {
  const r = rng(i * 77 + 5);
  return { x: -88 + ((i * 53 + 20) % 176) + r() * 8, y: FLOOR - 9 + r() * 15, kind: i % 3, left: 1 };
}

export function drawMess(g: Ctx, m: Mess) {
  const r = rng(Math.round(m.x * 10));
  g.save();
  g.translate(m.x, m.y);
  g.globalAlpha = Math.max(0, m.left);
  if (m.kind === 0) {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = r() > 0.5 ? "#d9b878" : "#a9834a";
      g.beginPath();
      g.ellipse(r() * 24 - 12, r() * 8 - 4, 2.8, 1.5, r() * 3, 0, 7);
      g.fill();
    }
  } else if (m.kind === 1) {
    for (let i = 0; i < 3; i++) {
      const x = r() * 16 - 8;
      const y = r() * 6 - 3;
      g.fillStyle = "#f2f0e6";
      g.beginPath();
      g.ellipse(x, y, 4.4, 2.8, 0, 0, 7);
      g.fill();
      g.fillStyle = "#55613a";
      g.beginPath();
      g.ellipse(x + 0.6, y - 0.4, 2, 1.3, 0.4, 0, 7);
      g.fill();
    }
  } else {
    g.rotate(-0.3);
    g.fillStyle = "#e9efe6";
    g.beginPath();
    g.moveTo(-14, 2);
    g.quadraticCurveTo(0, -8, 14, 0);
    g.quadraticCurveTo(0, 7, -14, 2);
    g.fill();
    g.strokeStyle = "#8a9a86";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-17, 3);
    g.lineTo(12, 0);
    g.stroke();
  }
  g.restore();
}

/** Tray, perch and dishes: in front of the bars, behind her. */
export function cageBase(g: Ctx, pet: Pet, foodTint: string) {
  const HALF = halfOf(pet);
  g.fillStyle = "rgba(40,20,5,.3)";
  g.beginPath();
  g.ellipse(6, FLOOR + 22, HALF + 14, 15, 0, 0, 7);
  g.fill();
  g.fillStyle = grad(g, -HALF, 0, HALF, 0, [[0, "#3f6a6e"], [0.3, "#5f9396"], [1, "#355b5f"]]);
  round(g, -HALF - 6, FLOOR - 16, HALF * 2 + 12, 40, 12);
  g.fill();
  g.fillStyle = "#e8dfcc";
  g.beginPath();
  g.ellipse(0, FLOOR - 3, HALF - 3, 14, 0, 0, 7);
  g.fill();
  g.strokeStyle = "rgba(60,50,30,.28)";
  g.lineWidth = 2;
  g.stroke();
  // Natural branch for a perch.
  g.fillStyle = grad(g, 0, -5, 0, 11, [[0, "#b58a58"], [0.4, "#8f6438"], [1, "#5b3c1e"]]);
  g.beginPath();
  g.moveTo(-HALF - 2, 0);
  g.bezierCurveTo(-70, -4, -30, 3, 0, 1);
  g.bezierCurveTo(40, -2, 80, 3, HALF + 2, -1);
  g.lineTo(HALF + 2, 9);
  g.bezierCurveTo(80, 14, 40, 9, 0, 12);
  g.bezierCurveTo(-40, 14, -80, 8, -HALF - 2, 11);
  g.fill();
  g.strokeStyle = "rgba(50,28,10,.35)";
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(-108 + i * 25, 4 + (i % 3));
    g.lineTo(-95 + i * 25, 5 + (i % 2) * 2);
    g.stroke();
  }
  dish(g, -dishAt(pet), pet.food, false, foodTint, 0);
  dish(g, dishAt(pet), pet.water, true, "", 1 - pet.water / 45);
}

/** The open front of the cage: only its outline, so nothing hides her. */
export function cageFront(g: Ctx, pet: Pet) {
  const HALF = halfOf(pet);
  const wire = grad(g, -HALF, 0, HALF, 0, [[0, "#8c6a30"], [0.3, "#e6c57c"], [0.7, "#b88f48"], [1, "#7c5c28"]]);
  g.strokeStyle = wire;
  g.lineWidth = 4.5;
  g.beginPath();
  g.moveTo(-HALF, FLOOR - 8);
  g.lineTo(-HALF, TOP + 74);
  g.bezierCurveTo(-HALF + 4, TOP + 26, -46, TOP + 12, 0, TOP + 10);
  g.bezierCurveTo(46, TOP + 12, HALF - 4, TOP + 26, HALF, TOP + 74);
  g.lineTo(HALF, FLOOR - 8);
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, TOP + 1, 9, 0, 7);
  g.stroke();
  if (pet.owned.includes("bunting")) {
    g.strokeStyle = "#f7f1e4";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-HALF + 4, TOP + 62);
    g.quadraticCurveTo(0, TOP + 96, HALF - 4, TOP + 62);
    g.stroke();
    ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6", "#e2574c", "#f3b43f", "#4aa564"].forEach((c, i) => {
      const t = (i + 0.6) / 7.2;
      const x = -HALF + 4 + (HALF * 2 - 8) * t;
      const y = TOP + 62 + 34 * 2 * t * (1 - t);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 9, y - 1);
      g.lineTo(x + 9, y + 1);
      g.lineTo(x, y + 18);
      g.fill();
    });
  }
}

/** A warm lamp clipped to the cage while she's being treated. */
export function drawLamp(g: Ctx) {
  const l = g.createRadialGradient(-86, -150, 6, -30, -60, 170);
  l.addColorStop(0, "rgba(255,190,90,.6)");
  l.addColorStop(1, "rgba(255,170,70,0)");
  g.fillStyle = l;
  g.fillRect(-200, -210, 400, 330);
  g.save();
  g.translate(-108, -168);
  g.rotate(-0.7);
  g.fillStyle = "#c8553d";
  g.beginPath();
  g.moveTo(-9, -14);
  g.lineTo(9, -14);
  g.lineTo(20, 14);
  g.lineTo(-20, 14);
  g.fill();
  g.fillStyle = "#fff2c4";
  g.beginPath();
  g.ellipse(0, 14, 18, 5, 0, 0, 7);
  g.fill();
  g.restore();
}

/** Close-up of the sink for changing her water. `level` 0 to 1.1, `old` is how much stale water is left. */
export function drawSink(g: Ctx, w: number, h: number, level: number, old: number, on: boolean, t: number) {
  const s = Math.min(w / 360, h / 400);
  g.save();
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, "#dfe3e2"], [0.35, "#b9c1c4"], [1, "#7f898e"]]);
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.scale(s, s);
  const W = w / s / 2 + 5;
  const H = h / s / 2 + 5;
  g.fillStyle = "#e9e0cf";
  g.fillRect(-W, -H, W * 2, H - 80);
  g.strokeStyle = "#cfc3ac";
  g.lineWidth = 2;
  for (let y = -86; y > -H; y -= 34) {
    g.beginPath();
    g.moveTo(-W, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.fillStyle = "#f4f6f6";
  g.fillRect(-W, -88, W * 2, 13);
  g.fillStyle = grad(g, 0, -75, 0, H, [[0, "#8d979c"], [0.3, "#b8c1c5"], [1, "#98a2a7"]]);
  g.fillRect(-W, -75, W * 2, H + 75);
  g.fillStyle = "rgba(40,50,55,.35)";
  g.beginPath();
  g.ellipse(0, 158, 120, 20, 0, 0, 7);
  g.fill();
  // Water stream.
  if (on) {
    const end = 118 - 92 * Math.min(1, level);
    g.fillStyle = "rgba(170,222,245,.85)";
    g.beginPath();
    g.moveTo(-8, -92);
    g.lineTo(8, -92);
    g.lineTo(6 + Math.sin(t * 30), end);
    g.lineTo(-6 + Math.sin(t * 27), end);
    g.fill();
  }
  // Tap.
  g.strokeStyle = "#6f797e";
  g.lineWidth = 24;
  g.beginPath();
  g.moveTo(0, -92);
  g.quadraticCurveTo(0, -150, 60, -150);
  g.lineTo(W, -150);
  g.stroke();
  g.strokeStyle = "#dfe6e9";
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(-4, -96);
  g.quadraticCurveTo(-4, -155, 60, -155);
  g.lineTo(W, -155);
  g.stroke();
  // Glass dish, seen from the side, with the marks on it.
  const wide = (y: number) => 74 + (118 - y) * 0.2;
  const surface = (k: number) => 118 - 92 * k;
  const body = (k: number, col: string | CanvasGradient) => {
    const y = surface(k);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(-wide(y), y + Math.sin(t * 9) * (on ? 1.5 : 0));
    g.lineTo(wide(y), y - Math.sin(t * 9) * (on ? 1.5 : 0));
    g.lineTo(74, 118);
    g.quadraticCurveTo(0, 134, -74, 118);
    g.fill();
  };
  g.save();
  g.rotate(old > 0 ? -0.55 * Math.sin(Math.min(1, (1 - old) * 2.2) * Math.PI * 0.5) : 0);
  g.fillStyle = "rgba(235,246,250,.45)";
  g.beginPath();
  g.moveTo(-96, 10);
  g.lineTo(96, 10);
  g.lineTo(76, 122);
  g.quadraticCurveTo(0, 140, -76, 122);
  g.fill();
  if (old > 0) body(0.55 * old, "rgba(150,160,105,.85)");
  if (level > 0) body(Math.min(1.02, level), grad(g, 0, 20, 0, 125, [[0, "rgba(160,220,246,.9)"], [1, "rgba(90,170,214,.9)"]]));
  g.fillStyle = "rgba(60,170,90,.3)";
  const a = surface(0.9);
  const z = surface(0.68);
  g.beginPath();
  g.moveTo(-wide(a), a);
  g.lineTo(wide(a), a);
  g.lineTo(wide(z), z);
  g.lineTo(-wide(z), z);
  g.fill();
  g.strokeStyle = "#1f8a4a";
  g.setLineDash([7, 5]);
  g.lineWidth = 2.5;
  for (const y of [a, z]) {
    g.beginPath();
    g.moveTo(-wide(y), y);
    g.lineTo(wide(y), y);
    g.stroke();
  }
  g.setLineDash([]);
  g.strokeStyle = "rgba(255,255,255,.95)";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-96, 10);
  g.lineTo(-76, 122);
  g.quadraticCurveTo(0, 140, 76, 122);
  g.lineTo(96, 10);
  g.stroke();
  g.restore();
  if (old > 0 && old < 0.92) {
    g.fillStyle = "rgba(150,160,105,.7)";
    g.beginPath();
    g.moveTo(-100, 44);
    g.quadraticCurveTo(-128, 70, -122, 175);
    g.lineTo(-104, 175);
    g.quadraticCurveTo(-108, 80, -88, 56);
    g.fill();
  }
  if (level > 1) {
    for (let i = 0; i < 14; i++) {
      const p = (t * 1.7 + i / 14) % 1;
      const side = i % 2 ? 1 : -1;
      g.fillStyle = "rgba(140,205,238,.9)";
      g.beginPath();
      g.arc(side * (94 + p * 26), 14 + p * p * 130, 4.5 * (1 - p * 0.4), 0, 7);
      g.fill();
    }
  }
  g.restore();
}

/** One upside-down cup for the hide-and-seek game. */
export function drawCup(g: Ctx, x: number, y: number, lift: number, col: string) {
  g.save();
  g.translate(x, y);
  g.fillStyle = `rgba(40,20,5,${0.3 - lift * 0.15})`;
  g.beginPath();
  g.ellipse(2, 2, 30, 7, 0, 0, 7);
  g.fill();
  g.translate(lift * 12, -lift * 46);
  g.rotate(lift * 0.35);
  g.fillStyle = grad(g, -27, 0, 27, 0, [[0, "rgba(0,0,0,.25)"], [0.3, "rgba(255,255,255,.25)"], [1, "rgba(0,0,0,.35)"]]);
  g.beginPath();
  g.moveTo(-27, 0);
  g.lineTo(-20, -50);
  g.quadraticCurveTo(0, -57, 20, -50);
  g.lineTo(27, 0);
  g.quadraticCurveTo(0, 9, -27, 0);
  const shade = g.fillStyle;
  g.fillStyle = col;
  g.fill();
  g.fillStyle = shade;
  g.fill();
  g.fillStyle = "rgba(255,255,255,.75)";
  g.fillRect(-24, -20, 48, 5);
  g.restore();
}

export function drawMillet(g: Ctx, x: number, y: number, s: number, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  g.strokeStyle = "#8f9a4a";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-18, 6);
  g.quadraticCurveTo(0, 2, 16, -2);
  g.stroke();
  const r = rng(9);
  for (let i = 0; i < 46; i++) {
    const t = r();
    g.fillStyle = r() > 0.4 ? "#ecca72" : "#c4933c";
    g.beginPath();
    g.arc(-10 + t * 28, 3 - t * 6 + (r() - 0.5) * 11 * Math.sin((0.15 + t * 0.85) * Math.PI), 2, 0, 7);
    g.fill();
  }
  g.restore();
}
