/** Where each pet lives: on the kitchen floor, in a cage or in a tank, with her toys and what can go wrong there. */
import { type Ctx, rng } from "./art";
import { bodyAt, reach, tall } from "./beast";
import * as K from "./kitchen";
import type { Pet } from "./sim";
import type { Kind } from "./species";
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

const beast = (kind: string, size: number, dish: number, y: number) => ({ y, size, top: tall(kind) * size + 6, foodX: -dish, waterX: dish, eatX: Math.min(60, Math.max(-30, reach(kind) * size - dish)) });
export const DENS: Record<Kind, Den> = {
  dog: { counter: -62, floor: 62, roam: 26, cupY: 158, clean: { x: 8, y: 42, z: 1.32 }, ...beast("dog", 1.04, 122, 124) },
  cat: { counter: -62, floor: 62, roam: 52, cupY: 158, clean: { x: 4, y: 58, z: 1.45 }, ...beast("cat", 1.08, 118, 124) },
  rabbit: { counter: -62, floor: 62, roam: 48, cupY: 158, clean: { x: 0, y: 96, z: 1.16 }, ...beast("rabbit", 0.94, 116, 122) },
  hamster: { counter: 66, roam: 48, cupY: 154, clean: { x: 0, y: 66, z: 1.18 }, ...beast("hamster", 1.18, 98, 96) },
  fish: { counter: 66, y: 0, size: 0.7, roam: 52, top: 40, foodX: -34, waterX: 40, eatX: -30, cupY: 150, clean: { x: 0, y: 0, z: 1.08 } },
  budgie: { counter: 66, y: 0, size: 1, roam: 50, top: 150, foodX: -K.DISH, waterX: K.DISH, eatX: 2, cupY: 146, clean: { x: 0, y: 52, z: 1.22 } },
};

/** The tank. */
export const TANK = { half: 134, top: -128, bed: 98, foot: 116 };
export const surface = (p: Pet) => TANK.top + 20 + (100 - p.water) * 0.34;

const ell = (g: Ctx, x: number, y: number, rx: number, ry: number, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, 7);
  g.fill();
};
const box = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const shadow = (g: Ctx, x: number, y: number, w: number) => {
  g.fillStyle = "rgba(35,20,8,.24)";
  ell(g, x, y, w, w * 0.17);
};

/** Where to tap when something is wrong. The pan and window have their own places. */
export const SPOTS: Record<string, { x: number; y: number }> = {
  bin: { x: 118, y: 40 },
  lily: { x: -112, y: 40 },
  cable: { x: 112, y: 78 },
  door: { x: 104, y: -8 },
  heater: { x: 112, y: 30 },
  lid: { x: 20, y: -140 },
};

export function drawRing(g: Ctx, id: string, t: number) {
  const s = SPOTS[id];
  if (!s) return;
  const k = 0.5 + 0.5 * Math.sin(t * 6);
  g.strokeStyle = `rgba(214,52,40,${0.55 + k * 0.4})`;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(s.x, s.y, 38 + k * 7, 0, 7);
  g.stroke();
}

/* ---------- on the floor ---------- */

function cushion(g: Ctx, x: number, y: number, w: number, col: string, dark: string) {
  shadow(g, x, y + 8, w * 1.06);
  g.fillStyle = dark;
  ell(g, x, y, w, w * 0.24);
  g.fillStyle = col;
  ell(g, x, y - 6, w * 0.98, w * 0.22);
  g.fillStyle = dark;
  ell(g, x, y - 5, w * 0.78, w * 0.14);
  g.fillStyle = "rgba(255,245,220,.55)";
  ell(g, x, y - 3, w * 0.74, w * 0.12);
}

function rug(g: Ctx, y: number) {
  g.save();
  g.translate(0, y);
  g.fillStyle = "rgba(35,20,8,.18)";
  ell(g, 0, 3, 112, 27);
  for (const [r, c] of [[1, "#a8443c"], [0.86, "#f0cf8c"], [0.76, "#3f7f8c"], [0.5, "#f0cf8c"], [0.42, "#a8443c"]] as const) {
    g.fillStyle = c;
    ell(g, 0, 0, 112 * r, 26 * r);
  }
  g.restore();
}

