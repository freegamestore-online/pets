/** The little games. Each has its own screen, or runs in her home when `scene` is set. */
import { type Ctx, type Pose, POSE, rng } from "./art";
import type { Kind } from "./species";
import { drawThing } from "./things";
import { drawRingBack, drawRingFront, drawWheel } from "./homes";

export type Sound = "chirp" | "tap" | "good" | "bad" | "flap" | "wipe" | "crunch" | "splash" | "click" | "pop" | "warble";
export interface Env {
  kind: Kind;
  size: number; // how big she is in her home
  pet: (g: Ctx, q: Pose, size: number) => void; // feet, or middle for a fish, at 0,0
  sfx: (s: Sound) => void;
  note?: (i: number) => void; // one of four, low to high
  rnd: () => number;
  toys: string[];
}
export interface Play {
  got: number;
  over: boolean;
  left?: number; // seconds
  lives?: number;
  scene?: boolean;
  size?: number; // scale for her while she plays in her home
  press(x: number, y: number): void;
  drag(x: number, y: number): void;
  lift(): void;
  step(dt: number): void;
  draw?(g: Ctx, w: number, h: number, t: number): void;
  back?(g: Ctx, t: number): void;
  front?(g: Ctx, t: number): void;
  pose?(q: Pose, t: number): void;
}

export const ell = (g: Ctx, x: number, y: number, rx: number, ry: number, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, 7);
  g.fill();
};
export const box = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
export const fade = (g: Ctx, y0: number, y1: number, a: string, b: string) => {
  const l = g.createLinearGradient(0, y0, 0, y1);
  l.addColorStop(0, a);
  l.addColorStop(1, b);
  return l;
};
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A short line over the game until she starts. */
export function hint(g: Ctx, text: string, x: number, y: number) {
  g.font = "700 17px Manrope, sans-serif";
  let w = g.measureText(text).width + 34;
  // Long words get smaller, so that they fit on the narrowest screen.
  if (w > 336) {
    g.font = `700 ${Math.floor((17 * 302) / (w - 34))}px Manrope, sans-serif`;
    w = g.measureText(text).width + 34;
  }
  g.fillStyle = "rgba(38,30,24,.84)";
  box(g, x - w / 2, y - 20, w, 40, 20);
  g.fillStyle = "#fffaf0";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y + 1);
  g.textAlign = "start";
  g.textBaseline = "alphabetic";
}

export function sky(g: Ctx, W: number, top: number, low: number, x: number) {
  g.fillStyle = fade(g, top, low, "#7fc0ea", "#e2f2f6");
  g.fillRect(0, top, W, low - top);
  g.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 5; i++) {
    const cx = ((((i * 190 - x * 0.08) % (W + 260)) + W + 260) % (W + 260)) - 120;
    const cy = top + 26 + ((i * 47) % 70);
    ell(g, cx, cy, 34, 13);
    ell(g, cx - 14, cy - 8, 16, 12);
    ell(g, cx + 11, cy - 11, 20, 15);
  }
}
export function hills(g: Ctx, W: number, y: number, low: number, x: number, amp: number, col: string) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, low);
  for (let i = 0; i <= W + 14; i += 14) g.lineTo(i, y - Math.sin((i + x) * 0.011) * amp - Math.sin((i + x) * 0.023 + 1) * amp * 0.4);
  g.lineTo(W + 14, low);
  g.fill();
}
export function tree(g: Ctx, x: number, y: number, s: number, seed: number) {
  g.fillStyle = "#7d5a3b";
  g.fillRect(x - 4 * s, y - 34 * s, 8 * s, 36 * s);
  const r = rng(seed);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ["#3f7d43", "#4c9150", "#5ba35a"][i % 3]!;
    ell(g, x + (r() - 0.5) * 34 * s, y - 50 * s - r() * 26 * s, (17 + r() * 8) * s, (15 + r() * 7) * s);
  }
}

/* ---------- jumping: a walk, the shelves, a hop course ---------- */

interface Block {
  x: number;
  w: number;
  h: number; // height, or the top of a shelf
  seed: number;
}
const G0 = 250; // ground
const PX = 92;

export class Runner implements Play {
  got = 0;
  over = false;
  y = G0;
  vy = 0;
  x = 0;
  private hold = false;
  private started = false;
  private air = 0;
  private flown = 0;
  private legs = 0;
  private fall = 0;
  private things: Block[] = [];
  private treats: { x: number; y: number; taken: boolean }[] = [];
  private next = 460;
  private n = 0;
  private cat: boolean;
  private want = 0; // a tap just before she lands still counts
  private grace = 0;

