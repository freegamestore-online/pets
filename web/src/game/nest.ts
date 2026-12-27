import { type Pose, POSE } from "./art";
import type { Litter } from "./family";
import { YOUNG } from "./family";
import { FLOOR, halfOf, TOP, dish, dishAt } from "./kitchen";
import type { Pet } from "./sim";
import type { Kind } from "./species";

/** The wall between pets who don't get on, and the nest with eggs or babies. */

type Ctx = CanvasRenderingContext2D;
const bird = (k: Kind) => k === "budgie" || k === "parrot";

/** A low fence of wire in a wooden frame, right across the floor. They can still see and smell each other. */
export function drawFence(g: Ctx, y: number, high: number) {
  const w = 172;
  g.save();
  g.translate(0, y);
  g.fillStyle = "rgba(40,20,5,.22)";
  g.fillRect(-w, 0, w * 2, 5);
  g.strokeStyle = "rgba(92,99,104,.62)";
  g.lineWidth = 1.1;
  g.beginPath();
  for (let x = -w; x <= w; x += 11) {
    g.moveTo(x, 0);
    g.lineTo(x, -high);
  }
  for (let v = -9; v > -high; v -= 11) {
    g.moveTo(-w, v);
    g.lineTo(w, v);
  }
  g.stroke();
  for (const [v, h] of [[-high - 4, 7], [-4, 7]] as const) {
    g.fillStyle = "#c79358";
    g.fillRect(-w, v, w * 2, h);
    g.fillStyle = "rgba(255,240,205,.5)";
    g.fillRect(-w, v, w * 2, 1.8);
    g.fillStyle = "rgba(70,38,10,.35)";
    g.fillRect(-w, v + h - 1.4, w * 2, 1.4);
  }
  for (const x of [-w / 1.02, -58, 58, w / 1.02]) {
    g.fillStyle = "#b07c43";
    g.fillRect(x - 4, -high - 7, 8, high + 11);
    g.fillStyle = "rgba(255,240,205,.4)";
    g.fillRect(x - 4, -high - 7, 2, high + 11);
  }
  g.restore();
}

/** In a cage the wall stands upright, from the floor to the roof, between one bird and the next. */
/** Food and water for each bird when the cage is divided. The outer bowls are the ones that are always there. */
export function bowls(pet: Pet, lane: number): [food: number, water: number] {
  const out = dishAt(pet);
  if (pet.mates.length < 2) return lane ? [33, out] : [-out, -33];
  return ([[-out, 53 - out], [-26, 26], [out - 53, out]] as [number, number][])[lane]!;
}
export function drawBowls(g: Ctx, pet: Pet, tint: string) {
  for (let i = 0; i <= pet.mates.length; i++) {
    const [food, water] = bowls(pet, i);
    if (i > 0) dish(g, food, pet.food, false, tint, 0, 8, 0.72);
    if (i < pet.mates.length) dish(g, water, pet.water, true, "", 1 - pet.water / 45, 8, 0.72);
  }
}

export function drawBars(g: Ctx, pet: Pet) {
  const n = 1 + pet.mates.length;
  const at = n === 2 ? [0] : [-halfOf(pet) * 0.31, halfOf(pet) * 0.31];
  const top = TOP + 34, low = FLOOR - 4;
  for (const x of at) {
    g.strokeStyle = "rgba(96,104,110,.6)";
    g.lineWidth = 1;
    g.beginPath();
    for (let y = top; y < low; y += 9) {
      g.moveTo(x - 5, y + 2);
      g.lineTo(x + 5, y - 2);
    }
    g.stroke();
    g.fillStyle = "#5f8b8e";
    g.fillRect(x - 6.5, top, 2.6, low - top);
    g.fillRect(x + 4, top - 3, 2.6, low - top);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(x - 6.5, top, 0.9, low - top);
  }
}

export interface Place {
  x: number;
  y: number;
  s: number; // how big a baby is beside a grown one
}
const EGG: Partial<Record<Kind, string>> = { tortoise: "#f6efe2", budgie: "#fdfbf5", parrot: "#fbf7ee" };

/** Where the nest stands, at the feet of the grown ones. */
export function nestAt(k: Kind, floor: number): { x: number; y: number; w: number } {
  if (bird(k)) return { x: 0, y: FLOOR + 1, w: k === "budgie" ? 40 : 54 };
  if (k === "fish") return { x: 78, y: 86, w: 40 };
  if (k === "hamster") return { x: 0, y: floor + 6, w: 44 };
  if (k === "tortoise") return { x: 0, y: floor + 8, w: 52 };
  return { x: 0, y: floor + 34, w: 62 };
}