function bin(g: Ctx, open: number) {
  const { x, y } = SPOTS.bin!;
  shadow(g, x, y + 40, 32);
  g.fillStyle = K.grad(g, x - 26, 0, x + 26, 0, [[0, "#8a9297"], [0.3, "#eef2f4"], [0.65, "#a9b1b6"], [1, "#6f777c"]]);
  box(g, x - 25, y - 28, 50, 68, 7);
  g.fill();
  if (open > 0.1) {
    drawThing(g, "bone", x - 9, y - 33, 0.6, -0.4);
    drawThing(g, "chocolate", x + 9, y - 34, 0.01);
    g.fillStyle = "#f0932b";
    ell(g, x + 10, y - 32, 8, 7);
  }
  g.save();
  g.translate(x + 26, y - 28);
  g.rotate(open * 1.15);
  g.fillStyle = "#5c666c";
  g.beginPath();
  g.moveTo(-54, 0);
  g.quadraticCurveTo(-26, -20, 2, 0);
  g.fill();
  g.restore();
  g.fillStyle = "#4b5358";
  box(g, x - 25, y + 34, 50, 7, 3);
  g.fill();
}

function hutch(g: Ctx) {
  const x = -104;
  g.fillStyle = "rgba(35,20,8,.25)";
  g.fillRect(x - 50, 78, 104, 8);
  g.fillStyle = "#c99a63";
  g.fillRect(x - 46, 6, 92, 76);
  g.strokeStyle = "rgba(90,50,20,.35)";
  g.lineWidth = 1.6;
  for (let y = 18; y < 82; y += 13) {
    g.beginPath();
    g.moveTo(x - 46, y);
    g.lineTo(x + 46, y);
    g.stroke();
  }
  g.fillStyle = "#7d4f2b";
  g.beginPath();
  g.moveTo(x - 58, 10);
  g.lineTo(x - 38, -20);
  g.lineTo(x + 38, -20);
  g.lineTo(x + 58, 10);
  g.fill();
  g.fillStyle = "rgba(255,225,170,.25)";
  g.fillRect(x - 38, -20, 76, 3);
  g.fillStyle = "#3a2415";
  g.beginPath();
  g.moveTo(x - 6, 82);
  g.lineTo(x - 6, 48);
  g.arc(x + 14, 48, 20, Math.PI, 0);
  g.lineTo(x + 34, 82);
  g.fill();
  g.fillStyle = "#e2c56a";
  ell(g, x + 14, 82, 21, 6);
}

function pen(g: Ctx, w: number) {
  g.strokeStyle = "rgba(108,116,120,.85)";
  g.lineWidth = 2.2;
  g.beginPath();
  for (let x = -w / 2 + 6; x < w / 2; x += 13) {
    g.moveTo(x, 26);
    g.lineTo(x, 84);
  }
  g.stroke();
  g.strokeStyle = "#9aa3a8";
  g.lineWidth = 4;
  g.beginPath();
  for (const y of [26, 54, 84]) {
    g.moveTo(-w / 2, y);
    g.lineTo(w / 2, y);
  }
  g.stroke();
}

function vase(g: Ctx) {
  const { x, y } = SPOTS.lily!;
  shadow(g, x, y + 40, 22);
  g.strokeStyle = "#4f8f46";
  g.lineWidth = 4;
  for (const [dx, dy] of [[-18, -40], [2, -52], [19, -36]] as const) {
    g.beginPath();
    g.moveTo(x, y + 6);
    g.quadraticCurveTo(x + dx * 0.2, y - 20, x + dx, y + dy);
    g.stroke();
  }
  for (const [dx, dy] of [[-18, -40], [2, -52], [19, -36]] as const) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      g.fillStyle = i % 2 ? "#fff4f6" : "#ffffff";
      g.save();
      g.translate(x + dx, y + dy);
      g.rotate(a);
      ell(g, 9, 0, 10, 4.4);
      g.restore();
    }
    g.fillStyle = "#e8a13c";
    ell(g, x + dx, y + dy, 4, 4);
  }
  g.fillStyle = K.grad(g, x - 16, 0, x + 16, 0, [[0, "#3f6f9c"], [0.35, "#7fb0d8"], [1, "#2f5680"]]);
  g.beginPath();
  g.moveTo(x - 11, y);
  g.bezierCurveTo(x - 24, y + 18, x - 16, y + 40, x - 9, y + 41);
  g.lineTo(x + 9, y + 41);
  g.bezierCurveTo(x + 16, y + 40, x + 24, y + 18, x + 11, y);
  g.fill();
}