  constructor(private e: Env) {
    this.cat = e.kind === "cat";
    if (this.cat) {
      this.things.push({ x: -60, w: 560, h: G0, seed: 1 });
      this.next = 500;
    }
  }
  get speed() {
    return Math.min(265, 158 + this.n * 3.4);
  }
  press() {
    if (this.over) return;
    if (!this.started) {
      this.started = true;
      return;
    }
    this.hold = true;
    this.want = 0.12;
  }
  drag() {}
  lift() {
    this.hold = false;
  }
  private floor(): number {
    if (!this.cat) return G0;
    const px = this.x + PX;
    for (const b of this.things) if (px + 12 > b.x && px - 14 < b.x + b.w && this.y <= b.h + 14) return b.h;
    return 9999;
  }
  step(dt: number) {
    if (!this.started) {
      this.legs += dt * 3;
      return;
    }
    if (this.over) {
      this.fall += dt;
      this.vy += 1300 * dt;
      this.y = Math.min(this.cat ? 900 : G0, this.y + this.vy * dt);
      return;
    }
    this.x += this.speed * dt;
    this.legs += dt * this.speed * 0.085;
    this.want -= dt;
    this.grace -= dt;
    if (this.air === 0) this.grace = 0.09;
    if (this.want > 0 && this.grace > 0) {
      this.want = 0;
      this.grace = 0;
      this.air = 1;
      this.flown = 0;
      this.vy = -455;
      this.e.sfx("flap");
    }
    const f = this.floor();
    if (this.air || this.y < f - 1) {
      this.air = 1;
      this.flown += dt;
      this.vy += (this.hold && this.vy < 0 && this.flown < 0.34 ? 780 : 1650) * dt;
      this.y += this.vy * dt;
      if (this.vy > 0 && this.y >= f) {
        this.y = f;
        this.vy = 0;
        this.air = 0;
        this.e.sfx("tap");
      }
      if (this.y > G0 + 150) this.crash(0);
    }
    this.lay();
    const px = this.x + PX;
    for (const s of this.treats) {
      if (!s.taken && Math.hypot(s.x - px - 10, s.y - (this.y - 28)) < 34) {
        s.taken = true;
        this.got += 1;
        this.e.sfx("crunch");
      }
    }
    if (!this.cat) for (const b of this.things) if (px + 17 > b.x && px - 15 < b.x + b.w && this.y > G0 - b.h + 7) this.crash(-190);
    this.things = this.things.filter((b) => b.x + b.w > this.x - 80);
    this.treats = this.treats.filter((b) => b.x > this.x - 40);
  }
  private crash(v: number) {
    if (this.over) return;
    this.over = true;
    this.vy = v;
  }
  private lay() {
    const r = this.e.rnd;
    while (this.next < this.x + 1500) {
      this.n += 1;
      const v = Math.min(265, 158 + this.n * 3.4);
      if (this.cat) {
        const gap = v * (0.3 + r() * 0.24);
        const last = this.things[this.things.length - 1]!.h;
        const h = clamp(last + (r() - 0.5) * 84, G0 - 74, G0 + 26);
        const w = 150 + r() * 170 + v * 0.35;
        const x = this.next + gap;
        this.treats.push({ x: this.next + gap / 2, y: Math.min(last, h) - 86, taken: false });
        if (w > 230) this.treats.push({ x: x + w * 0.6, y: h - 26, taken: false });
        this.things.push({ x, w, h, seed: Math.floor(r() * 9999) });
        this.next = x + w;
      } else {
        const big = this.n > 3 && r() > 0.55;
        const h = big ? 44 + r() * 14 : 24 + r() * 12;
        const w = this.e.kind === "dog" ? (big ? 48 : 30 + r() * 14) : 18;
        this.things.push({ x: this.next, w, h, seed: Math.floor(r() * 9999) });
        this.treats.push({ x: this.next + w / 2, y: G0 - h - 60, taken: false });
        const room = v * (1.05 + r() * 0.75);
        if (r() > 0.4) this.treats.push({ x: this.next + w + room * 0.55, y: G0 - 24, taken: false });
        this.next += w + room;
      }
    }
  }
  draw(g: Ctx, w: number, h: number, t: number) {
    const s = Math.min(h / 330, w / 330);
    const W = w / s;
    const spare = h / s - 330;
    const k = this.e.kind;
    g.save();
    g.scale(s, s);
    g.translate(0, spare * 0.55);
    const top = -spare * 0.55;
    const low = 330 + spare * 0.45;
    if (k === "cat") this.kitchen(g, W, top, low);
    else this.outside(g, W, top, low, k === "rabbit");
    for (const b of this.things) {
      const x = b.x - this.x;
      if (x > W + 20) continue;
      if (k === "cat") this.shelf(g, x, b);
      else if (k === "dog") this.log(g, x, b);
      else this.fence(g, x, b);
    }
    const bite = k === "dog" ? "bone" : k === "cat" ? "tuna" : "carrot";
    for (const b of this.treats) if (!b.taken && b.x - this.x < W + 20) drawThing(g, bite, b.x - this.x, b.y + Math.sin(t * 3 + b.x) * 3, 0.72);
    const air = this.air > 0;
    const q: Pose = { ...POSE, run: this.started && !this.over ? 1 : 0, step: air ? 0.6 : this.legs * 1.6 };
    if (air) q.lean = clamp(this.vy / 700, -0.5, 0.5);
    if (k === "rabbit" && !air && this.started && !this.over) q.y = -Math.abs(Math.sin(this.legs)) * 14;
    if (this.over) {
      q.lie = this.cat ? 0 : 1;
      q.eye = 0.3;
      q.lean = this.cat ? this.fall * 2 : 0;
      q.run = 0;
    } else if (k === "dog") q.beak = 0.5;
    // Her shadow stays on whatever is below her.
    const size = k === "dog" ? 0.43 : k === "cat" ? 0.47 : k === "pony" ? 0.45 : 0.5;
    const f = Math.min(this.floor(), this.y + 400);
    q.y += (this.y - f) / size;
    g.save();
    g.translate(PX, f);
    this.e.pet(g, q, size);
    g.restore();
    if (!this.started) hint(g, "Tap to start, then tap to jump", W / 2, 296);
    g.restore();
  }
  private outside(g: Ctx, W: number, top: number, low: number, garden: boolean) {
    const x = this.x;
    sky(g, W, top, G0 - 40, x);
    hills(g, W, G0 - 76, G0, x * 0.15, 20, "#a9cf9b");
    hills(g, W, G0 - 48, G0, x * 0.3, 11, "#84b973");
    for (let i = Math.floor((x * 0.5) / 150) - 1; i < (x * 0.5 + W) / 150 + 1; i++) {
      const tx = i * 150 - x * 0.5 + ((i * 71) % 60);
      if (!garden) tree(g, tx, G0 - 6, 1.15, i * 13 + 5);
      else {
        // Runner beans on canes, and a clipped hedge.
        g.fillStyle = "#4f8f4c";
        box(g, tx - 80, G0 - 52, 128, 56, 16);
        g.fillStyle = "#63a65b";
        for (let j = 0; j < 9; j++) ell(g, tx - 70 + j * 13, G0 - 46 + ((j * 7) % 9), 9, 7);
        for (let j = 0; j < 4; j++) {
          g.fillStyle = ["#f2a7bd", "#fff", "#f7d25e"][(i + j + 99) % 3]!;
          ell(g, tx - 62 + j * 31, G0 - 28 + ((j * 11) % 14), 4.5, 4.5);
        }
      }
    }
    g.fillStyle = fade(g, G0 - 6, low, "#7dbb5c", "#4d8f43");
    g.fillRect(0, G0 - 6, W, low - G0 + 8);
    if (!garden) {
      g.fillStyle = "#dcc294";
      g.fillRect(0, G0 + 3, W, 30);
      g.fillStyle = "#c9ab78";
      g.fillRect(0, G0 + 30, W, 4);
    }
    g.strokeStyle = "rgba(45,95,40,.55)";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < W / 17 + 2; i++) {
      const bx = i * 17 - (x % 17);
      const by = garden ? G0 + 8 + ((i * 29) % 60) : G0 + 46 + ((i * 29) % 40);
      g.moveTo(bx, by);
      g.lineTo(bx - 2, by - 7);
      g.moveTo(bx, by);
      g.lineTo(bx + 4, by - 6);
    }
    g.stroke();
  }
  private kitchen(g: Ctx, W: number, top: number, low: number) {
    g.fillStyle = "#e9dfcb";
    g.fillRect(0, top, W, low - top);
    const off = (this.x * 0.45) % 50;
    g.strokeStyle = "#d6c8ae";
    g.lineWidth = 2;
    for (let row = Math.floor(top / 25); row < low / 25; row++) {
      g.beginPath();
      g.moveTo(0, row * 25);
      g.lineTo(W, row * 25);
      for (let x = -off + Math.abs(row % 2) * 25; x < W + 50; x += 50) {
        g.moveTo(x, row * 25);
        g.lineTo(x, row * 25 + 25);
      }
      g.stroke();
    }
    for (let i = Math.floor((this.x * 0.45) / 340) - 1; i < (this.x * 0.45 + W) / 340 + 1; i++) {
      const x = i * 340 + 210 - this.x * 0.45;
      g.fillStyle = "#fbf8f1";
      g.fillRect(x, 20, 122, 128);
      g.fillStyle = "#a9d5ec";
      g.fillRect(x + 8, 28, 49, 112);
      g.fillRect(x + 65, 28, 49, 112);
      g.fillStyle = "#8fbf82";
      g.fillRect(x + 8, 104, 49, 36);
      g.fillRect(x + 65, 98, 49, 42);
    }
  }
  private shelf(g: Ctx, x: number, b: Block) {
    g.fillStyle = "rgba(60,35,15,.2)";
    g.fillRect(x + 6, b.h + 12, b.w - 4, 10);
    g.fillStyle = "#c08a4e";
    g.fillRect(x, b.h, b.w, 13);
    g.fillStyle = "#e0b275";
    g.fillRect(x, b.h, b.w, 3.5);
    g.fillStyle = "#8a5f38";
    for (const bx of [x + 22, x + b.w - 34]) {
      g.beginPath();
      g.moveTo(bx, b.h + 13);
      g.lineTo(bx + 12, b.h + 13);
      g.lineTo(bx + 12, b.h + 18);
      g.quadraticCurveTo(bx + 5, b.h + 26, bx, b.h + 44);
      g.fill();
    }
    // Mugs hang underneath.
    const r = rng(b.seed);
    for (let m = 60; m < b.w - 60; m += 34) {
      const c = ["#c8553d", "#4b78a8", "#e0a44e", "#5c8d62"][Math.floor(r() * 4)]!;
      g.strokeStyle = c;
      g.lineWidth = 3.4;
      g.beginPath();
      g.arc(x + m + 10, b.h + 34, 5.5, 0, 7);
      g.stroke();
      g.strokeStyle = "#8a5f38";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + m, b.h + 12);
      g.lineTo(x + m, b.h + 26);
      g.stroke();
      g.fillStyle = c;
      box(g, x + m - 9, b.h + 25, 18, 18, 4);
    }
  }
  private log(g: Ctx, x: number, b: Block) {
    g.fillStyle = "rgba(40,30,10,.22)";
    ell(g, x + b.w / 2, G0 + 5, b.w * 0.75, 6);
    const n = b.h > 40 ? 2 : 1;
    const r = b.h / n / 2;
    for (let i = 0; i < n; i++) {
      const y = G0 - r - i * r * 1.9;
      g.fillStyle = "#7b5434";
      box(g, x - 3, y - r, b.w + 6, r * 2, r * 0.8);
      g.fillStyle = "rgba(255,225,170,.22)";
      box(g, x + 3, y - r + 2, b.w - 8, 4, 2);
      g.fillStyle = "#dcb27a";
      ell(g, x + b.w, y, r * 0.55, r * 0.95);
      g.strokeStyle = "#b58650";
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(x + b.w, y, r * 0.3, r * 0.52, 0, 0, 7);
      g.stroke();
    }
  }
  private fence(g: Ctx, x: number, b: Block) {
    g.fillStyle = "rgba(40,60,20,.25)";
    ell(g, x + b.w / 2, G0 + 4, 24, 5);
    for (const [dx, c] of [[-6, "#d8dee2"], [b.w, "#ffffff"]] as const) {
      g.fillStyle = c;
      box(g, x + dx, G0 - b.h - 9, 8, b.h + 12, 3);
    }
    const n = Math.max(2, Math.round(b.h / 12));
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#e2574c";
      box(g, x - 4, G0 - b.h + i * (b.h / n), b.w + 8, 6.5, 3);
    }
  }
}

