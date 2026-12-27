/** Homes for the guinea pig, tortoise, parrot and pony, and the brushes all the homes share. */
import { type Ctx, rng } from "./art";
import { reach, tall } from "./beast";
import * as K from "./kitchen";
import type { Pet } from "./sim";
import { drawThing } from "./things";

export interface Den {
  counter: number;
  floor?: number;
  y: number; // where she stands, or floats
  size: number;
  roam: number;
  top: number; // from her feet up to over her head
  foodX: number;
  waterX: number;
  eatX: number; // where she stands to eat; mirrored to drink
  cupY: number;
  clean: { x: number; y: number; z: number };
}

export const ell = (g: Ctx, x: number, y: number, rx: number, ry: number, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, 7);
  g.fill();
};
export const box = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export const shadow = (g: Ctx, x: number, y: number, w: number) => {
  g.fillStyle = "rgba(35,20,8,.24)";
  ell(g, x, y, w, w * 0.17);
};
export function bunting(g: Ctx, a: number, b: number, y: number, sag: number) {
  g.strokeStyle = "#f7f1e4";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(a, y);
  g.quadraticCurveTo((a + b) / 2, y + sag * 2, b, y);
  g.stroke();
  const n = Math.max(7, Math.round((b - a) / 34));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.2);
    const x = a + (b - a) * t;
    const yy = y + sag * 4 * t * (1 - t);
    g.fillStyle = ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6"][i % 4]!;
    g.beginPath();
    g.moveTo(x - 9, yy - 1);
    g.lineTo(x + 9, yy + 1);
    g.lineTo(x, yy + 18);
    g.fill();
  }
}
export const beast = (kind: string, size: number, dish: number, y: number, breed = "", doll: { reach?: number; tall?: number } = {}) => ({ y, size, top: (doll.tall ?? tall(kind, breed)) * size + 6, foodX: -dish, waterX: dish, eatX: Math.min(60, Math.max(-30, (doll.reach ?? reach(kind, breed)) * size - dish)) });

type More = "guinea" | "tortoise" | "parrot" | "pony";
export const DENS2: Record<More, Den> = {
  guinea: { counter: -62, floor: 62, roam: 48, cupY: 158, clean: { x: 0, y: 96, z: 1.16 }, ...beast("guinea", 1.12, 116, 124) },
  tortoise: { counter: 66, y: 92, size: 0.76, roam: 34, top: 110, foodX: -112, waterX: 112, eatX: -34, cupY: 154, clean: { x: 0, y: 40, z: 1.4 } },
  parrot: { counter: 66, y: 0, size: 1.08, roam: 48, top: 160, foodX: -88, waterX: 88, eatX: 4, cupY: 146, clean: { x: 0, y: 52, z: 1.22 } },
  pony: { counter: -40, floor: 58, roam: 16, cupY: 158, clean: { x: 4, y: 20, z: 1.16 }, ...beast("pony", 1.12, 122, 134) },
};
export const SPOTS2: Record<string, { x: number; y: number }> = {
  hot: { x: 118, y: 34 },
  lamp: { x: 74, y: -66 },
  hatch: { x: -112, y: 118 },
  ragwort: { x: -116, y: 104 },
  gate: { x: -112, y: 10 },
};
type Now = { t: number; tint: string; hazard: string };

/* ---------- the guinea pig's pen ---------- */