function cable(g: Ctx, bad: boolean, t: number) {
  const { x, y } = SPOTS.cable!;
  g.fillStyle = "#f4f1ea";
  box(g, x + 4, y - 44, 26, 26, 4);
  g.fill();
  g.strokeStyle = "rgba(0,0,0,.25)";
  g.lineWidth = 1.5;
  g.stroke();
  if (!bad) return;
  g.strokeStyle = "#2c2a2d";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x + 17, y - 30);
  g.bezierCurveTo(x + 30, y + 10, x - 10, y - 10, x - 6, y + 14);
  g.bezierCurveTo(x - 4, y + 32, x + 34, y + 20, x + 62, y + 30);
  g.stroke();
  g.fillStyle = "#2c2a2d";
  box(g, x + 9, y - 39, 17, 16, 3);
  g.fill();
  if (Math.sin(t * 17) > 0) {
    g.fillStyle = "#ffd23e";
    g.beginPath();
    g.moveTo(x - 10, y - 14);
    g.lineTo(x - 20, y + 4);
    g.lineTo(x - 11, y + 3);
    g.lineTo(x - 16, y + 18);
    g.lineTo(x, y - 3);
    g.lineTo(x - 8, y - 2);
    g.fill();
  }
}

/** Toys left lying about: id, x, y, scale. */
const FLOOR_TOYS: Record<string, [string, number, number, number][]> = {
  dog: [["duck", -124, 92, 1.05], ["frisbee", 62, 92, 0.95], ["rope", 118, 153, 1.05]],
  cat: [["box", -122, 78, 1.7], ["mouse", 96, 158, 0.95]],
  rabbit: [["willow", 74, 158, 0.95], ["tunnel", 116, 72, 1.8]],
};

function floorHome(g: Ctx, v: K.View, p: Pet, tint: string, hazard: string, t: number) {
  const has = (id: string) => p.owned.includes(id);
  const d = DENS[p.kind];
  if (p.kind === "rabbit") {
    pen(g, v.w + 10);
    hutch(g);
    g.fillStyle = "rgba(222,196,110,.5)";
    const r = rng(4);
    for (let i = 0; i < 70; i++) {
      g.save();
      g.translate((r() - 0.5) * 260, 104 + r() * 42);
      g.rotate(r() * 3);
      g.fillRect(-8, -0.8, 16, 1.7);
      g.restore();
    }
    if (has("rack")) drawThing(g, "rack", 34, 46, 1.6);
  }
  if (p.kind === "dog") bin(g, hazard === "bin" ? 1 : 0);
  if (p.kind === "cat" && has("post")) {
    const x = 116;
    shadow(g, x, 92, 40);
    g.fillStyle = "#7a5a3c";
    box(g, x - 36, 82, 72, 10, 4);
    g.fill();
    g.fillStyle = K.grad(g, x - 12, 0, x + 12, 0, [[0, "#b08f58"], [0.4, "#e3c995"], [1, "#a07f4a"]]);
    g.fillRect(x - 12, -48, 24, 132);
    g.strokeStyle = "rgba(110,80,40,.5)";
    g.lineWidth = 1.6;
    for (let y = -44; y < 82; y += 5) {
      g.beginPath();
      g.moveTo(x - 12, y);
      g.lineTo(x + 12, y + 2);
      g.stroke();
    }
    g.fillStyle = "#7f8fa8";
    box(g, x - 38, -60, 76, 14, 6);
    g.fill();
  }
  if (p.kind === "cat" && hazard === "lily") vase(g);
  if (has("rug")) rug(g, d.y + 5);
  else if (p.kind !== "rabbit") cushion(g, 0, d.y + 3, p.kind === "dog" ? 100 : 84, p.kind === "dog" ? "#5f86ad" : "#c77f88", p.kind === "dog" ? "#41658a" : "#a4606b");
  for (const [id, x, y, s] of FLOOR_TOYS[p.kind] ?? []) {
    if (!has(id) || (id === "box" && hazard === "lily")) continue;
    shadow(g, x, y + 16 * s, 17 * s);
    drawThing(g, id, x, y, s);
  }
  if (p.kind === "rabbit") cable(g, hazard === "cable", t);
  K.dish(g, d.foodX, p.food, false, tint, 0, d.y + 14, 1.12);
  K.dish(g, d.waterX, p.water, true, "", 1 - p.water / 45, d.y + 14, 1.12);
}