/* ---------- fetch in the park ---------- */

export class Fetch implements Play {
  got = 0;
  over = false;
  left = 45;
  private started = false;
  private W = 340;
  private H = 420;
  private s = 1;
  private dog = { x: 170, y: 320, dir: 1 };
  private ball: { x: number; y: number; z: number; from: { x: number; y: number }; to: { x: number; y: number }; t: number; len: number; held: boolean; flying: boolean } | null = null;
  private step_ = 0;
  private cheer = 0;
  private disc: boolean;
  private pops: { x: number; y: number; n: number; t: number }[] = [];

  constructor(private e: Env) {
    this.disc = e.toys.includes("frisbee");
  }
  private get rim() {
    return this.H * 0.42;
  }
  private get home() {
    return this.H - 74;
  }
  private far(y: number) {
    return 0.24 + 0.36 * clamp((y - this.rim) / (this.home - this.rim), 0, 1.2);
  }
  press(px: number, py: number) {
    if (this.over || this.ball) return;
    this.started = true;
    const x = clamp(px / this.s, 34, this.W - 34);
    const y = clamp(py / this.s, this.rim + 8, this.home - 40);
    const from = { x: this.W / 2, y: this.H - 10 };
    this.ball = { x: from.x, y: from.y, z: 0, from, to: { x, y }, t: 0, len: 0.75 + (this.home - y) / 420, held: false, flying: true };
    this.e.sfx("flap");
    this.e.sfx("chirp");
  }
  drag() {}
  lift() {}
  step(dt: number) {
    if (!this.started || this.over) return;
    this.left = Math.max(0, this.left - dt);
    this.cheer -= dt;
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    if (this.left <= 0) {
      this.over = true;
      return;
    }
    const b = this.ball;
    if (!b) return;
    if (b.flying) {
      b.t += dt;
      const k = Math.min(1, b.t / b.len);
      b.x = b.from.x + (b.to.x - b.from.x) * k;
      b.y = b.from.y + (b.to.y - b.from.y) * k;
      b.z = Math.sin(k * Math.PI) * 120 * (1.2 - k * 0.5);
      if (k >= 1) {
        const bounce = b.t - b.len;
        b.z = this.disc ? 0 : Math.abs(Math.sin(bounce * 7)) * 26 * Math.max(0, 1 - bounce * 1.2);
        if (bounce > 0.9) b.flying = false;
        if (bounce - dt < 0) this.e.sfx("tap");
      }
    }
    const to = b.held ? { x: this.W / 2, y: this.home } : b.to;
    const d = this.dog;
    const dx = to.x - d.x;
    const dy = (to.y - d.y) * 1.7;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      if (b.held) {
        // Longer throws are worth more.
        const n = b.to.y < this.rim + (this.home - this.rim) * 0.28 ? 3 : b.to.y < this.rim + (this.home - this.rim) * 0.6 ? 2 : 1;
        this.got += n;
        this.pops.push({ x: d.x, y: d.y - 90, n, t: 0 });
        this.ball = null;
        this.cheer = 0.8;
        this.e.sfx("good");
      } else if (b.t >= b.len * 0.94 && b.z < 34) {
        b.held = true;
        this.e.sfx("crunch");
      }
      return;
    }
    const v = b.held ? 250 : 285;
    if (Math.abs(dx) > 4) d.dir = Math.sign(dx);
    d.x += (dx / dist) * v * dt;
    d.y += ((dy / dist) * v * dt) / 1.7;
    this.step_ += dt * 21;
  }
  draw(g: Ctx, w: number, h: number, t: number) {
    const s = Math.min(w / 320, h / 330);
    this.s = s;
    const fresh = this.W !== w / s || this.H !== h / s;
    this.W = w / s;
    this.H = h / s;
    if (fresh && !this.ball) this.dog = { x: this.W / 2, y: this.home, dir: 1 };
    const { W, H, rim: back } = this;
    g.save();
    g.scale(s, s);
    sky(g, W, 0, back, t * 40);
    hills(g, W, back - 40, back + 4, 60, 16, "#a9cf9b");
    hills(g, W, back - 18, back + 4, 300, 9, "#84b973");
    for (let i = 0; i < W / 74; i++) tree(g, 20 + i * 78 + ((i * 37) % 22), back + 4, 0.95 + ((i * 7) % 4) * 0.12, i * 31 + 3);
    g.fillStyle = fade(g, back, H, "#8ec76a", "#4f9544");
    g.fillRect(0, back, W, H - back);
    for (let i = 0; i < 6; i++) {
      const a = back + (H - back) * (i / 6) ** 1.6;
      const b = back + (H - back) * ((i + 0.5) / 6) ** 1.6;
      g.fillStyle = "rgba(255,255,220,.09)";
      g.fillRect(0, a, W, b - a);
    }
    const r = rng(12);
    for (let i = 0; i < 46; i++) {
      const y = back + 10 + r() ** 1.4 * (H - back - 16);
      const k = this.far(y) * 2;
      g.fillStyle = ["#fff", "#f7d25e", "#f2a7bd"][i % 3]!;
      ell(g, r() * W, y, 2.6 * k, 2.2 * k);
    }
    const b = this.ball;
    const d = this.dog;
    const running = !!b && !this.over;
    const q: Pose = { ...POSE, face: d.dir, run: running ? 1.1 : 0, step: this.step_, tail: Math.sin(t * 16) * 0.45, beak: b?.held ? 0.15 : 0.5, eye: 1 };
    if (running && !b.held) q.lean = 0.12;
    if (!running && this.cheer > 0) q.y = -Math.abs(Math.sin(this.cheer * 9)) * 20;
    const k = this.far(d.y);
    const beast = () => {
      g.save();
      g.translate(d.x, d.y);
      this.e.pet(g, q, k);
      if (b?.held) {
        g.translate(d.dir * 66 * k, -103 * k);
        this.toy(g, 0, 0, 0.9 * k + 0.12, 0);
      }
      g.restore();
    };
    const toy = () => {
      if (!b || b.held) return;
      const z = this.far(b.y);
      g.fillStyle = "rgba(30,60,20,.35)";
      ell(g, b.x, b.y, 13 * z + 3, 5 * z + 1);
      this.toy(g, b.x, b.y - b.z - 8 * z, z + 0.15, b.t * 9);
    };
    if (b && b.y > d.y) {
      beast();
      toy();
    } else {
      toy();
      beast();
    }
    if (!b && !this.over) {
      this.toy(g, W / 2, H - 24, 1.05, 0);
    }
    for (const p of this.pops) {
      g.globalAlpha = 1 - p.t;
      g.fillStyle = "#fff";
      g.strokeStyle = "#2f5f2c";
      g.lineWidth = 5;
      g.font = "800 28px Manrope, sans-serif";
      g.textAlign = "center";
      g.strokeText(`+${p.n}`, p.x, p.y - p.t * 34);
      g.fillText(`+${p.n}`, p.x, p.y - p.t * 34);
      g.textAlign = "start";
      g.globalAlpha = 1;
    }
    if (!this.started) hint(g, "Tap the grass to throw. Far is worth more.", W / 2, back + 26);
    else bar(g, W, this.left / 45);
    g.restore();
  }
  private toy(g: Ctx, x: number, y: number, s: number, turn: number) {
    if (this.disc) return drawThing(g, "frisbee", x, y, s * 1.15);
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillStyle = "#c9e04a";
    ell(g, 0, 0, 13 * s, 13 * s);
    g.strokeStyle = "#f8fbe8";
    g.lineWidth = 2.4 * s;
    g.beginPath();
    g.arc(-13 * s, 0, 11 * s, -1, 1);
    g.stroke();
    g.beginPath();
    g.arc(13 * s, 0, 11 * s, 2.14, 4.14);
    g.stroke();
    g.restore();
  }
}