export function guineaPen(g: Ctx, v: K.View, p: Pet, o: Now) {
  const has = (id: string) => p.owned.includes(id);
  const d = DENS2.guinea;
  const w = v.w + 10;
  // A wall of wire squares, clipped together.
  g.strokeStyle = "rgba(70,74,84,.8)";
  g.lineWidth = 1.5;
  g.beginPath();
  for (let x = -w / 2; x < w / 2; x += 11) {
    g.moveTo(x, 18);
    g.lineTo(x, 88);
  }
  for (let y = 18; y < 88; y += 11.6) {
    g.moveTo(-w / 2, y);
    g.lineTo(w / 2, y);
  }
  g.stroke();
  g.strokeStyle = "#4a4e59";
  g.lineWidth = 4;
  g.beginPath();
  for (let x = -198; x <= 198; x += 66) {
    g.moveTo(x, 16);
    g.lineTo(x, 90);
  }
  g.moveTo(-w / 2, 18);
  g.lineTo(w / 2, 18);
  g.stroke();
  for (let x = -198; x <= 198; x += 66) {
    g.fillStyle = "#e07a86";
    ell(g, x, 18, 5.5, 5.5);
  }
  // A soft fleece with a spotty print.
  g.fillStyle = K.grad(g, 0, 84, 0, 176, [[0, "#6fa7a0"], [1, "#8dc2ba"]]);
  g.fillRect(-w / 2, 86, w, 96);
  g.fillStyle = "#4f857f";
  g.fillRect(-w / 2, 84, w, 6);
  for (let i = 0; i < 46; i++) {
    const row = i % 4;
    g.fillStyle = i % 3 ? "rgba(255,248,232,.75)" : "rgba(245,190,120,.9)";
    ell(g, -230 + Math.floor(i / 4) * 42 + (row % 2) * 21, 101 + row * 21, 3.4 + row * 0.5, 2 + row * 0.35);
  }
  const r = rng(6);
  g.strokeStyle = "rgba(205,180,94,.95)";
  g.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const x = -116 + r() * 84;
    const y = 96 + r() * 18;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + r() * 26 - 13, y - r() * 12);
    g.stroke();
  }
  if (has("house")) drawThing(g, "house", -112, 58, 2.3);
  if (has("rack")) drawThing(g, "rack", 34, 44, 1.6);
  if (has("tunnel") && o.hazard !== "hot") drawThing(g, "tunnel", 118, 74, 1.8);
  if (o.hazard === "hot") heater(g, o.t);
  if (has("willow")) {
    shadow(g, 78, 173, 16);
    drawThing(g, "willow", 78, 158, 0.95);
  }
  K.dish(g, d.foodX, p.food, false, o.tint, 0, d.y + 14, 1.12);
  K.dish(g, d.waterX, p.water, true, "", 1 - p.water / 45, d.y + 14, 1.12);
}

function heater(g: Ctx, t: number) {
  const { x, y } = SPOTS2.hot!;
  const glow = g.createRadialGradient(x, y, 8, x, y, 110);
  glow.addColorStop(0, "rgba(255,120,40,.6)");
  glow.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = glow;
  g.fillRect(x - 110, y - 110, 220, 220);
  shadow(g, x, y + 50, 40);
  g.fillStyle = "#e9e6df";
  box(g, x - 32, y - 38, 64, 82, 9);
  g.fill();
  g.fillStyle = "#4a3b38";
  box(g, x - 25, y - 30, 50, 56, 5);
  g.fill();
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = i % 2 === Math.floor(t * 4) % 2 ? "#ffb14a" : "#ff6a2a";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - 20, y - 22 + i * 13);
    g.lineTo(x + 20, y - 22 + i * 13);
    g.stroke();
  }
  g.fillStyle = "#c8553d";
  ell(g, x + 18, y + 35, 4.5, 4.5);
  g.strokeStyle = "rgba(255,150,70,.8)";
  g.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    g.beginPath();
    for (let k = 0; k <= 8; k++) g.lineTo(x + i * 17 + Math.sin(k * 0.9 + t * 5 + i) * 4, y - 46 - k * 5);
    g.stroke();
  }
}

/* ---------- the tortoise's table ---------- */

const T = { half: 146, back: 6, soil: 72, front: 112, foot: 138 };