/* ---------- the hamster's cage ---------- */

const CAGE = { half: 138, top: -118, tray: 74, foot: 122 };

export const WHEEL = { x: -78, y: 4, r: 52 };

export function drawWheel(g: Ctx, x: number, y: number, r: number, turn: number, near = false) {
  if (!near) {
    g.strokeStyle = "#7d8388";
    g.lineWidth = r * 0.09;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - r * 0.55, y + r * 1.32);
    g.moveTo(x, y);
    g.lineTo(x + r * 0.55, y + r * 1.32);
    g.stroke();
    g.fillStyle = "rgba(255,245,225,.55)";
    ell(g, x, y, r, r);
  }
  g.strokeStyle = near ? "#efb95f" : "#d2934a";
  g.lineWidth = r * 0.13;
  g.beginPath();
  g.arc(x, y, r, near ? 0.15 : 0, near ? Math.PI - 0.15 : 7);
  g.stroke();
  if (near) return;
  g.lineWidth = r * 0.045;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = turn + (i / 12) * 6.283;
    g.moveTo(x + Math.cos(a) * r * (i % 3 ? 0.88 : 0.1), y + Math.sin(a) * r * (i % 3 ? 0.88 : 0.1));
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.stroke();
  g.fillStyle = "#b8733a";
  ell(g, x, y, r * 0.1, r * 0.1);
}

function hamsterHome(g: Ctx, p: Pet, tint: string, turn: number) {
  const has = (id: string) => p.owned.includes(id);
  const { half, top, tray, foot } = CAGE;
  g.fillStyle = "rgba(40,20,5,.3)";
  ell(g, 6, foot + 4, half + 14, 14);
  g.fillStyle = "rgba(250,247,238,.36)";
  box(g, -half, top, half * 2, foot - top, 12);
  g.fill();
  g.strokeStyle = "rgba(110,120,126,.6)";
  g.lineWidth = 1.7;
  g.beginPath();
  for (let x = -half + 12; x < half; x += 13) {
    g.moveTo(x, top + 4);
    g.lineTo(x, tray);
  }
  for (const y of [-70, -20, 30]) {
    g.moveTo(-half, y);
    g.lineTo(half, y);
  }
  g.stroke();
  drawWheel(g, WHEEL.x, WHEEL.y, WHEEL.r, turn);
  if (has("tube")) {
    for (const [w, c] of [[30, "#c96a35"], [24, "#e9905c"], [8, "rgba(255,235,215,.55)"]] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(w === 8 ? 24 : 32, 78);
      g.bezierCurveTo(20, -20, 40, -84, 134, -82);
      g.stroke();
    }
  }
  if (has("house")) {
    const x = 84;
    g.fillStyle = "#d9a96e";
    g.fillRect(x - 38, 26, 76, 58);
    g.fillStyle = "#c8553d";
    g.beginPath();
    g.moveTo(x - 48, 30);
    g.lineTo(x, -10);
    g.lineTo(x + 48, 30);
    g.fill();
    g.fillStyle = "#4a2f1c";
    g.beginPath();
    g.arc(x, 62, 19, Math.PI, 0);
    g.lineTo(x + 19, 84);
    g.lineTo(x - 19, 84);
    g.fill();
  }
  // Deep bedding.
  g.fillStyle = "#ecdfc0";
  g.beginPath();
  g.moveTo(-half + 2, 80);
  for (let i = 0; i <= 12; i++) g.lineTo(-half + 2 + (i / 12) * (half * 2 - 4), 74 + Math.sin(i * 2.3) * 5);
  g.lineTo(half - 2, foot);
  g.lineTo(-half + 2, foot);
  g.fill();
  const r = rng(8);
  for (let i = 0; i < 240; i++) {
    g.save();
    g.translate((r() - 0.5) * (half * 2 - 16), 78 + r() * 36);
    g.rotate(r() * 3);
    g.fillStyle = r() > 0.5 ? "rgba(190,150,90,.42)" : "rgba(255,252,240,.75)";
    g.fillRect(-5, -1.2, 10, 2.4);
    g.restore();
  }
  if (has("bridge")) drawThing(g, "bridge", 30, 74, 1.3);
  if (has("chew")) drawThing(g, "chew", -28, 100, 0.95, 0.7);
  K.dish(g, DENS.hamster.foodX, p.food, false, tint, 0, 98, 0.92);
  K.dish(g, DENS.hamster.waterX, p.water, true, "", 1 - p.water / 45, 98, 0.92);
}

