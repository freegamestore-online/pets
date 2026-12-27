/** The places a pet is let out into, seen from a child's eye height: the living room, the garden and the field. */
import { type Ctx, rng } from "./art";
import { paintGarden, sun } from "./kitchen";
import { hills, tree } from "./plays";
import { drawThing } from "./things";

/** `s` is pixels to a unit right in front, `y` the height of the horizon on the screen. */
export interface Eye {
  w: number;
  h: number;
  s: number;
  y: number;
  high: number;
}
const FAR = 330;
export const BACK = 300;

export function eyeFor(w: number, h: number): Eye {
  const s = Math.min(w / 350, h / 400, 1.7);
  // A tall screen looks down a little more, so that there is floor to run on.
  const high = Math.max(230, Math.min(450, (h * 0.63) / s));
  return { w, h, s, high, y: h - 8 - high * s };
}
export const near = (z: number) => FAR / (FAR + z);
/** Where a point in the room is on the screen, and how many pixels a unit is there. */
export function see(e: Eye, x: number, y: number, z: number): [number, number, number] {
  const k = near(z) * e.s;
  return [e.w / 2 + x * k, e.y + (e.high - y) * k, k];
}
/** Which place on the floor is under a point on the screen. */
export function floorAt(e: Eye, sx: number, sy: number): [number, number] {
  const k = Math.max(near(BACK - 20), Math.min(1.04, (sy - e.y) / (e.high * e.s)));
  return [(sx - e.w / 2) / (k * e.s), FAR / k - FAR];
}
/** Half the width of the room that can be seen this deep in it. */
export const wide = (e: Eye, z: number) => e.w / 2 / (near(z) * e.s);

const path = (g: Ctx, e: Eye, pts: [number, number, number][]) => {
  g.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = see(e, ...p);
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  });
  g.closePath();
};
const poly = (g: Ctx, e: Eye, pts: [number, number, number][], fill: string | CanvasGradient) => {
  path(g, e, pts);
  g.fillStyle = fill;
  g.fill();
};
export const shadow = (g: Ctx, e: Eye, x: number, z: number, rx: number, rz: number, a = 0.4) => {
  const [sx, sy, k] = see(e, x, 0, z);
  const ry = Math.max(3, Math.abs(see(e, x, 0, z - rz)[1] - see(e, x, 0, z + rz)[1]) / 2);
  g.save();
  g.translate(sx, sy);
  g.scale(rx * k, ry);
  const c = g.createRadialGradient(0, 0, 0.2, 0, 0, 1);
  c.addColorStop(0, `rgba(25,14,6,${a})`);
  c.addColorStop(1, "rgba(25,14,6,0)");
  g.fillStyle = c;
  g.beginPath();
  g.arc(0, 0, 1, 0, 7);
  g.fill();
  g.restore();
};

interface Skin {
  front: string | [string, string];
  top: string;
  side: string;
}
/** A box standing in the room, lit from the window. */
export function block(g: Ctx, e: Eye, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Skin) {
  if (x0 > 0) poly(g, e, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], c.side);
  if (x1 < 0) poly(g, e, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], c.side);
  if (y1 < e.high) poly(g, e, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], c.top);
  let fill: string | CanvasGradient = "";
  if (typeof c.front === "string") fill = c.front;
  else {
    const f = g.createLinearGradient(0, see(e, 0, y1, z0)[1], 0, see(e, 0, y0, z0)[1]);
    f.addColorStop(0, c.front[0]);
    f.addColorStop(1, c.front[1]);
    fill = f;
  }
  poly(g, e, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], fill);
}
/** Like a box, with soft round corners: cushions and sofas. */
function cushion(g: Ctx, e: Eye, x0: number, x1: number, y0: number, y1: number, z: number, top: string, low: string, r = 14) {
  const [a, b, k] = see(e, x0, y1, z);
  const [c, d] = see(e, x1, y0, z);
  const f = g.createLinearGradient(0, b, 0, d);
  f.addColorStop(0, top);
  f.addColorStop(1, low);
  g.fillStyle = f;
  g.beginPath();
  g.roundRect(a, b, c - a, d - b, r * k);
  g.fill();
}

export type Place = "room" | "pen" | "garden" | "field";
export const DOOR = { x: 205, y: 0, w: 96, h: 214 };
export const PANE = { x0: -262, x1: -122, y0: 118, y1: 262 };
export const GATE = { x0: 120, x1: 230 };

export function paintPlace(g: Ctx, e: Eye, place: Place, clock: number) {
  if (place === "garden" || place === "field") paintOutside(g, e, place, clock);
  else paintLounge(g, e, clock);
}