export function tableBack(g: Ctx, p: Pet, o: Now) {
  const has = (id: string) => p.owned.includes(id);
  const { half, back, soil, front, foot } = T;
  const off = o.hazard === "lamp" || (p.asleep && !p.lights);
  g.fillStyle = "rgba(40,20,5,.32)";
  ell(g, 5, foot + 4, half + 12, 13);
  // Back board, a painted meadow, then soil.
  g.fillStyle = K.grad(g, 0, back, 0, soil + 14, [[0, "#d7b98a"], [1, "#b98f5a"]]);
  g.fillRect(-half, back, half * 2, soil + 20 - back);
  const r = rng(12);
  for (let i = 0; i < 26; i++) {
    const x = -half + 8 + r() * (half * 2 - 16);
    const h = 16 + r() * 26;
    g.strokeStyle = i % 2 ? "rgba(96,140,72,.75)" : "rgba(128,168,88,.75)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x, soil + 8);
    g.quadraticCurveTo(x + 2, soil - h * 0.5, x + r() * 18 - 9, soil - h);
    g.stroke();
  }
  g.fillStyle = "#8b5e34";
  g.fillRect(-half - 4, back - 7, half * 2 + 8, 11);
  g.fillStyle = "rgba(255,230,180,.35)";
  g.fillRect(-half - 4, back - 7, half * 2 + 8, 3);
  g.fillStyle = K.grad(g, 0, soil, 0, front + 6, [[0, "#6b4a2c"], [0.5, "#8a6239"], [1, "#a07445"]]);
  g.beginPath();
  g.moveTo(-half, soil + 6);
  for (let i = 0; i <= 14; i++) g.lineTo(-half + (i / 14) * half * 2, soil + Math.sin(i * 1.9) * 3);
  g.lineTo(half, front + 8);
  g.lineTo(-half, front + 8);
  g.fill();
  for (let i = 0; i < 150; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(60,36,16,.4)" : "rgba(222,184,128,.45)";
    ell(g, (r() - 0.5) * (half * 2 - 10), soil + 6 + r() * 36, 1.5 + r() * 2.4, 1 + r());
  }
  if (has("house")) {
    // Half a hollow log to sleep in.
    const x = -100;
    g.fillStyle = K.grad(g, x - 44, 0, x + 44, 0, [[0, "#7a5230"], [0.35, "#a97a48"], [1, "#5f3d20"]]);
    g.beginPath();
    g.moveTo(x - 44, soil + 20);
    g.bezierCurveTo(x - 46, soil - 52, x + 46, soil - 52, x + 44, soil + 20);
    g.fill();
    g.fillStyle = "#2e1c0f";
    g.beginPath();
    g.moveTo(x - 26, soil + 20);
    g.bezierCurveTo(x - 28, soil - 28, x + 28, soil - 28, x + 26, soil + 20);
    g.fill();
    g.strokeStyle = "#d9b27a";
    g.lineWidth = 4;
    g.stroke();
  }
  if (has("log")) drawThing(g, "log", -16, 62, 1.5);
  if (has("rocks")) drawThing(g, "rocks", 66, 62, 1.7);
  if (has("pot")) drawThing(g, "pot", 122, 50, 1.6);
  // The lamp that keeps her warm, on its bendy arm.
  const { x, y } = SPOTS2.lamp!;
  g.strokeStyle = "#565d66";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(136, back);
  g.bezierCurveTo(150, -90, 120, -132, x + 2, y - 30);
  g.stroke();
  if (!off) {
    g.fillStyle = K.grad(g, 0, y, 0, front, [[0, "rgba(255,214,110,.75)"], [0.6, "rgba(255,200,90,.28)"], [1, "rgba(255,200,90,.05)"]]);
    g.beginPath();
    g.moveTo(x - 24, y + 10);
    g.lineTo(x + 24, y + 10);
    g.lineTo(x + 70, front);
    g.lineTo(x - 86, front);
    g.fill();
  }
  g.fillStyle = K.grad(g, x - 28, 0, x + 28, 0, [[0, "#b5402f"], [0.35, "#ee7a5e"], [1, "#8d2d20"]]);
  g.beginPath();
  g.moveTo(x - 10, y - 32);
  g.lineTo(x + 10, y - 32);
  g.quadraticCurveTo(x + 28, y - 16, x + 30, y + 10);
  g.lineTo(x - 30, y + 10);
  g.quadraticCurveTo(x - 28, y - 16, x - 10, y - 32);
  g.fill();
  g.fillStyle = off ? "#77716a" : "#fff3c2";
  ell(g, x, y + 11, 22, 8);
  K.dish(g, DENS2.tortoise.foodX, p.food, false, o.tint, 0, soil + 22, 0.94);
  K.dish(g, DENS2.tortoise.waterX, p.water, true, "", 1 - p.water / 45, soil + 22, 0.94);
}