function hamsterFront(g: Ctx, p: Pet, hazard: string) {
  const { half, top, foot } = CAGE;
  g.fillStyle = K.grad(g, 0, foot - 13, 0, foot + 6, [[0, "#5aa1a8"], [1, "#37757c"]]);
  box(g, -half - 6, foot - 11, half * 2 + 12, 19, 8);
  g.fill();
  g.strokeStyle = "#8f989d";
  g.lineWidth = 6;
  box(g, -half, top, half * 2, foot - top - 6, 12);
  g.stroke();
  g.strokeStyle = "#dfe5e8";
  g.lineWidth = 2;
  g.stroke();
  // The little door.
  const { x, y } = SPOTS.door!;
  const open = hazard === "door";
  g.save();
  g.translate(x + 27, y);
  g.scale(open ? -0.45 : 1, 1);
  g.strokeStyle = open ? "#c2352b" : "#8f989d";
  g.lineWidth = 3.4;
  box(g, -52, -30, 52, 60, 5);
  g.stroke();
  g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 1; i < 4; i++) {
    g.moveTo(-52 + i * 13, -30);
    g.lineTo(-52 + i * 13, 30);
  }
  g.stroke();
  g.restore();
  if (p.owned.includes("bunting")) bunting(g, -half + 8, half - 8, top + 10, 26);
}

/* ---------- the tank ---------- */

const PLANTS: [number, number, string][] = [[-112, 92, "#3f9b5a"], [-98, 66, "#58b06a"], [116, 74, "#4aa35e"]];

function weed(g: Ctx, x: number, h: number, col: string, t: number, w = 9) {
  g.strokeStyle = col;
  g.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const sway = Math.sin(t * 1.1 + x + i) * 9;
    g.lineWidth = w - Math.abs(i) * 2;
    g.beginPath();
    g.moveTo(x + i * 7, TANK.bed);
    g.bezierCurveTo(x + i * 9 - 10, TANK.bed - h * 0.35, x + i * 12 + 12, TANK.bed - h * 0.7, x + i * 15 + sway, TANK.bed - h * (1 - Math.abs(i) * 0.28));
    g.stroke();
  }
}