/** Time left, along the top. */
function bar(g: Ctx, W: number, k: number) {
  g.fillStyle = "rgba(20,30,20,.35)";
  box(g, 14, 10, W - 28, 9, 4.5);
  g.fillStyle = k < 0.2 ? "#ef6a4a" : "#ffd75a";
  box(g, 14, 10, Math.max(9, (W - 28) * k), 9, 4.5);
}
export function hearts(g: Ctx, n: number) {
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(24 + i * 25, 24);
    g.scale(1.15, 1.15);
    g.fillStyle = i < n ? "#ef4f6d" : "rgba(30,20,20,.28)";
    g.beginPath();
    g.moveTo(0, 8);
    g.bezierCurveTo(-15, -3, -8, -14, 0, -6);
    g.bezierCurveTo(8, -14, 15, -3, 0, 8);
    g.fill();
    g.restore();
  }
}

/* ---------- digging and bubbles ---------- */

interface Hole {
  t: number;
  len: number;
  on: boolean;
  gold: boolean;
  won: number;
}
export class Pop implements Play {
  got = 0;
  over = false;
  lives = 3;
  private holes: Hole[] = Array.from({ length: 9 }, () => ({ t: 0, len: 1, on: false, gold: false, won: 0 }));
  private bubs: { x: number; y: number; r: number; gold: boolean; v: number; seed: number }[] = [];
  private pops: { x: number; y: number; t: number; n: number }[] = [];
  private wait = 0.9;
  private n = 0;
  private wet: boolean;
  private room = { w: 340, h: 420 };
  private pet = { x: 170, y: 0, dir: 1, cheer: 0 };
  private aim = { x: 170, y: 210 };