export function tableFront(g: Ctx, p: Pet, hazard: string) {
  const { half, back, front, foot } = T;
  const gap = hazard === "hatch";
  for (const s of [-1, 1]) {
    g.fillStyle = "#8b5e34";
    g.fillRect(s * half - 6, back - 7, 12, foot - back + 7);
  }
  g.fillStyle = K.grad(g, 0, front, 0, foot, [[0, "#c9975c"], [1, "#96673a"]]);
  g.fillRect(-half - 6, front, half * 2 + 12, foot - front);
  g.fillStyle = "rgba(255,235,195,.45)";
  g.fillRect(-half - 6, front, half * 2 + 12, 3);
  g.strokeStyle = "rgba(90,52,20,.35)";
  g.lineWidth = 1.4;
  for (const y of [front + 10, front + 18]) {
    g.beginPath();
    g.moveTo(-half, y);
    g.bezierCurveTo(-60, y - 4, 60, y + 4, half, y - 1);
    g.stroke();
  }
  // A little door in the front board.
  const { x, y } = SPOTS2.hatch!;
  if (gap) {
    g.fillStyle = "#4c3018";
    g.fillRect(x - 24, front, 48, foot - front);
    g.fillStyle = "#8a6239";
    g.fillRect(x - 24, front, 48, 9);
    g.fillStyle = "#dba868";
    g.beginPath();
    g.moveTo(x - 24, foot);
    g.lineTo(x + 24, foot);
    g.lineTo(x + 32, foot + 20);
    g.lineTo(x - 32, foot + 20);
    g.fill();
  } else {
    g.strokeStyle = "rgba(80,46,18,.7)";
    g.lineWidth = 2;
    box(g, x - 24, front + 3, 48, foot - front - 5, 3);
    g.stroke();
    g.fillStyle = "#f0c65a";
    ell(g, x, y + 2, 3.6, 3.6);
  }
  if (p.owned.includes("bunting")) bunting(g, -half + 4, half - 60, back - 2, 14);
}

/* ---------- the parrot's stand ---------- */

export function standBack(g: Ctx, p: Pet, t: number) {
  const has = (id: string) => p.owned.includes(id);
  const top = K.TOP + 12;
  const wide = K.halfOf(p) - 121; // room for each bird who moves in
  const sway = Math.sin(t * 1.3) * 0.05;
  const wood = (x: number) => K.grad(g, x - 6, 0, x + 6, 0, [[0, "#8a5f35"], [0.35, "#cf9f66"], [1, "#74491f"]]);
  for (const x of [-116 - wide, 116 + wide]) {
    g.fillStyle = wood(x);
    box(g, x - 6, top, 12, K.FLOOR - top, 5);
    g.fill();
  }
  g.fillStyle = K.grad(g, 0, top - 6, 0, top + 8, [[0, "#d8ab72"], [1, "#8a5f35"]]);
  box(g, -124 - wide, top - 6, 248 + wide * 2, 13, 6);
  g.fill();
  if (has("swing")) {
    g.save();
    g.translate(60, top + 6);
    g.rotate(sway * 1.6);
    g.strokeStyle = "#d9c39a";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(-24, 76);
    g.moveTo(20, 0);
    g.lineTo(24, 76);
    g.stroke();
    g.strokeStyle = "#8a5a32";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-30, 78);
    g.lineTo(30, 78);
    g.stroke();
    g.restore();
  }
  if (has("beads")) {
    g.save();
    g.translate(-66, top + 6);
    g.rotate(-sway);
    g.strokeStyle = "#d9c39a";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 104);
    g.stroke();
    ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6", "#9a62b8"].forEach((c, i) => {
      g.fillStyle = c;
      if (i % 2) {
        box(g, -13, 12 + i * 19, 26, 16, 4);
        g.fill();
      } else ell(g, 0, 20 + i * 19, 11, 9.5);
      g.fillStyle = "rgba(255,255,255,.4)";
      g.fillRect(-7, 15 + i * 19, 4, 6);
    });
    g.restore();
  }
  if (has("bunting")) bunting(g, -110 - wide, 110 + wide, top + 6, 13);
}