function tankBack(g: Ctx, p: Pet, t: number, hazard: string, bits: string) {
  const { half, top, bed, foot } = TANK;
  const has = (id: string) => p.owned.includes(id);
  const y = surface(p);
  const stale = Math.max(0, 1 - p.water / 60);
  g.fillStyle = "rgba(40,20,5,.32)";
  ell(g, 5, foot + 6, half + 14, 13);
  g.fillStyle = "rgba(232,246,250,.4)";
  g.fillRect(-half, top, half * 2, foot - top);
  const hot = hazard === "heater";
  g.fillStyle = K.grad(g, 0, y, 0, foot, hot ? [[0, "rgba(240,190,160,.86)"], [1, "rgba(196,110,96,.9)"]] : [[0, `rgba(${150 + stale * 25},${218 - stale * 18},${236 - stale * 80},.84)`], [1, `rgba(${58 + stale * 50},${140 - stale * 5},${178 - stale * 80},.92)`]]);
  g.fillRect(-half, y, half * 2, foot - y);
  // Shafts of light from the lamp in the lid.
  if (p.lights) {
    g.save();
    g.beginPath();
    g.rect(-half, y, half * 2, foot - y);
    g.clip();
    for (let i = 0; i < 5; i++) {
      const x = -90 + i * 46 + Math.sin(t * 0.5 + i) * 10;
      g.fillStyle = `rgba(255,255,235,${0.09 + 0.05 * Math.sin(t * 0.8 + i * 2)})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 22, y);
      g.lineTo(x + 4, foot);
      g.lineTo(x - 46, foot);
      g.fill();
    }
    g.restore();
  }
  for (const [x, h, c] of PLANTS) weed(g, x, h, c, t);
  if (has("plant")) {
    weed(g, -62, 128, "#2f8a56", t, 12);
    weed(g, 74, 96, "#c65a6e", t, 8);
  }
  if (has("castle")) drawThing(g, "castle", 44, bed - 42, 2.7);
  // Heater, with its little light.
  g.fillStyle = K.grad(g, 106, 0, 118, 0, [[0, "#3a3f45"], [0.4, "#8d959c"], [1, "#2b2f34"]]);
  box(g, 106, -8, 12, 76, 6);
  g.fill();
  g.fillStyle = hot ? "#ff3b24" : "#57c46a";
  ell(g, 112, 2, 4, 4);
  // Gravel.
  g.fillStyle = "#b99a72";
  g.beginPath();
  g.moveTo(-half, bed);
  g.bezierCurveTo(-60, bed - 14, 40, bed + 8, half, bed - 8);
  g.lineTo(half, foot);
  g.lineTo(-half, foot);
  g.fill();
  const r = rng(31);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = ["#d8bd92", "#9a7a54", "#e9d8b8", "#8fa3a8", "#c98f66"][Math.floor(r() * 5)]!;
    ell(g, (r() - 0.5) * half * 2 * 0.99, bed + 1 + r() * (foot - bed - 3), 2.6 + r() * 1.8, 2 + r() * 1.2, r() * 3);
  }
  if (has("chest")) {
    drawThing(g, "chest", -72, bed - 8, 1.5);
    for (let i = 0; i < 3; i++) bubble(g, -72 + Math.sin(t * 3 + i * 2) * 4, bed - 34 - ((t * 34 + i * 48) % 144), 3 + i, y);
  }
  for (let i = 0; i < 5; i++) bubble(g, 92 + Math.sin(t * 2.4 + i * 1.7) * 6, bed - ((t * 42 + i * 41) % 205), 2.4 + (i % 3) * 1.2, y);
  if (bits) drawCrumbs(g, bits, t, y);
}

function bubble(g: Ctx, x: number, y: number, r: number, top: number) {
  if (y < top + r) return;
  g.fillStyle = "rgba(255,255,255,.35)";
  ell(g, x, y, r, r);
  g.strokeStyle = "rgba(255,255,255,.85)";
  g.lineWidth = 1;
  g.stroke();
}

function drawCrumbs(g: Ctx, tint: string, t: number, y: number) {
  const r = rng(6);
  g.fillStyle = tint;
  for (let i = 0; i < 9; i++) ell(g, -78 + r() * 70 + Math.sin(t * 2 + i) * 3, y + 3 + r() * 12, 3.4, 2, r() * 3);
}

function tankFront(g: Ctx, p: Pet, t: number, hazard: string, lift: number) {
  const { half, top, foot } = TANK;
  const y = surface(p);
  if (p.owned.includes("snail")) drawThing(g, "snail", 64 + Math.sin(t * 0.06) * 46, TANK.bed + 2, 0.95);
  // Water line.
  g.strokeStyle = "rgba(255,255,255,.8)";
  g.lineWidth = 2.4;
  g.beginPath();
  for (let x = -half; x <= half; x += 8) g.lineTo(x, y + Math.sin(x * 0.08 + t * 2.2) * 1.3);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.14)";
  g.beginPath();
  g.moveTo(-half + 14, top + 6);
  g.lineTo(-half + 48, top + 6);
  g.lineTo(-half + 20, foot - 8);
  g.lineTo(-half + 6, foot - 8);
  g.fill();
  g.strokeStyle = "rgba(225,242,248,.95)";
  g.lineWidth = 5;
  g.strokeRect(-half, top, half * 2, foot - top);
  g.strokeStyle = "rgba(70,110,125,.5)";
  g.lineWidth = 1.4;
  g.strokeRect(-half - 3, top - 3, half * 2 + 6, foot - top + 6);
  g.fillStyle = "#2f3a40";
  box(g, -half - 5, foot - 4, half * 2 + 10, 12, 3);
  g.fill();
  const off = hazard === "lid";
  g.save();
  g.translate(off ? 34 : lift * 60, off ? -20 : lift * -74);
  g.rotate(off ? 0.13 : lift * 0.3);
  g.fillStyle = K.grad(g, 0, top - 18, 0, top + 4, [[0, "#465259"], [1, "#263036"]]);
  box(g, -half - 6, top - 16, half * 2 + 12, 19, 6);
  g.fill();
  if (p.lights) {
    g.fillStyle = "#fff8d8";
    g.fillRect(-half + 20, top + 1, half * 2 - 40, 2.6);
  }
  g.restore();
  if (p.owned.includes("bunting")) bunting(g, -half + 4, half - 4, top - 14, 24);
}

/* ---------- shared ---------- */

function bunting(g: Ctx, a: number, b: number, y: number, sag: number) {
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

/** Everything of hers behind her. */
export function drawHome(g: Ctx, v: K.View, p: Pet, o: { t: number; night: number; tint: string; hazard: string; bell: number; crumbs: boolean; turn: number }) {
  if (p.kind === "budgie") {
    K.cageBack(g, p, o.t, o.night);
    K.drawBell(g, Math.sin(o.t * 16) * o.bell * 0.5);
    K.cageBase(g, p, o.tint);
  } else if (p.kind === "hamster") hamsterHome(g, p, o.tint, o.turn);
  else if (p.kind === "fish") tankBack(g, p, o.t, o.hazard, o.crumbs ? o.tint : "");
  else {
    if (p.owned.includes("bunting")) bunting(g, -v.w / 2, v.w / 2, Math.max(v.top + 6, -216), 20);
    floorHome(g, v, p, o.tint, o.hazard, o.t);
  }
}

/** Glass, bars and frames in front of her. */
export function drawFront(g: Ctx, p: Pet, t: number, hazard: string, lift = 0) {
  if (p.kind === "budgie") K.cageFront(g, p);
  else if (p.kind === "hamster") hamsterFront(g, p, hazard);
  else if (p.kind === "fish") tankFront(g, p, t, hazard, lift);
}

/** Warmth while she's being treated. */
export function drawCare(g: Ctx, p: Pet) {
  if (p.kind === "budgie") return K.drawLamp(g);
  const d = DENS[p.kind];
  const y = d.y - d.top * 0.4;
  const l = g.createRadialGradient(0, y, 10, 0, y, 150);
  l.addColorStop(0, "rgba(255,196,96,.42)");
  l.addColorStop(1, "rgba(255,170,70,0)");
  g.fillStyle = l;
  g.fillRect(-160, y - 150, 320, 300);
}

/* ---------- mess ---------- */

/** Some mess is on her: rub or brush it off her coat. The rest is around her. */
export const onHer = (k: Kind) => k === "dog" || k === "cat";

export function messAt(k: Kind, i: number): K.Mess {
  if (k === "budgie") return K.messAt(i);
  const r = rng(i * 77 + 5);
  const d = DENS[k];
  if (onHer(k)) {
    const [x, y] = bodyAt(k, ((i * 0.37) % 1) * 0.94, r() * 1.4 - 0.7);
    return { x: x * d.size, y: d.y + y * d.size + r() * 14 - 4, kind: i % 3, left: 1 };
  }
  if (k === "fish") return { x: -108 + ((i * 83) % 216) + r() * 12, y: -84 + ((i * 59) % 158) + r() * 12, kind: i % 3, left: 1 };
  if (k === "hamster") return { x: -76 + ((i * 53 + 20) % 152) + r() * 10, y: 88 + r() * 20, kind: i % 3, left: 1 };
  return { x: -84 + ((i * 53 + 20) % 176) + r() * 10, y: 116 + r() * 34, kind: i % 3, left: 1 };
}

export function drawMess(g: Ctx, k: Kind, m: K.Mess) {
  if (k === "budgie") return K.drawMess(g, m);
  const r = rng(Math.round(Math.abs(m.x) * 10) + 3);
  g.save();
  g.translate(m.x, m.y);
  g.globalAlpha = Math.max(0, m.left);
  if (k === "dog") {
    g.fillStyle = "#4b321e";
    for (let i = 0; i < 6; i++) ell(g, r() * 22 - 11, r() * 14 - 7, 4 + r() * 5, 3 + r() * 3.6, r() * 3);
    g.fillStyle = "rgba(140,100,66,.75)";
    for (let i = 0; i < 4; i++) ell(g, r() * 18 - 9, r() * 10 - 6, 2.4, 1.6, r() * 3);
  } else if (k === "cat") {
    g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      g.strokeStyle = r() > 0.5 ? "#f4ead9" : "#b9a992";
      const x = r() * 16 - 8;
      const y = r() * 10 - 5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 6 + r() * 5, y - 9 * r(), x + 8 + r() * 8, y + 5 - r() * 12);
      g.stroke();
    }
  } else if (k === "rabbit") {
    if (m.kind === 2) {
      g.strokeStyle = "#a08a42";
      g.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.moveTo(r() * 26 - 13, r() * 10 - 5);
        g.lineTo(r() * 26 - 13, r() * 10 - 5);
        g.stroke();
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = r() * 26 - 13;
        const y = r() * 10 - 5;
        g.fillStyle = "#4a3a22";
        ell(g, x, y, 3.8, 3.4);
        g.fillStyle = "rgba(255,240,200,.3)";
        ell(g, x - 1, y - 1.2, 1.3, 1);
      }
    }
  } else if (k === "hamster") {
    g.fillStyle = m.kind ? "rgba(168,126,52,.72)" : "rgba(120,90,48,.72)";
    for (let i = 0; i < 5; i++) ell(g, r() * 22 - 11, r() * 8 - 4, 8 + r() * 4, 4 + r() * 2);
    g.fillStyle = "#3b2c1b";
    for (let i = 0; i < 5; i++) ell(g, r() * 24 - 12, r() * 8 - 5, 2.6, 1.4, r() * 3);
  } else {
    g.fillStyle = "rgba(70,130,48,.62)";
    for (let i = 0; i < 7; i++) ell(g, r() * 30 - 15, r() * 24 - 12, 6 + r() * 7, 5 + r() * 5, r() * 3);
    g.fillStyle = "rgba(140,180,70,.55)";
    for (let i = 0; i < 6; i++) ell(g, r() * 26 - 13, r() * 20 - 10, 2.6, 2.2);
  }
  g.restore();
}

/** Muddy prints or stray fluff on the floor, a hint that she needs a bath or a brush. */
export function drawHints(g: Ctx, p: Pet) {
  const n = Math.floor((100 - p.clean) / 14);
  const r = rng(17);
  for (let i = 0; i < n; i++) {
    const x = -130 + ((i * 97) % 260);
    const y = 96 + ((i * 31) % 62);
    if (p.kind === "dog") {
      g.fillStyle = "rgba(70,44,24,.72)";
      ell(g, x, y, 7, 4.4);
      for (let j = -1; j <= 1; j++) ell(g, x + j * 5.5, y - 6 + Math.abs(j) * 1.6, 2.4, 1.8);
    } else {
      g.strokeStyle = "rgba(240,230,214,.95)";
      g.lineWidth = 1.4;
      for (let j = 0; j < 9; j++) {
        g.beginPath();
        g.moveTo(x + r() * 12 - 6, y + r() * 6 - 3);
        g.quadraticCurveTo(x + r() * 20 - 10, y - 8, x + r() * 20 - 10, y + r() * 6 - 3);
        g.stroke();
      }
    }
  }
}

/** A hoop to swim through: the far half behind her, the near half in front. */
function hoop(g: Ctx, x: number, y: number, r: number, near: boolean) {
  if (r < 2) return;
  for (const [w, c] of [[8, near ? "#d8433a" : "#a8322c"], [2.4, near ? "#ffb0a0" : "#c85a50"]] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.ellipse(x, y, r * 0.36, r, 0, near ? Math.PI / 2 : -Math.PI / 2, near ? Math.PI * 1.5 : Math.PI / 2);
    g.stroke();
  }
}
export const drawRingBack = (g: Ctx, x: number, y: number, r: number) => hoop(g, x, y, r, false);
export const drawRingFront = (g: Ctx, x: number, y: number, r: number) => hoop(g, x, y, r, true);