  constructor(private e: Env) {
    this.wet = e.kind === "fish";
  }
  private place(i: number) {
    const { w, h } = this.room;
    const wide = w > h * 1.25;
    const x0 = wide ? w * 0.4 : 0;
    const y0 = wide ? 14 : Math.min(h * 0.36, 210);
    const cw = (w - x0) / 3;
    const ch = (h - y0) / 3;
    return { x: x0 + cw * ((i % 3) + 0.5), y: y0 + ch * (Math.floor(i / 3) + 0.72), s: Math.min(cw / 108, ch / 88, 1.5), cw, ch };
  }
  press(x: number, y: number) {
    if (this.over) return;
    if (this.wet) {
      let best = -1;
      this.bubs.forEach((b, i) => {
        if (Math.hypot(b.x - x, b.y - y) < b.r + 16 && (best < 0 || b.y < this.bubs[best]!.y)) best = i;
      });
      if (best < 0) return;
      const [b] = this.bubs.splice(best, 1);
      this.win(b!.x, b!.y, b!.gold);
      this.aim = { x: b!.x, y: b!.y };
      return;
    }
    for (let i = 0; i < 9; i++) {
      const p = this.place(i);
      const q = this.holes[i]!;
      if (q.on && Math.abs(x - p.x) < p.cw / 2 && y < p.y + p.ch * 0.3 && y > p.y - p.ch * 0.75) {
        q.on = false;
        q.won = 0.3;
        this.win(p.x, p.y - 30 * p.s, q.gold);
        return;
      }
    }
  }
  drag() {}
  lift() {}
  private win(x: number, y: number, gold: boolean) {
    const n = gold ? 3 : 1;
    this.got += n;
    this.pops.push({ x, y, t: 0, n });
    this.pet.cheer = 0.7;
    this.pet.dir = x < this.pet.x ? -1 : 1;
    this.e.sfx(this.wet ? "pop" : "crunch");
    if (gold) this.e.sfx("good");
  }
  private miss() {
    this.lives -= 1;
    this.e.sfx("bad");
    if (this.lives <= 0) this.over = true;
  }
  step(dt: number) {
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 0.8);
    this.pet.cheer -= dt;
    if (this.over) return;
    const hard = Math.min(1, this.n / 45);
    const r = this.e.rnd;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.n += 1;
      this.wait = (0.98 - hard * 0.5) * (0.75 + r() * 0.5);
      const gold = r() < 0.1;
      if (this.wet) {
        const { w, h } = this.room;
        const size = Math.min(w, h);
        this.bubs.push({ x: w * (0.1 + r() * 0.8), y: h + 30, r: clamp(size * (0.088 - hard * 0.02), 24, 44), gold, v: h * (0.3 + hard * 0.26 + r() * 0.06), seed: r() * 9 });
      } else {
        const free = this.holes.map((q, i) => (q.on || q.won > 0 ? -1 : i)).filter((i) => i >= 0);
        const i = free[Math.floor(r() * free.length)];
        if (i !== undefined) this.holes[i] = { t: 0, len: (1.7 - hard * 0.75) * (gold ? 0.75 : 1), on: true, gold, won: 0 };
      }
    }
    for (const q of this.holes) {
      q.won -= dt;
      if (!q.on) continue;
      q.t += dt;
      if (q.t >= q.len) {
        q.on = false;
        if (!q.gold) this.miss();
      }
    }
    for (const b of this.bubs) b.y -= b.v * dt;
    const gone = this.bubs.filter((b) => b.y < 54);
    if (gone.length) {
      this.bubs = this.bubs.filter((b) => b.y >= 54);
      for (const b of gone) if (!b.gold && !this.over) this.miss();
    }
    this.pet.x += (this.aim.x - this.pet.x) * Math.min(1, dt * 3);
    if (Math.abs(this.aim.x - this.pet.x) > 8) this.pet.dir = Math.sign(this.aim.x - this.pet.x);
    this.pet.y += (this.aim.y - this.pet.y) * Math.min(1, dt * 3);
  }
  draw(g: Ctx, w: number, h: number, t: number) {
    this.room = { w, h };
    if (this.wet) this.water(g, w, h, t);
    else this.dig(g, w, h, t);
    for (const p of this.pops) {
      const k = p.t / 0.8;
      g.globalAlpha = 1 - k;
      if (this.wet) {
        g.strokeStyle = "#fff";
        g.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785;
          g.beginPath();
          g.moveTo(p.x + Math.cos(a) * (18 + k * 26), p.y + Math.sin(a) * (18 + k * 26));
          g.lineTo(p.x + Math.cos(a) * (26 + k * 36), p.y + Math.sin(a) * (26 + k * 36));
          g.stroke();
        }
      }
      g.font = "800 26px Manrope, sans-serif";
      g.textAlign = "center";
      g.strokeStyle = "rgba(40,25,10,.8)";
      g.lineWidth = 5;
      g.strokeText(`+${p.n}`, p.x, p.y - k * 40);
      g.fillStyle = "#fff";
      g.fillText(`+${p.n}`, p.x, p.y - k * 40);
      g.textAlign = "start";
      g.globalAlpha = 1;
    }
    hearts(g, this.lives);
  }
  private water(g: Ctx, w: number, h: number, t: number) {
    g.fillStyle = fade(g, 0, h, "#a4e0f0", "#2f7fae");
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(255,255,235,${0.1 + 0.05 * Math.sin(t + i * 2)})`;
      const x = (i / 6) * w * 1.2 + Math.sin(t * 0.4 + i) * 14;
      g.beginPath();
      g.moveTo(x, 40);
      g.lineTo(x + w * 0.07, 40);
      g.lineTo(x - w * 0.1, h);
      g.lineTo(x - w * 0.26, h);
      g.fill();
    }
    g.fillStyle = "#e8f8fc";
    g.fillRect(0, 0, w, 40);
    g.strokeStyle = "#fff";
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, 40 + Math.sin(x * 0.05 + t * 2.4) * 2.5);
    g.stroke();
    g.fillStyle = "#c9a878";
    g.fillRect(0, h - 22, w, 22);
    const r = rng(3);
    for (let i = 0; i < w / 5; i++) {
      g.fillStyle = ["#e6cfa3", "#a8875d", "#8fa3a8"][i % 3]!;
      ell(g, r() * w, h - 20 + r() * 18, 5, 3.6);
    }
    for (let i = 0; i < 6; i++) {
      const x = [0.05, 0.11, 0.17, 0.83, 0.9, 0.96][i]! * w;
      g.strokeStyle = i % 2 ? "#3f9b5a" : "#58b06a";
      g.lineWidth = 11;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, h - 14);
      g.bezierCurveTo(x - 14, h * 0.86, x + 16, h * 0.78, x + Math.sin(t + i) * 12, h * (0.62 + (i % 3) * 0.06));
      g.stroke();
    }
    const q: Pose = { ...POSE, face: this.pet.dir, swim: t * 9, beak: this.pet.cheer > 0 ? 0.7 : 0.1, lean: 0 };
    g.save();
    if (!this.pet.y) this.pet.y = h * 0.5;
    g.translate(clamp(this.pet.x, 70, w - 70), clamp(this.pet.y + Math.sin(t * 1.6) * 6, 100, h - 80));
    this.e.pet(g, q, clamp(Math.min(w, h) / 420, 0.5, 1));
    g.restore();
    for (const b of this.bubs) {
      const x = b.x + Math.sin(t * 2.2 + b.seed) * 5;
      const l = g.createRadialGradient(x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, x, b.y, b.r);
      l.addColorStop(0, b.gold ? "rgba(255,250,200,.95)" : "rgba(255,255,255,.9)");
      l.addColorStop(0.5, b.gold ? "rgba(255,214,92,.6)" : "rgba(214,243,252,.35)");
      l.addColorStop(1, b.gold ? "rgba(246,180,40,.9)" : "rgba(255,255,255,.75)");
      g.fillStyle = l;
      ell(g, x, b.y, b.r, b.r);
      g.strokeStyle = b.gold ? "#fff3b8" : "#fff";
      g.lineWidth = 2;
      g.stroke();
    }
  }
  private dig(g: Ctx, w: number, h: number, t: number) {
    const hay = this.e.kind === "hamster";
    const wide = w > h * 1.25;
    const y0 = wide ? 0 : Math.min(h * 0.36, 210);
    if (hay) {
      g.fillStyle = fade(g, 0, h, "#f3e3bd", "#dcc08a");
      g.fillRect(0, 0, w, h);
      const r = rng(9);
      for (let i = 0; i < (w * h) / 420; i++) {
        g.save();
        g.translate(r() * w, r() * h);
        g.rotate(r() * 3.1);
        g.fillStyle = r() > 0.5 ? "rgba(178,138,76,.4)" : "rgba(255,250,232,.8)";
        g.fillRect(-9, -1.6, 18, 3.2);
        g.restore();
      }
    } else {
      sky(g, w, 0, wide ? h * 0.3 : y0 * 0.62, t * 60);
      const line = wide ? h * 0.3 : y0 * 0.62;
      g.fillStyle = "#4f8f4c";
      g.fillRect(0, line - 22, w, 24);
      g.fillStyle = "#63a65b";
      for (let i = 0; i < w / 16 + 1; i++) ell(g, i * 16, line - 22 + ((i * 7) % 6), 11, 9);
      g.fillStyle = fade(g, line, h, "#86c062", "#5b9c49");
      g.fillRect(0, line, w, h - line);
      const p = this.place(0);
      const x0 = wide ? w * 0.4 : 0;
      g.fillStyle = "#7a5233";
      box(g, x0 + 8, p.y - p.ch * 0.62, w - x0 - 16, h - (p.y - p.ch * 0.62) - 8, 18);
      const r = rng(5);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = r() > 0.5 ? "rgba(50,28,12,.35)" : "rgba(190,140,92,.35)";
        ell(g, x0 + 18 + r() * (w - x0 - 36), p.y - p.ch * 0.55 + r() * p.ch * 2.7, 4, 2.6);
      }
    }
    // She digs beside the holes and cheers each catch.
    const k = clamp(wide ? Math.min(w * 0.4 / 210, h / 260) : Math.min(y0 / 215, w / 300), 0.4, 1.2);
    const q: Pose = { ...POSE, face: this.pet.dir, dip: 0.55 + Math.sin(t * 9) * 0.2, foot: Math.max(0, Math.sin(t * 18)) * 0.5 };
    if (this.pet.cheer > 0) {
      q.dip = 0;
      q.foot = 0;
      q.y = -Math.abs(Math.sin(this.pet.cheer * 9)) * 16;
    }
    this.pet.x = wide ? w * 0.2 : w / 2;
    g.save();
    g.translate(this.pet.x, wide ? h * 0.8 : y0 - 6);
    this.e.pet(g, q, k * (hay ? 1.05 : 0.86));
    g.restore();
    for (let i = 0; i < 9; i++) {
      const p = this.place(i);
      const o = this.holes[i]!;
      g.fillStyle = hay ? "#a57c42" : "#3b2413";
      ell(g, p.x, p.y, 40 * p.s, 15 * p.s);
      g.fillStyle = hay ? "#7c5a2c" : "#22130a";
      ell(g, p.x, p.y + 2 * p.s, 33 * p.s, 11 * p.s);
      if (o.on) {
        const up = Math.min(1, o.t * 7, (o.len - o.t) * 7);
        g.save();
        g.beginPath();
        g.rect(p.x - 60 * p.s, p.y - 120 * p.s, 120 * p.s, 124 * p.s);
        g.clip();
        if (o.gold) {
          g.fillStyle = "rgba(255,224,96,.55)";
          ell(g, p.x, p.y - 26 * p.s * up, 34 * p.s, 34 * p.s);
        }
        drawThing(g, hay ? "sunflower" : "carrot", p.x, p.y + 26 * p.s - up * 48 * p.s, 1.5 * p.s, hay ? 0 : -0.15);
        g.restore();
      }
      g.fillStyle = hay ? "#e3c98f" : "#8d613d";
      g.beginPath();
      g.ellipse(p.x, p.y + 6 * p.s, 41 * p.s, 13 * p.s, 0, 0.15, Math.PI - 0.15);
      g.quadraticCurveTo(p.x, p.y + 22 * p.s, p.x + 40 * p.s, p.y + 8 * p.s);
      g.fill();
    }
  }
}

/* ---------- the hamster wheel ---------- */

export class Wheel implements Play {
  got = 0;
  over = false;
  lives = 3;
  private a = 0.6; // the light, turns from the top
  private turn = 0;
  private legs = 0;
  private spin = 1;
  private done = false; // this pass has been judged
  private flash = { t: 0, good: true };
  private started = false;

  constructor(private e: Env) {}
  get speed() {
    return Math.min(1.25, 0.46 + this.got * 0.021);
  }
  press() {
    if (this.over) return;
    if (!this.started) {
      this.started = true;
      this.a = 0.35;
      return;
    }
    const off = this.a > 0.5 ? this.a - 1 : this.a;
    const wide = Math.max(0.052, 0.095 - this.got * 0.0011);
    if (Math.abs(off) <= wide) {
      if (this.done) return;
      this.done = true;
      this.got += 1;
      this.spin = Math.min(3.2, this.spin + 0.28);
      this.flash = { t: 0.35, good: true };
      this.e.sfx(this.got % 10 ? "tap" : "good");
    } else this.miss();
  }
  drag() {}
  lift() {}
  private miss() {
    this.lives -= 1;
    this.spin = Math.max(0.6, this.spin * 0.5);
    this.flash = { t: 0.35, good: false };
    this.e.sfx("bad");
    if (this.lives <= 0) this.over = true;
  }
  step(dt: number) {
    this.flash.t -= dt;
    const v = this.over || !this.started ? 0.3 : this.spin;
    this.turn += dt * v * 1.9;
    this.legs += dt * (4 + v * 9);
    if (this.over || !this.started) return;
    const was = this.a;
    this.a = (this.a + dt * this.speed) % 1;
    if (was < 0.5 && this.a >= 0.5) this.done = false;
    if (was < 0.2 && this.a >= 0.12 && was < 0.12) {
      if (!this.done) this.miss();
      this.done = true;
    }
  }
  draw(g: Ctx, w: number, h: number, t: number) {
    g.fillStyle = fade(g, 0, h, "#f6ead2", "#e6cf9f");
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(120,130,136,.35)";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 14; x < w; x += 30) {
      g.moveTo(x, 0);
      g.lineTo(x, h);
    }
    g.stroke();
    const r = Math.min(w * 0.38, h * 0.355);
    const cx = w / 2;
    const cy = h * 0.47;
    const bed = cy + r * 1.24;
    g.fillStyle = "#ecdcb4";
    g.fillRect(0, bed, w, h - bed);
    const rr = rng(2);
    for (let i = 0; i < w / 3; i++) {
      g.save();
      g.translate(rr() * w, bed + rr() * (h - bed));
      g.rotate(rr() * 3);
      g.fillStyle = i % 2 ? "rgba(170,130,70,.45)" : "rgba(255,250,235,.85)";
      g.fillRect(-9, -1.6, 18, 3.2);
      g.restore();
    }
    drawWheel(g, cx, cy, r, this.turn);
    const run = !this.over;
    g.save();
    g.translate(cx, cy + r * 0.93);
    this.e.pet(g, { ...POSE, run: run ? 1 : 0, step: this.legs, lie: run ? 0 : 1, eye: run ? 1 : 0.4, y: run ? -Math.abs(Math.sin(this.legs)) * 3 : 0, squash: run ? 0 : Math.sin(t * 9) }, r / 118);
    g.restore();
    drawWheel(g, cx, cy, r, this.turn, true);
    // The mark at the top, and the light that runs round.
    const R = r * 1.17;
    const wide = Math.max(0.052, 0.095 - this.got * 0.0011) * Math.PI * 2;
    g.lineCap = "round";
    g.strokeStyle = "rgba(90,70,40,.22)";
    g.lineWidth = r * 0.1;
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.stroke();
    g.strokeStyle = this.flash.t > 0 ? (this.flash.good ? "#3fae5a" : "#df4a38") : "#4f9d63";
    g.lineWidth = r * (0.13 + Math.max(0, this.flash.t) * 0.14);
    g.beginPath();
    g.arc(cx, cy, R, -Math.PI / 2 - wide, -Math.PI / 2 + wide);
    g.stroke();
    if (!this.over && this.started) {
      const a = this.a * Math.PI * 2 - Math.PI / 2;
      g.fillStyle = "rgba(255,196,40,.4)";
      ell(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, r * 0.13, r * 0.13);
      g.fillStyle = "#ff9d1f";
      ell(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, r * 0.085, r * 0.085);
      g.fillStyle = "#fff3cf";
      ell(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, r * 0.04, r * 0.04);
    }
    hearts(g, this.lives);
    if (!this.started) hint(g, "Tap when the light is on green", cx, Math.min(h - 26, bed + 26));
  }
}

/* ---------- the feather: played on the kitchen floor ---------- */

export class Wand implements Play {
  got = 0;
  over = false;
  left = 45;
  scene = true;
  size = 0.72;
  private f = { x: 70, y: 20 };
  private last = { x: 70, y: 20 };
  private cat = { x: -40, y: 0, dir: 1 };
  private keen = 0; // teased enough to pounce
  private still = 0;
  private leap: { x0: number; x1: number; y1: number; t: number; hit: boolean } | null = null;
  private held = 0;
  private begun = false;

  constructor(private e: Env, private feet: number) {}
  press(x: number, y: number) {
    this.begun = true;
    this.drag(x, y);
  }
  drag(x: number, y: number) {
    this.f.x = clamp(x, -140, 140);
    this.f.y = clamp(y - 14, -110, this.feet + 22);
  }
  lift() {}
  step(dt: number) {
    if (!this.begun || this.over || dt <= 0) return;
    this.left = Math.max(0, this.left - dt);
    if (this.left <= 0 && !this.leap) {
      this.over = true;
      return;
    }
    const moved = Math.hypot(this.f.x - this.last.x, this.f.y - this.last.y);
    this.last = { ...this.f };
    if (this.leap) {
      const l = this.leap;
      l.t += dt * 2.5;
      const k = Math.min(1, l.t);
      this.cat.x = l.x0 + (l.x1 - l.x0) * k;
      this.cat.y = -Math.sin(k * Math.PI * 0.82) * Math.max(26, this.feet - l.y1 - 40) * 1.05;
      if (k >= 1 && !l.hit) {
        l.hit = true;
        this.cat.y = 0;
        // She lands where it was. It has to still be there.
        if (Math.hypot(this.f.x - l.x1 - this.cat.dir * 32, this.f.y - l.y1) < 46) {
          this.got += 1;
          this.held = 0.75;
          this.e.sfx("good");
          this.e.sfx("chirp");
        } else this.e.sfx("wipe");
      }
      if (l.t > 1.15 && (this.held -= dt) <= 0) {
        this.leap = null;
        this.keen = 0;
        this.still = 0;
      }
      return;
    }
    const d = this.f.x - this.cat.x;
    if (Math.abs(d) > 12) this.cat.dir = Math.sign(d);
    this.keen = Math.min(1, this.keen + moved / 260);
    this.still = moved < 60 * dt + 0.4 ? this.still + dt : 0;
    if (this.keen > 0.95 && this.still > 0.4) {
      this.leap = { x0: this.cat.x, x1: clamp(this.f.x - this.cat.dir * 32, -96, 96), y1: this.f.y, t: 0, hit: false };
      this.e.sfx("flap");
      return;
    }
    // Otherwise she stalks it.
    if (Math.abs(d) > 74) this.cat.x += Math.sign(d) * 70 * dt;
  }
  pose(q: Pose, t: number) {
    q.x = this.cat.x;
    q.y = this.cat.y;
    q.face = this.cat.dir;
    q.open = 1;
    const l = this.leap;
    if (l && l.t < 1) {
      q.lean = -0.6 + l.t * 1.1;
      q.run = 1;
      q.step = 0.4;
      q.foot = 0.9;
    } else if (l && this.held > 0) {
      q.lie = 0.8;
      q.foot = 0.7;
      q.beak = 0.2;
    } else if (this.keen > 0.6) {
      q.lie = 0.62;
      q.lean = 0.12;
      q.tail = Math.sin(t * 14) * 0.6;
      q.squash = Math.sin(t * 15) * this.keen;
    } else {
      q.head = clamp((this.f.y + 10) / 260, -0.3, 0.3);
      if (Math.abs(this.f.x - this.cat.x) > 74) {
        q.run = 0.6;
        q.step = t * 9;
      }
    }
  }
  front(g: Ctx, t: number) {
    const caught = this.leap?.hit && this.held > 0;
    const x = this.f.x;
    const y = this.f.y + (caught ? Math.sin(t * 30) * 2 : 0);
    g.strokeStyle = "#8a6239";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x + 76, y - 210);
    g.lineTo(x + 30, y - 96);
    g.stroke();
    g.strokeStyle = "rgba(60,50,60,.8)";
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x + 30, y - 96);
    g.quadraticCurveTo(x - 8 + Math.sin(t * 2) * 8, y - 60, x, y - 16);
    g.stroke();
    drawThing(g, "feather", x, y, 1.25, Math.sin(t * 5) * 0.25);
    if (this.keen > 0 && this.begun && !this.leap && !this.over) {
      // How ready she is.
      g.strokeStyle = "rgba(255,255,255,.55)";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x, y, 34, 0, 7);
      g.stroke();
      g.strokeStyle = this.keen > 0.95 ? "#3fae5a" : "#f3b43f";
      g.beginPath();
      g.arc(x, y, 34, -1.57, -1.57 + this.keen * 6.28);
      g.stroke();
    }
  }
}

/* ---------- rings in the tank ---------- */

export class Rings implements Play {
  got = 0;
  over = false;
  left = 40;
  scene = true;
  size = 0.62;
  private fish = { x: 0, y: 0, vx: 0, vy: 0, dir: 1 };
  private to = { x: 0, y: 0 };
  private ring = { x: 60, y: 10, t: 0 };
  private begun = false;
  private was = 0;
  private won = 0;

  constructor(private e: Env) {}
  press(x: number, y: number) {
    this.begun = true;
    this.drag(x, y);
  }
  drag(x: number, y: number) {
    this.to = { x: clamp(x, -104, 104), y: clamp(y, -72, 76) };
  }
  lift() {}
  private move() {
    const r = this.e.rnd;
    let x = 0;
    let y = 0;
    for (let i = 0; i < 12; i++) {
      x = (r() - 0.5) * 168;
      y = -50 + r() * 108;
      if (Math.hypot(x - this.ring.x, y - this.ring.y) > 74) break;
    }
    this.ring = { x, y, t: 0 };
    this.was = 0;
  }
  step(dt: number) {
    this.ring.t += dt;
    this.won -= dt;
    if (!this.begun || this.over) return;
    this.left = Math.max(0, this.left - dt);
    if (this.left <= 0) {
      this.over = true;
      return;
    }
    const f = this.fish;
    f.vx += ((this.to.x - f.x) * 26 - f.vx * 6.4) * dt;
    f.vy += ((this.to.y - f.y) * 26 - f.vy * 6.4) * dt;
    const v = Math.hypot(f.vx, f.vy);
    if (v > 330) {
      f.vx *= 330 / v;
      f.vy *= 330 / v;
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (Math.abs(f.vx) > 14) f.dir = Math.sign(f.vx);
    const side = Math.sign(f.x - this.ring.x);
    if (this.was && side && side !== this.was && Math.abs(f.y - this.ring.y) < 30) {
      this.got += 1;
      this.won = 0.5;
      this.e.sfx(this.got % 5 ? "pop" : "good");
      this.move();
      return;
    }
    if (side) this.was = side;
  }
  pose(q: Pose, t: number) {
    const f = this.fish;
    q.x = f.x;
    q.y = f.y;
    q.face = f.dir;
    q.lean = clamp(f.vy / 420, -0.6, 0.6) * f.dir;
    q.swim = t * (6 + Math.min(12, Math.hypot(f.vx, f.vy) / 20));
    q.beak = this.won > 0 ? 0.8 : 0.1;
  }
  back(g: Ctx) {
    const k = Math.min(1, this.ring.t * 5);
    drawRingBack(g, this.ring.x, this.ring.y, 38 * k);
  }
  front(g: Ctx, t: number) {
    const k = Math.min(1, this.ring.t * 5);
    drawRingFront(g, this.ring.x, this.ring.y, 38 * k);
    if (!this.begun) return;
    g.strokeStyle = "rgba(255,255,255,.7)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(this.to.x, this.to.y, 9 + Math.sin(t * 6) * 1.5, 0, 7);
    g.stroke();
  }
}