function paintLounge(g: Ctx, e: Eye, clock: number) {
  const { w, h } = e;
  const floor = see(e, 0, 0, BACK)[1];
  const wall = g.createLinearGradient(0, 0, w, floor);
  wall.addColorStop(0, "#efe4cf");
  wall.addColorStop(0.5, "#e6d6ba");
  wall.addColorStop(1, "#cdb996");
  g.fillStyle = wall;
  g.fillRect(0, 0, w, floor);
  // The ceiling, where the screen is tall enough to see it.
  const lid = see(e, 0, 318, BACK)[1];
  if (lid > 0) {
    const c = g.createLinearGradient(0, 0, 0, lid);
    c.addColorStop(0, "#fffaf0");
    c.addColorStop(1, "#e9dcc4");
    g.fillStyle = c;
    g.fillRect(0, 0, w, lid);
    g.fillStyle = "#fffdf6";
    g.fillRect(0, lid - 5, w, 9);
    g.fillStyle = "rgba(90,60,20,.14)";
    g.fillRect(0, lid + 4, w, 4);
  }
  // A darker lower half to the wall, with a rail.
  const rail = see(e, 0, 96, BACK)[1];
  const low = g.createLinearGradient(0, rail, 0, floor);
  low.addColorStop(0, "#9fb3a4");
  low.addColorStop(1, "#7f9688");
  g.fillStyle = low;
  g.fillRect(0, rail, w, floor - rail);
  g.fillStyle = "#f4ecdc";
  g.fillRect(0, rail - 4, w, 5);
  g.fillRect(0, floor - 11, w, 11);
  g.fillStyle = "rgba(60,40,20,.25)";
  g.fillRect(0, floor - 1, w, 2);
  // The window, and curtains either side.
  const [ax, ay] = see(e, PANE.x0, PANE.y1, BACK);
  const [bx, by] = see(e, PANE.x1, PANE.y0, BACK);
  const pane = { x: ax, y: ay, w: bx - ax, h: by - ay };
  g.save();
  g.beginPath();
  g.rect(pane.x, pane.y, pane.w, pane.h);
  g.clip();
  paintGarden(g, pane, clock);
  g.restore();
  g.strokeStyle = "#faf5ea";
  g.lineWidth = 7 * e.s * 0.6;
  g.strokeRect(pane.x, pane.y, pane.w, pane.h);
  g.fillStyle = "#faf5ea";
  g.fillRect(pane.x - 8, by, pane.w + 16, 7);
  for (const side of [0, 1]) {
    const x = side ? bx - 10 : ax - 16;
    const c = g.createLinearGradient(x, 0, x + 28, 0);
    c.addColorStop(0, "#c9705a");
    c.addColorStop(0.35, "#e29579");
    c.addColorStop(0.65, "#b85f4b");
    c.addColorStop(1, "#d98a70");
    g.fillStyle = c;
    g.fillRect(x, ay - 14, 26, by - ay + 34);
  }
  g.strokeStyle = "#8a6238";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(ax - 22, ay - 15);
  g.lineTo(bx + 22, ay - 15);
  g.stroke();
  // Two pictures over the sofa.
  for (const [x, y, c] of [[-20, 190, "#7fa3b5"], [52, 200, "#d9a55b"]] as const) {
    const [px, py, k] = see(e, x, y, BACK);
    g.fillStyle = "rgba(60,40,20,.2)";
    g.fillRect(px + 2, py + 3, 58 * k, 44 * k);
    g.fillStyle = "#8a6238";
    g.fillRect(px, py, 58 * k, 44 * k);
    g.fillStyle = "#f8f1e2";
    g.fillRect(px + 4 * k, py + 4 * k, 50 * k, 36 * k);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(px + 29 * k, py + 26 * k, 17 * k, 9 * k, 0, 0, 7);
    g.arc(px + 40 * k, py + 15 * k, 5 * k, 0, 7);
    g.fill();
  }
  // The boards run away from you.
  const f = g.createLinearGradient(0, floor, 0, h);
  f.addColorStop(0, "#a4754a");
  f.addColorStop(1, "#c99a68");
  g.fillStyle = f;
  g.fillRect(0, floor, w, h - floor);
  const r = rng(7);
  const edge = Math.ceil(wide(e, BACK) / 34) + 1;
  for (let i = -edge; i <= edge; i++) {
    let z = -40 - r() * 120;
    while (z < BACK) {
      const to = Math.min(BACK, z + 130 + r() * 120);
      const dark = r();
      poly(g, e, [[i * 34, 0, Math.max(-30, z)], [i * 34 + 33, 0, Math.max(-30, z)], [i * 34 + 33, 0, to], [i * 34, 0, to]], dark < 0.5 ? `rgba(70,38,12,${0.05 + dark * 0.16})` : `rgba(255,226,180,${(dark - 0.5) * 0.22})`);
      g.strokeStyle = "rgba(60,32,10,.3)";
      g.lineWidth = 0.8;
      g.stroke();
      z = to;
    }
  }
  // Sun on the floor.
  g.save();
  g.globalAlpha = 0.5;
  for (const [a, b] of [[-190, -140], [-132, -82]] as const) poly(g, e, [[a, 0, 230], [b, 0, 230], [b + 70, 0, 90], [a + 70, 0, 90]], "rgba(255,232,180,.42)");
  g.restore();
  // A round rug.
  for (const [rr, c] of [[118, "#8f4a3c"], [112, "#d9b48a"], [96, "#a85c4a"], [90, "#e3c49b"], [42, "#a85c4a"], [37, "#d9b48a"]] as const) {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const [x, y] = see(e, 10 + Math.cos(a) * rr, 0, 110 + Math.sin(a) * rr * 0.86);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.fillStyle = c;
    g.fill();
  }
  // The sofa against the wall.
  shadow(g, e, 22, 262, 130, 36, 0.5);
  cushion(g, e, -78, 122, 22, 104, 292, "#6f93a3", "#486876", 16);
  for (const x of [-72, 24]) cushion(g, e, x, x + 92, 40, 98, 284, "#7ea3b3", "#5a7f8f", 14);
  block(g, e, -66, 110, 14, 46, 244, 284, { front: ["#6d93a3", "#456470"], top: "#86abba", side: "#456470" });
  cushion(g, e, -90, -62, 8, 68, 242, "#7ea3b3", "#456470", 12);
  cushion(g, e, 106, 134, 8, 68, 242, "#7ea3b3", "#456470", 12);
  cushion(g, e, -56, -16, 46, 84, 262, "#f0c05a", "#c9922f", 9);
}