export function standBase(g: Ctx, p: Pet, tint: string) {
  const has = (id: string) => p.owned.includes(id);
  const { FLOOR } = K;
  const wide = K.halfOf(p) - 121;
  g.fillStyle = "rgba(40,20,5,.3)";
  ell(g, 6, FLOOR + 22, 138 + wide, 15);
  if (has("ladder")) {
    g.strokeStyle = "#b07a45";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(-88, FLOOR - 6);
    g.lineTo(-50, 8);
    g.moveTo(-58, FLOOR - 2);
    g.lineTo(-20, 10);
    g.stroke();
    g.lineWidth = 5;
    ["#e2574c", "#f3b43f", "#4aa564", "#3f86c6"].forEach((c, i) => {
      const k = i / 4 + 0.12;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(-88 + 38 * k, FLOOR - 6 - 84 * k);
      g.lineTo(-58 + 38 * k, FLOOR - 2 - 82 * k);
      g.stroke();
    });
  }
  // The trunk, and a branch as thick as her foot likes.
  g.fillStyle = K.grad(g, -14, 0, 16, 0, [[0, "#6d4522"], [0.4, "#ab7a48"], [1, "#5b3818"]]);
  g.beginPath();
  g.moveTo(-9, 6);
  g.bezierCurveTo(-13, 40, -10, 70, -20, FLOOR);
  g.lineTo(22, FLOOR);
  g.bezierCurveTo(12, 70, 14, 40, 10, 6);
  g.fill();
  g.fillStyle = K.grad(g, 0, -7, 0, 14, [[0, "#c1945f"], [0.4, "#94683a"], [1, "#5b3c1e"]]);
  g.beginPath();
  g.moveTo(-124 - wide, -2);
  g.bezierCurveTo(-80, -4, -30, 2, 0, 0);
  g.bezierCurveTo(40, -2, 80, 3, 124 + wide, -3);
  g.lineTo(124 + wide, 9);
  g.bezierCurveTo(80, 18, 40, 13, 0, 16);
  g.bezierCurveTo(-40, 18, -80, 11, -124 - wide, 11);
  g.fill();
  g.strokeStyle = "rgba(50,28,10,.35)";
  g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(-110 + i * 26, 5 + (i % 3));
    g.lineTo(-94 + i * 26, 6 + (i % 2) * 2);
    g.stroke();
  }
  // Tray, lined with paper.
  g.fillStyle = K.grad(g, -130 - wide, 0, 130 + wide, 0, [[0, "#8a5f35"], [0.3, "#c99a63"], [1, "#74491f"]]);
  box(g, -132 - wide, FLOOR - 12, 264 + wide * 2, 34, 9);
  g.fill();
  g.fillStyle = "#f1ecdf";
  ell(g, 0, FLOOR - 2, 120 + wide, 13);
  g.strokeStyle = "rgba(60,50,30,.28)";
  g.lineWidth = 2;
  g.stroke();
  if (has("puzzle")) {
    shadow(g, 70, FLOOR - 1, 24);
    drawThing(g, "puzzle", 70, FLOOR - 22, 1.25);
  }
  K.dish(g, -K.dishAt(p), p.food, false, tint, 0);
  K.dish(g, K.dishAt(p), p.water, true, "", 1 - p.water / 45);
}

/* ---------- the pony's stable ---------- */

const PLANKS: Record<string, [string, string, string]> = {
  cream: ["#c99c68", "#bd8e59", "#8d6236"],
  sage: ["#a9bd9d", "#9bb08e", "#6f8763"],
  sky: ["#a5c0cf", "#96b3c4", "#66889b"],
  rose: ["#dcaaa4", "#d09b95", "#a56f6a"],
};
const doorway = (v: K.View) => ({ x: v.w < 420 ? -v.w / 2 - 10 : -v.w / 2 + 40, y: Math.max(v.top + 22, -214), w: 124, h: 0 });