export function drawNest(g: Ctx, k: Kind, floor: number, part: "back" | "front") {
  if (k === "fish" || k === "pony") return; // fry hide in the plants, and a foal stands in the straw
  const { x, y, w } = nestAt(k, floor);
  g.save();
  g.translate(x, y);
  const straw = bird(k) || k === "hamster" || k === "rabbit" || k === "guinea";
  if (part === "back") {
    g.fillStyle = "rgba(40,20,5,.28)";
    g.beginPath();
    g.ellipse(0, 6, w + 8, w * 0.27, 0, 0, 7);
    g.fill();
    g.fillStyle = straw ? "#a97c35" : k === "tortoise" ? "#7a5836" : "#6d8fa3";
    g.beginPath();
    g.ellipse(0, -5, w, w * 0.26, 0, 0, 7);
    g.fill();
    g.fillStyle = straw ? "#e2bd6c" : k === "tortoise" ? "#a88055" : "#eef3f4";
    g.beginPath();
    g.ellipse(0, -4, w - 7, w * 0.21, 0, 0, 7);
    g.fill();
  } else {
    g.fillStyle = straw ? "#cda04e" : k === "tortoise" ? "#8d6a43" : "#84a7ba";
    g.beginPath();
    g.ellipse(0, -5, w, w * 0.26, 0, 0, Math.PI);
    g.lineTo(-w * 0.94, -5);
    g.ellipse(0, 2, w * 0.94, w * 0.27, 0, Math.PI, 0, true);
    g.closePath();
    g.fill();
    if (straw) {
      g.lineWidth = 1.4;
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * (0.06 + (i / 25) * 0.88);
        const px = Math.cos(a) * w * 0.96, py = Math.sin(a) * w * 0.265 - 2;
        g.strokeStyle = ["#f0d18a", "#a97c35", "#dcb25d"][i % 3]!;
        g.beginPath();
        g.moveTo(px - 8, py + ((i * 7) % 5) - 2);
        g.lineTo(px + 9, py - ((i * 5) % 6) + 3);
        g.stroke();
      }
    } else {
      g.strokeStyle = "rgba(255,255,255,.35)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(0, -3, w * 0.97, w * 0.27, 0, 0.1, Math.PI - 0.1);
      g.stroke();
    }
  }
  g.restore();
}

/** Eggs in the nest, or stuck to the plants in the tank. */
export function drawEggs(g: Ctx, k: Kind, floor: number, n: number) {
  const { x, y, w } = nestAt(k, floor);
  if (k === "fish") {
    g.fillStyle = "rgba(255,214,130,.85)";
    for (let i = 0; i < 18; i++) {
      g.beginPath();
      g.arc(x + 24 + Math.sin(i * 4.7) * 13, y - ((i * 0.618) % 1) * 52, 1.9, 0, 7);
      g.fill();
    }
    return;
  }
  const r = k === "budgie" ? 6 : k === "parrot" ? 8.5 : 8;
  for (let i = 0; i < n; i++) {
    const ex = x + (i - (n - 1) / 2) * Math.min(r * 1.9, ((w - 14) * 2) / n);
    const ey = y - 8 + (i % 2) * 3;
    const c = g.createRadialGradient(ex - r * 0.3, ey - r * 0.4, 1, ex, ey, r * 1.3);
    c.addColorStop(0, "#fff");
    c.addColorStop(0.6, EGG[k] ?? "#fff");
    c.addColorStop(1, "#c9b592");
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(ex, ey, r * 1.15, r * 0.92, 0.2 * (i % 3) - 0.2, 0, 7);
    g.fill();
  }
}

/** Where each baby is, and what it does. They sleep a lot at first, then look about, then play. */
export function babies(k: Kind, floor: number, l: Litter, t: number): (Place & { face: number; up: boolean })[] {
  const n = l.coats.length;
  const { x, y, w } = nestAt(k, floor);
  const part = Math.min(1, l.age / YOUNG[k].grow);
  const s = { dog: 0.36, cat: 0.36, rabbit: 0.34, hamster: 0.4, guinea: 0.42, fish: 0.2, tortoise: 0.3, budgie: 0.42, parrot: 0.34, pony: 0.66 }[k] * (0.72 + 0.28 * part);
  const up = part > 0.45;
  return Array.from({ length: n }, (_, i) => {
    if (k === "fish") {
      const a = t * (0.5 + 0.07 * i) + i * 2.1;
      return { x: Math.cos(a) * 92, y: 42 + Math.sin(a * 1.7) * 22, s, face: Math.sin(a) > 0 ? -1 : 1, up: true };
    }
    const gap = Math.min(30, ((w - 8) * 2) / Math.max(1, n));
    const hop = up ? Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 8 * 5 : 0;
    return { x: x + (i - (n - 1) / 2) * gap, y: y - 1 - (i % 2) * 6 - hop, s, face: i % 2 ? -1 : 1, up };
  }).sort((a, b) => a.y - b.y);
}

/** How a baby holds itself in the nest. */
export function cubPose(k: Kind, up: boolean, t: number, which: number): Pose {
  const look = Math.sin(t * 0.7 + which * 2);
  const stands = k === "fish" || k === "tortoise" || bird(k);
  return {
    ...POSE,
    face: which ? -1 : 1,
    eye: up ? 1 : 0,
    lie: stands || up ? 0 : 1,
    sit: up && (k === "dog" || k === "cat") ? 1 : 0,
    head: up ? 0.12 * look : 0.2,
    hy: up || k === "fish" ? 0 : 6,
    beak: bird(k) && up && Math.sin(t * 3 + which) > 0.6 ? 0.7 : 0,
    fluff: bird(k) ? 0.7 : 0,
    squash: Math.sin(t * 2.4 + which) * 0.4,
    swim: t * 9,
    look: up ? 0.5 + 0.3 * look : 0,
    doze: up ? 0 : 1,
  } as Pose;
}