function paintOutside(g: Ctx, e: Eye, place: Place, clock: number) {
  const { w, h } = e;
  const back = see(e, 0, 0, BACK)[1];
  const { up, low } = sun(clock);
  const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(",")})`;
  const air = g.createLinearGradient(0, 0, 0, back);
  air.addColorStop(0, mix([16, 24, 54], [92, 164, 222], up));
  air.addColorStop(0.7, mix(mix([40, 50, 88], [198, 228, 243], up).match(/\d+/g)!.map(Number), [255, 190, 130], low * 0.5));
  g.fillStyle = air;
  g.fillRect(0, 0, w, back + 2);
  g.fillStyle = "rgba(255,255,255,.85)";
  for (const [x, y, s] of [[0.2, 0.36, 1], [0.72, 0.24, 1.25], [0.52, 0.52, 0.7]] as const)
    for (const [dx, dy, r] of [[-22, 4, 13], [-6, -5, 18], [14, -2, 15], [29, 5, 10]] as const) {
      g.beginPath();
      g.arc(w * x + dx * s, back * y + dy * s, r * s, 0, 7);
      g.fill();
    }
  g.save();
  const u = Math.max(1, e.s);
  g.scale(u, u);
  hills(g, w / u, back / u - 52, back / u + 4, 40, 18, "#b5d3a8");
  hills(g, w / u, back / u - 30, back / u + 4, 260, 12, "#93bf82");
  for (let x = 14, i = 0; x < w / u; x += 62 + ((i * 37) % 40), i++) tree(g, x, back / u + 2, 1 + ((i * 7) % 5) * 0.14, i * 31 + 5);
  g.restore();
  const f = g.createLinearGradient(0, back, 0, h);
  f.addColorStop(0, "#6f9c45");
  f.addColorStop(0.5, "#7fb04c");
  f.addColorStop(1, "#8fbf57");
  g.fillStyle = f;
  g.fillRect(0, back, w, h - back);
  const r = rng(place === "field" ? 5 : 11);
  // Grass, thicker towards you.
  g.lineCap = "round";
  for (let i = 0; i < 900; i++) {
    const z = BACK * (1 - Math.sqrt(r())) - 6;
    const [x, y, k] = see(e, (r() * 2 - 1) * wide(e, z), 0, z);
    g.strokeStyle = ["rgba(58,100,30,.5)", "rgba(170,205,100,.5)", "rgba(90,140,45,.6)"][Math.floor(r() * 3)]!;
    g.lineWidth = 1.6 * k;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 4, y - 5 * k, x + (r() - 0.5) * 9, y - (7 + r() * 7) * k);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const z = r() * BACK;
    const [x, y, k] = see(e, (r() * 2 - 1) * wide(e, z), 4, z);
    g.fillStyle = i % 3 ? "#fff" : "#f6d44c";
    for (let j = 0; j < 5; j++) {
      g.beginPath();
      g.arc(x + Math.cos(j * 1.256) * 2.4 * k, y + Math.sin(j * 1.256) * 1.7 * k, 1.6 * k, 0, 7);
      g.fill();
    }
    g.fillStyle = "#e9a92c";
    g.beginPath();
    g.arc(x, y, 1.3 * k, 0, 7);
    g.fill();
  }
  // The fence, with room for the gate.
  const edge = wide(e, BACK) + 40;
  const tall = place === "field" ? 92 : 58;
  const wood: Skin = { front: ["#b98a58", "#8a5f36"], top: "#d6ab78", side: "#74502c" };
  if (place === "garden") {
    // Solid planks: a tortoise pushes at anything it can see through.
    for (let x = -edge; x < edge; x += 30) if (x + 28 < GATE.x0 || x > GATE.x1) block(g, e, x, x + 28.5, 0, tall, BACK - 4, BACK, wood);
  } else {
    for (const y of [28, 58, 84]) {
      block(g, e, -edge, GATE.x0, y, y + 9, BACK - 4, BACK, wood);
      block(g, e, GATE.x1, edge, y, y + 9, BACK - 4, BACK, wood);
    }
    for (let x = -edge; x < edge; x += 74) if (x + 10 < GATE.x0 || x > GATE.x1) block(g, e, x, x + 11, 0, tall + 6, BACK - 8, BACK, wood);
  }
  for (const x of [GATE.x0 - 10, GATE.x1]) block(g, e, x, x + 11, 0, tall + 12, BACK - 8, BACK, wood);
}

/** The door of the room, or the gate: `open` is 1 when it stands open. */
export function drawDoor(g: Ctx, e: Eye, place: Place, open: number) {
  if (place === "garden" || place === "field") {
    const tall = place === "field" ? 84 : 52;
    const x1 = GATE.x1 - (GATE.x1 - GATE.x0) * 0.62 * open;
    const z1 = BACK + 90 * open;
    // It swings away from you.
    g.strokeStyle = "#a87a49";
    const bar = (y: number) => {
      const [a, b, k] = see(e, GATE.x0, y, BACK), [c, d] = see(e, x1, y, z1);
      g.lineWidth = 8 * k;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    };
    for (let y = 10; y <= tall; y += place === "field" ? 24 : 10) bar(y);
    const [a, b, k] = see(e, GATE.x0, 8, BACK), [c, d] = see(e, x1, tall, z1);
    g.lineWidth = 7 * k;
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
    return;
  }
  const { x, w, h } = DOOR;
  // What is behind it: the hall, and sometimes a pair of eyes.
  poly(g, e, [[x, 0, BACK], [x + w, 0, BACK], [x + w, h, BACK], [x, h, BACK]], "#4b3a30");
  poly(g, e, [[x + 8, 0, BACK], [x + w - 8, 0, BACK], [x + w - 20, 0, BACK + 40], [x + 20, 0, BACK + 40]], "#7a5a3c");
  const swing = 1 - open * 0.72;
  const [a, b] = see(e, x, h, BACK), [c, d] = see(e, x + w * swing, 0, BACK - open * 70);
  const [, top] = see(e, x + w * swing, h, BACK - open * 70);
  const [, foot] = see(e, x, 0, BACK);
  const f = g.createLinearGradient(a, 0, c, 0);
  f.addColorStop(0, "#e9dfcb");
  f.addColorStop(1, open > 0.1 ? "#cdbfa4" : "#f6efdf");
  g.fillStyle = f;
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(c, top);
  g.lineTo(c, d);
  g.lineTo(a, foot);
  g.closePath();
  g.fill();
  g.strokeStyle = "rgba(90,70,40,.45)";
  g.lineWidth = 1.4;
  g.stroke();
  for (const [u, v] of [[0.12, 0.5], [0.58, 0.95]] as const) {
    g.beginPath();
    for (const [p, q] of [[0.16, u], [0.84, u], [0.84, v - 0.06], [0.16, v - 0.06]] as const) {
      const yl = b + (foot - b) * q, yr = top + (d - top) * q;
      const X = a + (c - a) * p, Y = yl + (yr - yl) * p;
      if (p === 0.16 && q === u) g.moveTo(X, Y);
      else g.lineTo(X, Y);
    }
    g.closePath();
    g.stroke();
  }
  g.fillStyle = "#d1a23c";
  g.beginPath();
  g.arc(a + (c - a) * 0.88, (top + d) / 2 + 6, 3.2, 0, 7);
  g.fill();
  // Its frame.
  g.strokeStyle = "#faf5ea";
  g.lineWidth = 6 * e.s * 0.7;
  const [fx, fy] = see(e, x, h, BACK), [gx] = see(e, x + w, 0, BACK);
  g.beginPath();
  g.moveTo(fx - 2, foot);
  g.lineTo(fx - 2, fy - 2);
  g.lineTo(gx + 2, fy - 2);
  g.lineTo(gx + 2, foot);
  g.stroke();
}

/** The open half of the window: a dark gap and a curtain that blows. */
export function drawPane(g: Ctx, e: Eye, open: number, t: number) {
  const [ax, ay] = see(e, PANE.x0, PANE.y1, BACK);
  const [bx, by] = see(e, PANE.x1, PANE.y0, BACK);
  const mid = (ax + bx) / 2;
  const w = (bx - mid) * (1 - open * 0.66);
  g.fillStyle = "rgba(220,240,250,.28)";
  g.fillRect(ax, ay, mid - ax, by - ay);
  g.fillRect(bx - w, ay, w, by - ay);
  g.strokeStyle = "#faf5ea";
  g.lineWidth = 5;
  g.strokeRect(ax, ay, mid - ax, by - ay);
  g.beginPath();
  g.moveTo(bx - w, ay);
  g.lineTo(bx, ay + open * 10);
  g.lineTo(bx, by - open * 10);
  g.lineTo(bx - w, by);
  g.closePath();
  g.stroke();
  if (open > 0.05) {
    g.strokeStyle = "rgba(255,255,255,.85)";
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const y = ay + (by - ay) * (0.25 + i * 0.25), x = mid + 6 + ((t * 40 + i * 17) % 34);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 9, y - 6, x + 20, y);
      g.stroke();
    }
  }
}

export function drawFan(g: Ctx, e: Eye, turn: number) {
  const [x, y, k] = see(e, 40, 372, 170);
  g.strokeStyle = "#7b6a55";
  g.lineWidth = 5 * k;
  g.beginPath();
  g.moveTo(x, 0);
  g.lineTo(x, y);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.26);
    g.rotate(a);
    g.fillStyle = "#a9804f";
    g.beginPath();
    g.roundRect(8 * k, -11 * k, 78 * k, 22 * k, 9 * k);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#f2e2b8";
  g.beginPath();
  g.arc(x, y + 5 * k, 11 * k, 0, 7);
  g.fill();
}

const WOOD: Skin = { front: ["#cf9f66", "#a8753f"], top: "#e2ba86", side: "#8a5c2e" };

/** The walls of a play pen: the far side goes behind her, the near side in front. */
export function drawPen(g: Ctx, e: Eye, front: boolean, gap: number) {
  const X = Math.min(150, wide(e, 20) - 14), z0 = 14, z1 = 226, H = 44;
  const c: Skin = { front: "rgba(150,200,225,.5)", top: "#e7f3f8", side: "rgba(120,170,200,.55)" };
  if (front) {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = -X + (i * 2 * X) / n;
      const off = i === 2 ? gap * 34 : 0;
      block(g, e, a + 1 + off, a + (2 * X) / n - 1 + off, 0, H * 0.62, z0, z0 + 3, c);
    }
    return;
  }
  block(g, e, -X, X, 0, H, z1, z1 + 4, c);
  for (const s of [-1, 1]) {
    path(g, e, [[s * X, 0, z0], [s * X, H, z0], [s * X, H, z1], [s * X, 0, z1]]);
    g.fillStyle = "rgba(140,190,215,.45)";
    g.fill();
    g.strokeStyle = "#e7f3f8";
    g.lineWidth = 2;
    g.stroke();
  }
}

/** How big her home is in the room. */
const houseOf = (kind: string) => {
  const bird = kind === "budgie" || kind === "parrot";
  return {
    bird,
    up: bird ? 62 : 0,
    w: kind === "pony" ? 92 : bird ? 58 : kind === "hamster" ? 46 : kind === "rabbit" ? 72 : 64,
    h: kind === "pony" ? 236 : bird ? (kind === "parrot" ? 168 : 138) : kind === "hamster" ? 52 : kind === "rabbit" ? 84 : 66,
    d: kind === "pony" ? 60 : 38,
  };
};
/** Nothing of her shows through the walls while she's indoors. */
export function clipHome(g: Ctx, e: Eye, kind: string, x: number, z: number) {
  const { bird, w, h, d } = houseOf(kind);
  if (bird || kind === "dog" || kind === "cat" || z < 0) return;
  const [a, t] = see(e, x - w, h, z - d), [b] = see(e, x + w, h, z - d);
  g.beginPath();
  g.rect(a, t, b - a, e.h);
  g.clip();
}

/** Her home from outside, in two halves so that she can walk in. `open` swings its door. */
export function drawHome(g: Ctx, e: Eye, kind: string, x: number, z: number, front: boolean, open: number, food: boolean) {
  const [sx, sy, k] = see(e, x, 0, z);
  if (kind === "dog" || kind === "cat") {
    if (!front) {
      shadow(g, e, x, z, 78, 40, 0.45);
      g.fillStyle = kind === "dog" ? "#5d4632" : "#7b5a72";
      g.beginPath();
      g.ellipse(sx, sy - 12 * k, 72 * k, 30 * k, 0, 0, 7);
      g.fill();
      g.fillStyle = kind === "dog" ? "#d8c3a0" : "#e6cfd8";
      g.beginPath();
      g.ellipse(sx, sy - 6 * k, 58 * k, 20 * k, 0, 0, 7);
      g.fill();
    } else {
      const f = g.createLinearGradient(0, sy - 8 * k, 0, sy + 22 * k);
      f.addColorStop(0, kind === "dog" ? "#86684a" : "#9d7892");
      f.addColorStop(1, kind === "dog" ? "#5d4632" : "#6b4d63");
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(sx - 72 * k, sy - 12 * k);
      g.quadraticCurveTo(sx - 70 * k, sy + 24 * k, sx, sy + 22 * k);
      g.quadraticCurveTo(sx + 70 * k, sy + 24 * k, sx + 72 * k, sy - 12 * k);
      g.quadraticCurveTo(sx + 52 * k, sy + 8 * k, sx, sy + 8 * k);
      g.quadraticCurveTo(sx - 52 * k, sy + 8 * k, sx - 72 * k, sy - 12 * k);
      g.fill();
      if (food) drawThing(g, "bone", sx + 30 * k, sy + 2 * k, 0.6 * k);
    }
    return;
  }
  const { bird, up, w, h, d } = houseOf(kind);
  if (!front) {
    shadow(g, e, x, z, w * 1.3, d * 1.4, 0.45);
    if (bird) block(g, e, x - w - 6, x + w + 6, 0, up, z - d - 4, z + d + 4, WOOD);
    // Back wall, floor.
    poly(g, e, [[x - w, up, z + d], [x + w, up, z + d], [x + w, up + h, z + d], [x - w, up + h, z + d]], bird ? "rgba(255,255,255,.28)" : "#5f4226");
    poly(g, e, [[x - w, up + 1, z - d], [x + w, up + 1, z - d], [x + w, up + 1, z + d], [x - w, up + 1, z + d]], bird ? "#d7d2c4" : kind === "tortoise" ? "#8a6a44" : "#e0c177");
    if (!bird) {
      poly(g, e, [[x - w, 0, z - d], [x - w, h, z - d], [x - w, h, z + d], [x - w, 0, z + d]], "#74522f");
      poly(g, e, [[x + w, 0, z - d], [x + w, h, z - d], [x + w, h, z + d], [x + w, 0, z + d]], "#74522f");
    } else {
      const [px, py, pk] = see(e, x, up + h * 0.4, z);
      g.strokeStyle = "#9a6b3c";
      g.lineWidth = 5 * pk;
      g.beginPath();
      g.moveTo(px - w * pk, py);
      g.lineTo(px + w * pk, py);
      g.stroke();
    }
    if (food) {
      const [fx, fy, fk] = see(e, x + w * 0.5, up + 2, z - d * 0.4);
      g.fillStyle = "#4b8f9b";
      g.beginPath();
      g.ellipse(fx, fy, 15 * fk, 6 * fk, 0, 0, 7);
      g.fill();
      g.fillStyle = "#e3c069";
      g.beginPath();
      g.ellipse(fx, fy - 3 * fk, 12 * fk, 5 * fk, 0, 0, 7);
      g.fill();
    }
    return;
  }
  if (bird) {
    // Bars, with the door in the middle.
    g.lineWidth = 1.7 * k;
    g.strokeStyle = "rgba(235,238,240,.95)";
    const door = w * 0.42;
    g.beginPath();
    for (let i = -w; i <= w + 0.1; i += w / 7) {
      const [a, b] = see(e, x + i, up, z - d);
      const [, c] = see(e, x + i, up + h, z - d);
      const [, m] = see(e, x + i, up + h * 0.66, z - d);
      if (Math.abs(i) < door && open > 0.3) {
        g.moveTo(a, m);
        g.lineTo(a, c);
      } else {
        g.moveTo(a, b);
        g.lineTo(a, c);
      }
    }
    g.stroke();
    if (open > 0.3) {
      const [a, b] = see(e, x - door, up, z - d), [c, m] = see(e, x - door, up + h * 0.66, z - d);
      const out = door * 1.5 * k;
      g.strokeStyle = "#f4f6f7";
      g.lineWidth = 2.4 * k;
      g.strokeRect(c - out, m + 4 * k, out, b - m - 4 * k);
      g.beginPath();
      for (let i = 1; i < 4; i++) {
        g.moveTo(a - (out * i) / 4, m + 4 * k);
        g.lineTo(a - (out * i) / 4, b);
      }
      g.stroke();
    }
    const [l, top] = see(e, x - w, up + h, z - d), [rr] = see(e, x + w, up + h, z - d);
    const [, low] = see(e, x, up, z - d);
    g.strokeStyle = "#d3a64a";
    g.lineWidth = 4 * k;
    g.strokeRect(l, top, rr - l, low - top);
    // The roof.
    const [bl, bt] = see(e, x - w, up + h, z + d), [br] = see(e, x + w, up + h, z + d);
    g.fillStyle = "rgba(240,242,244,.35)";
    g.beginPath();
    g.moveTo(l, top);
    g.lineTo(rr, top);
    g.lineTo(br, bt);
    g.lineTo(bl, bt);
    g.closePath();
    g.fill();
    g.lineWidth = 2 * k;
    g.stroke();
    return;
  }
  const hw = kind === "pony" ? w * 0.62 : w * 0.5, hh = h * (kind === "pony" ? 0.88 : 0.78);
  // The front wall, with a doorway in it.
  poly(g, e, [[x - w, 0, z - d], [x - hw, 0, z - d], [x - hw, hh, z - d], [x + hw, hh, z - d], [x + hw, 0, z - d], [x + w, 0, z - d], [x + w, h, z - d], [x - w, h, z - d]], kind === "tortoise" ? "#a97a48" : kind === "pony" ? "#8d5f3a" : "#c08d56");
  g.strokeStyle = "rgba(70,40,15,.35)";
  g.lineWidth = 1.2;
  g.stroke();
  for (let y = 14; y < h; y += kind === "pony" ? 18 : 12) {
    for (const [a, b] of (y < hh ? [[-w, -hw], [hw, w]] : [[-w, w]]) as [number, number][]) {
      const [p, q] = see(e, x + a, y, z - d), [r2] = see(e, x + b, y, z - d);
      g.beginPath();
      g.moveTo(p, q);
      g.lineTo(r2, q);
      g.stroke();
    }
  }
  // A roof that hangs over a little.
  const o = kind === "pony" ? 12 : 7;
  poly(g, e, [[x - w - o, h, z - d - o], [x + w + o, h, z - d - o], [x + w + o, h + 9, z + d], [x - w - o, h + 9, z + d]], kind === "pony" ? "#5c6b70" : "#6d8a5e");
  block(g, e, x - w - o, x + w + o, h - 5, h, z - d - o, z - d - o + 1, { front: kind === "pony" ? "#465357" : "#54704a", top: "#6d8a5e", side: "#465" });
  // Its door, folded back when open.
  const dx = hw * 2 * (open > 0.3 ? 0.62 : 1), x0 = open > 0.3 ? x + hw : x - hw;
  poly(g, e, [[x0, 2, z - d - 1], [x0 + dx, 2, z - d - 1], [x0 + dx, hh * (kind === "pony" ? 0.4 : 1), z - d - 1], [x0, hh * (kind === "pony" ? 0.4 : 1), z - d - 1]], "#d9ab74");
  g.stroke();
}

/** Somewhere to hide. The doorway is a path to look through. */
export function drawDen(g: Ctx, e: Eye, kind: string, x: number, z: number, size: number, inside: boolean, pet: () => void) {
  const [sx, sy, k0] = see(e, x, 0, z);
  const k = k0 * size;
  shadow(g, e, x, z, 62 * size, 34 * size, 0.42);
  const box = kind === "cat" || kind === "rabbit" || kind === "guinea";
  const w = 54 * k, h = 78 * k;
  g.save();
  if (box) {
    // A box on its side with a hole cut in it.
    const [bx, by] = see(e, x + 50 * size, 78 * size, z + 50 * size);
    g.fillStyle = "#d9b487";
    g.beginPath();
    g.moveTo(sx - w, sy - h);
    g.lineTo(sx + w, sy - h);
    g.lineTo(bx, by);
    g.lineTo(bx - 2 * w * 0.86, by);
    g.closePath();
    g.fill();
    const f = g.createLinearGradient(0, sy - h, 0, sy);
    f.addColorStop(0, "#cfa473");
    f.addColorStop(1, "#a87c4c");
    g.fillStyle = f;
    g.fillRect(sx - w, sy - h, w * 2, h);
  } else {
    const f = g.createLinearGradient(0, sy - h, 0, sy);
    f.addColorStop(0, "#a27a4c");
    f.addColorStop(1, "#6f4d2a");
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(sx - w, sy);
    g.quadraticCurveTo(sx - w, sy - h, sx, sy - h);
    g.quadraticCurveTo(sx + w, sy - h, sx + w, sy);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(50,30,10,.3)";
    g.lineWidth = 1.4;
    for (const u of [0.88, 0.76]) {
      g.beginPath();
      g.moveTo(sx - w * u, sy);
      g.quadraticCurveTo(sx - w * u, sy - h * u, sx, sy - h * u);
      g.quadraticCurveTo(sx + w * u, sy - h * u, sx + w * u, sy);
      g.stroke();
    }
  }
  g.beginPath();
  g.moveTo(sx - w * 0.66, sy);
  g.lineTo(sx - w * 0.66, sy - h * 0.36);
  g.quadraticCurveTo(sx - w * 0.62, sy - h * 0.74, sx, sy - h * 0.74);
  g.quadraticCurveTo(sx + w * 0.62, sy - h * 0.74, sx + w * 0.66, sy - h * 0.36);
  g.lineTo(sx + w * 0.66, sy);
  g.closePath();
  g.fillStyle = "#2a1c10";
  g.fill();
  if (inside) {
    g.clip();
    pet();
    g.fillStyle = "rgba(20,10,4,.34)";
    g.fillRect(sx - w, sy - h, w * 2, h + 4);
  }
  g.restore();
}

/** A bird's stand: `y` is how high the perch is. */
export function drawStand(g: Ctx, e: Eye, x: number, y: number, z: number) {
  shadow(g, e, x, z, 40, 20, 0.4);
  const [a, b, k] = see(e, x, 0, z), [, c] = see(e, x, y, z);
  g.fillStyle = "#8a6238";
  g.beginPath();
  g.ellipse(a, b, 30 * k, 8 * k, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#a97b49";
  g.lineWidth = 7 * k;
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(a, c);
  g.stroke();
  g.lineWidth = 8 * k;
  g.strokeStyle = "#7e5630";
  g.beginPath();
  g.moveTo(a - 52 * k, c + 4 * k);
  g.quadraticCurveTo(a, c - 1 * k, a + 52 * k, c + 4 * k);
  g.stroke();
}

/** Something that isn't safe. */
export function drawRisk(g: Ctx, e: Eye, id: string, x: number, z: number, t: number) {
  const [sx, sy, k] = see(e, x, 0, z);
  if (id === "cable") {
    g.strokeStyle = "rgba(20,12,6,.3)";
    g.lineWidth = 5 * k;
    const line = (dy: number) => {
      g.beginPath();
      g.moveTo(sx - 60 * k, sy - 8 * k + dy);
      g.bezierCurveTo(sx - 20 * k, sy - 26 * k + dy, sx - 8 * k, sy + 20 * k + dy, sx + 24 * k, sy + dy);
      g.quadraticCurveTo(sx + 44 * k, sy - 12 * k + dy, sx + 60 * k, sy - 2 * k + dy);
      g.stroke();
    };
    line(3);
    g.strokeStyle = "#2f3438";
    g.lineWidth = 4 * k;
    line(0);
    g.fillStyle = "#2f3438";
    g.fillRect(sx + 54 * k, sy - 9 * k, 16 * k, 13 * k);
    if (Math.sin(t * 9) > 0.4) {
      g.fillStyle = "#ffd23e";
      g.beginPath();
      g.arc(sx + 74 * k, sy - 3 * k, 4 * k, 0, 7);
      g.fill();
    }
    return;
  }
  shadow(g, e, x, z, 36, 18, 0.36);
  if (id === "mower") {
    g.fillStyle = "#d1483b";
    g.beginPath();
    g.roundRect(sx - 32 * k, sy - 30 * k, 60 * k, 22 * k, 8 * k);
    g.fill();
    g.fillStyle = "#33393d";
    g.fillRect(sx - 14 * k, sy - 42 * k, 26 * k, 14 * k);
    for (const d of [-24, 20]) {
      g.beginPath();
      g.arc(sx + d * k, sy - 8 * k, 9 * k, 0, 7);
      g.fill();
    }
    g.strokeStyle = "#565f64";
    g.lineWidth = 4 * k;
    g.beginPath();
    g.moveTo(sx + 22 * k, sy - 24 * k);
    g.lineTo(sx + 62 * k, sy - 84 * k);
    g.stroke();
    return;
  }
  if (id === "trash") {
    // A plastic bag with its two handles, and an empty can.
    g.save();
    g.translate(sx, sy);
    g.scale(k, k);
    g.fillStyle = "#eef3f6";
    g.strokeStyle = "#8fa3ae";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-25, 0);
    g.quadraticCurveTo(-30, -20, -22, -34);
    g.lineTo(-20, -54);
    g.quadraticCurveTo(-15, -60, -11, -53);
    g.lineTo(-9, -37);
    g.quadraticCurveTo(0, -31, 8, -37);
    g.lineTo(11, -52);
    g.quadraticCurveTo(16, -59, 20, -52);
    g.lineTo(21, -33);
    g.quadraticCurveTo(29, -18, 24, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#e0564a";
    g.beginPath();
    g.arc(0, -17, 9, 0, 7);
    g.fill();
    g.beginPath();
    for (const [a, b, c, d] of [[-20, -30, -14, -6], [19, -28, 14, -5], [-8, -33, -10, -26]] as const) {
      g.moveTo(a, b);
      g.lineTo(c, d);
    }
    g.stroke();
    g.translate(43, -8);
    g.rotate(1.35);
    g.fillStyle = "#3f86c6";
    g.fillRect(-8, -13, 16, 26);
    g.fillStyle = "#dfe5e8";
    for (const y of [-14, 13]) {
      g.beginPath();
      g.ellipse(0, y, 8, 3, 0, 0, 7);
      g.fill();
      g.stroke();
    }
    g.restore();
    return;
  }
  if (id === "choc") {
    // Left out on a low table.
    block(g, e, x - 40, x + 40, 26, 32, z - 22, z + 22, WOOD);
    for (const d of [-36, 30]) block(g, e, x + d, x + d + 6, 0, 26, z - 20, z - 14, WOOD);
    const [cx, cy, ck] = see(e, x, 32, z);
    g.save();
    g.translate(cx, cy);
    g.scale(ck, ck * 0.6);
    g.fillStyle = "#4e2a19";
    g.fillRect(-22, -14, 44, 28);
    g.fillStyle = "#7a4830";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(-20 + i * 10.6, -12 + j * 13, 8.8, 11);
    g.fillStyle = "#d9473a";
    g.fillRect(6, -15, 18, 30);
    g.restore();
    return;
  }
  if (id === "lily" || id === "plant") {
    g.fillStyle = id === "lily" ? "#6ab0bb" : "#b9653f";
    g.beginPath();
    g.moveTo(sx - 17 * k, sy - 30 * k);
    g.lineTo(sx + 17 * k, sy - 30 * k);
    g.lineTo(sx + 12 * k, sy);
    g.lineTo(sx - 12 * k, sy);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.3, L = (54 + (i % 3) * 12) * k;
      const X = sx + Math.cos(a) * L, Y = sy - 30 * k + Math.sin(a) * L;
      g.strokeStyle = i % 2 ? "#3f7d3a" : "#5c9b4a";
      g.lineWidth = (id === "lily" ? 3 : 9) * k;
      g.beginPath();
      g.moveTo(sx, sy - 30 * k);
      g.quadraticCurveTo(sx + Math.cos(a) * L * 0.3, sy - 30 * k + Math.sin(a) * L * 0.8, X, Y);
      g.stroke();
      if (id === "lily" && i % 3 === 1) {
        g.fillStyle = "#fff6f2";
        for (let j = 0; j < 6; j++) {
          g.beginPath();
          g.ellipse(X + Math.cos(j * 1.05) * 8 * k, Y + Math.sin(j * 1.05) * 8 * k, 9 * k, 3.6 * k, j * 1.05, 0, 7);
          g.fill();
        }
        g.fillStyle = "#e39a2e";
        g.beginPath();
        g.arc(X, Y, 3 * k, 0, 7);
        g.fill();
      }
    }
    return;
  }
  // Wild flowers that are poison.
  for (const d of [-16, 0, 15]) drawThing(g, id, sx + d * k, sy - (24 + (d ? 0 : 8)) * k, 1.35 * k, d * 0.008);
}