/** The walls, floor and straw, painted once. */
export function paintStable(g: Ctx, v: K.View, p: Pet) {
  const [a, b, dark] = PLANKS[p.wall] ?? PLANKS.cream!;
  const L = -v.w / 2;
  const floor = v.floor ?? 58;
  const r = rng(23);
  for (let x = L, i = 0; x < v.w / 2; x += 27, i++) {
    g.fillStyle = r() > 0.5 ? a : b;
    g.fillRect(x, v.top, 27.5, floor - v.top);
    g.fillStyle = dark;
    g.globalAlpha = 0.5;
    g.fillRect(x, v.top, 1.8, floor - v.top);
    g.globalAlpha = 0.22;
    for (let k = 0; k < 7; k++) g.fillRect(x + 4 + r() * 18, v.top + r() * (floor - v.top), 1.3, 18 + r() * 44);
    g.globalAlpha = 1;
  }
  // Beams.
  const beam = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = w > h ? K.grad(g, 0, y, 0, y + h, [[0, "#8d6038"], [1, "#5f3d1f"]]) : K.grad(g, x, 0, x + w, 0, [[0, "#8d6038"], [1, "#5f3d1f"]]);
    g.fillRect(x, y, w, h);
  };
  beam(L, Math.max(v.top, -236), v.w, 16);
  beam(L, floor - 20, v.w, 20);
  if (v.w >= 420) for (const x of [-190, 176]) beam(x, v.top, 15, floor - v.top);
  // A shelf-hook with her bridle, and a lantern.
  const hx = Math.min(v.w / 2 - 44, 130);
  g.strokeStyle = "#5a3418";
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(hx, -120, 17, 34, 0, 0, 7);
  g.moveTo(hx - 15, -106);
  g.lineTo(hx + 15, -106);
  g.moveTo(hx - 11, -92);
  g.quadraticCurveTo(hx, -84, hx + 11, -92);
  g.stroke();
  g.fillStyle = "#d9b45a";
  ell(g, hx - 15, -106, 4, 4);
  ell(g, hx + 15, -106, 4, 4);
  g.fillStyle = "#4a4f57";
  ell(g, hx, -156, 5, 5);
  const lx = 34;
  const ly = Math.max(v.top + 30, -206);
  g.strokeStyle = "#4a4f57";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(lx, ly - 14);
  g.lineTo(lx, ly);
  g.stroke();
  const glow = g.createRadialGradient(lx, ly + 20, 4, lx, ly + 20, 90);
  glow.addColorStop(0, "rgba(255,220,130,.6)");
  glow.addColorStop(1, "rgba(255,220,130,0)");
  g.fillStyle = glow;
  g.fillRect(lx - 90, ly - 70, 180, 180);
  g.fillStyle = "#4a4f57";
  box(g, lx - 12, ly, 24, 7, 3);
  g.fill();
  box(g, lx - 13, ly + 34, 26, 7, 3);
  g.fill();
  g.fillStyle = "#ffe9a8";
  box(g, lx - 10, ly + 7, 20, 27, 4);
  g.fill();
  // Deep straw.
  g.fillStyle = K.grad(g, 0, floor, 0, v.bottom, [[0, "#c9a24f"], [0.3, "#e0bd68"], [1, "#d2a850"]]);
  g.fillRect(L, floor, v.w, v.bottom - floor);
  for (let i = 0; i < v.w * 1.5; i++) {
    const y = floor + 2 + r() ** 1.2 * (v.bottom - floor);
    g.save();
    g.translate(L + r() * v.w, y);
    g.rotate(r() * 1.6 - 0.8);
    g.fillStyle = r() > 0.55 ? "rgba(255,236,170,.75)" : "rgba(140,98,34,.42)";
    g.fillRect(-11, -1, 22, 2.2);
    g.restore();
  }
}

export function stable(g: Ctx, v: K.View, p: Pet, o: Now & { night: number }) {
  const has = (id: string) => p.owned.includes(id);
  const d = DENS2.pony;
  const b = { ...doorway(v), h: 0 };
  const floor = d.floor!;
  b.h = floor - b.y;
  K.paintGarden(g, b, p.clock);
  g.strokeStyle = "#6e4726";
  g.lineWidth = 11;
  g.strokeRect(b.x, b.y, b.w, b.h + 4);
  g.strokeStyle = "rgba(255,225,180,.3)";
  g.lineWidth = 2;
  g.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
  // The lower door: shut, or swung wide open.
  const open = o.hazard === "gate";
  const dy = -38;
  g.save();
  g.translate(b.x + b.w - 4, 0);
  g.transform(open ? 0.3 : 1, open ? 0.12 : 0, 0, 1, 0, 0);
  const w = b.w - 8;
  g.fillStyle = "#3f7a63";
  g.fillRect(-w, dy, w, floor - dy);
  g.strokeStyle = "rgba(20,50,38,.45)";
  g.lineWidth = 2;
  g.beginPath();
  for (let x = -w + 19; x < 0; x += 19) {
    g.moveTo(x, dy);
    g.lineTo(x, floor);
  }
  g.stroke();
  g.strokeStyle = "#f4ecd8";
  g.lineWidth = 7;
  g.beginPath();
  g.rect(-w + 4, dy + 4, w - 8, floor - dy - 8);
  g.moveTo(-w + 6, floor - 6);
  g.lineTo(-6, dy + 6);
  g.stroke();
  if (has("blanket") && !open) {
    g.fillStyle = "#33638c";
    box(g, -w + 22, dy - 5, 64, 54, 5);
    g.fill();
    g.strokeStyle = "#f0b83f";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-w + 24, dy + 42);
    g.lineTo(-w + 84, dy + 42);
    g.stroke();
    g.fillStyle = "rgba(255,255,255,.18)";
    g.fillRect(-w + 22, dy - 5, 64, 6);
  }
  g.restore();
  if (has("net")) drawThing(g, "net", 112, -34, 2.1);
  if (has("lick")) drawThing(g, "lick", 58, -84, 1.05);
  if (has("bunting")) bunting(g, -v.w / 2, v.w / 2, Math.max(v.top + 14, -222), 16);
  shadow(g, 0, d.y + 4, 104);
  if (has("bigball")) {
    shadow(g, 78, 176, 24);
    drawThing(g, "bigball", 78, 156, 1.3);
  }
  // Her feed tub and water bucket.
  if (o.hazard === "ragwort") {
    drawThing(g, "ragwort", d.foodX - 8, 98, 1.35, -0.3);
    drawThing(g, "ragwort", d.foodX + 14, 102, 1.1, 0.4);
  }
  bucket(g, d.foodX, d.y + 8, p.food, o.tint, 0, "#c8553d", "#8f3324");
  bucket(g, d.waterX, d.y + 8, p.water, "", 1 - p.water / 45, "#4f8fb8", "#2f6286");
}

function bucket(g: Ctx, x: number, y: number, fill: number, tint: string, stale: number, a: string, b: string) {
  shadow(g, x, y + 28, 34);
  g.fillStyle = K.grad(g, x - 32, 0, x + 32, 0, [[0, b], [0.35, a], [1, b]]);
  g.beginPath();
  g.moveTo(x - 33, y - 6);
  g.lineTo(x + 33, y - 6);
  g.lineTo(x + 25, y + 28);
  g.quadraticCurveTo(x, y + 35, x - 25, y + 28);
  g.fill();
  g.save();
  g.translate(x, y - 6);
  g.scale(1.32, 1.32);
  g.beginPath();
  g.rect(-40, -40, 80, 42);
  g.clip();
  g.translate(-x, 0);
  K.dish(g, x, fill, !tint, tint, stale, 0, 1);
  g.restore();
  g.strokeStyle = a;
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(x, y - 6, 33, 10, 0, 0, 7);
  g.stroke();
}
