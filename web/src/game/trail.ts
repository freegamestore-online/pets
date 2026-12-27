/** A walk along a path. She eats what grows there, so the player learns which plants are safe. */
import { type Ctx, POSE, rng } from "./art";
import { box, clamp, ell, type Env, fade, hearts, hills, hint, type Play, sky, tree } from "./plays";
import { drawThing } from "./things";

type Plant = [pic: string, name: string];
interface Walk {
  good: Plant[];
  bad: Plant[];
  size: number;
  legs: number; // steps for each length walked
  mouth: number; // how far ahead of her middle she bites
  pace: number;
}
const WALKS: Record<string, Walk> = {
  guinea: {
    good: [["grass", "Fresh grass"], ["dandelion", "Dandelion leaves"], ["herbs", "Herbs"], ["pepper", "Pepper"], ["hay", "Hay"]],
    bad: [["potato", "Potato"], ["onion", "Onion"], ["clippings", "Mown grass"], ["toadstool", "Toadstool"]],
    size: 0.6,
    legs: 0.11,
    mouth: 32,
    pace: 118,
  },
  tortoise: {
    good: [["dandelion", "Dandelion"], ["plantain", "Plantain weed"], ["chickweed", "Chickweed"], ["hibiscus", "Hibiscus"], ["honeysuckle", "Honeysuckle"]],
    bad: [["foxglove", "Foxglove"], ["toadstool", "Toadstool"], ["sprayed", "Sprayed weeds"], ["bread", "Bread"]],
    size: 0.56,
    legs: 0.06,
    mouth: 48,
    pace: 104,
  },
  pony: {
    good: [["grass", "Grass"], ["hay", "Hay"], ["carrot", "Carrot, cut long"], ["dandelion", "Dandelion"]],
    bad: [["ragwort", "Ragwort"], ["foxglove", "Foxglove"], ["clippings", "Mown grass"], ["toadstool", "Toadstool"]],
    size: 0.52,
    legs: 0.055,
    mouth: 62,
    pace: 138,
  },
};
interface Thing {
  x: number;
  row: number; // 0 far, 1 near
  pic: string;
  name: string;
  bad: boolean;
  gone: number; // seconds since it was eaten
}

export class Trail implements Play {
  got = 0;
  over = false;
  lives = 3;
  private w: Walk;
  private x = 0;
  private row = 0.5;
  private to = 0.5;
  private things: Thing[] = [];
  private next = 260;
  private last = 0;
  private begun = false;
  private W = 360;
  private near = 390;
  private far = 220;
  private bite = 0;
  private hurt = 0;
  private word = { text: "", bad: false, t: 0 };

  constructor(private e: Env) {
    this.w = WALKS[e.kind] ?? WALKS.guinea!;
  }
  press(_x: number, y: number) {
    this.begun = true;
    this.drag(_x, y);
  }
  drag(_x: number, y: number) {
    this.to = clamp((y - this.far) / (this.near - this.far), 0, 1);
  }
  lift() {}
  private get me() {
    return this.W * 0.27;
  }

  step(dt: number) {
    this.bite -= dt;
    this.hurt -= dt;
    this.word.t -= dt;
    if (this.over || !this.begun) return;
    const v = this.w.pace * (1 + Math.min(0.95, this.got * 0.022)) * (this.hurt > 0 ? 0.45 : 1);
    this.x += v * dt;
    this.row += clamp(this.to - this.row, -dt * 2.1, dt * 2.1);
    for (const o of this.things) if (o.gone) o.gone += dt;
    this.things = this.things.filter((o) => o.x > this.x - 80 && o.gone < 0.4);
    if (this.x + this.W > this.next) this.plant();
    const mouth = this.x + this.me + this.w.mouth;
    for (const o of this.things) {
      if (o.gone || Math.abs(o.x - mouth) > 24 || Math.abs(o.row - this.row) > 0.17) continue;
      o.gone = 0.01;
      this.bite = 0.35;
      this.word = { text: o.bad ? `${o.name}: never` : `${o.name}: safe`, bad: o.bad, t: 1.5 };
      if (o.bad) {
        this.lives -= 1;
        this.hurt = 0.8;
        this.e.sfx("bad");
        if (this.lives <= 0) this.over = true;
      } else {
        this.got += 1;
        this.e.sfx(this.got % 10 ? "crunch" : "good");
      }
    }
  }

  /** One or two plants side by side. There's always a way past the bad ones. */
  private plant() {
    const r = this.e.rnd;
    const pick = (l: Plant[]) => l[Math.floor(r() * l.length) % l.length]!;
    const x = this.next + 50;
    let row = [0.08, 0.5, 0.92][Math.floor(r() * 3) % 3]!;
    if (row === this.last) row = row === 0.5 ? 0.08 : 0.5;
    this.last = row;
    const bad = this.got > 1 && r() < 0.32;
    const [pic, name] = pick(bad ? this.w.bad : this.w.good);
    this.things.push({ x, row, pic, name, bad, gone: 0 });
    if (this.got > 2 && r() < Math.min(0.75, 0.3 + this.got * 0.02)) {
      const other = row === 0.5 ? (r() < 0.5 ? 0.08 : 0.92) : row === 0.08 ? 0.92 : 0.08;
      const [p2, n2] = pick(bad ? this.w.good : this.w.bad);
      this.things.push({ x, row: other, pic: p2, name: n2, bad: !bad, gone: 0 });
    }
    this.next += 175 + r() * 60 + Math.min(70, this.got * 2);
  }

  draw(g: Ctx, W: number, h: number, t: number) {
    this.W = W;
    const top = Math.round(h * 0.4);
    this.far = top + Math.max(26, h * 0.1);
    this.near = h - Math.max(20, h * 0.07);
    const x = this.x;
    sky(g, W, 0, top, x);
    hills(g, W, top - 26, top + 4, x * 0.18, 16, "#a9cf9a");
    for (let i = Math.floor((x * 0.4) / 150); i < (x * 0.4 + W) / 150 + 1; i++) tree(g, i * 150 - x * 0.4 + ((i * 53) % 40), top + 4, 0.95, i * 7 + 3);
    if (this.e.kind === "pony") this.rails(g, W, top, x);
    else this.hedge(g, W, top, x);
    g.fillStyle = fade(g, top, h, "#8fc572", "#6aa851");
    g.fillRect(0, top, W, h - top);
    // The path, with a ragged edge of grass, then the tufts and small flowers.
    g.fillStyle = "rgba(231,205,156,.62)";
    g.beginPath();
    for (let i = -10; i <= W + 10; i += 10) g.lineTo(i, this.far - 15 + Math.sin((i + x) * 0.05) * 3);
    for (let i = W + 10; i >= -10; i -= 10) g.lineTo(i, this.near + 8 + Math.sin((i + x) * 0.043) * 3);
    g.fill();
    for (let i = Math.floor(x / 23); i < (x + W) / 23 + 1; i++) {
      const r = rng(i * 31 + 5);
      const px = i * 23 - x;
      const edge = r() < 0.5;
      const py = edge ? this.far - 20 - r() * 8 : this.near + 6 + r() * 14;
      g.strokeStyle = r() < 0.5 ? "#4f8f3f" : "#79b45c";
      g.lineWidth = 2;
      g.beginPath();
      for (let k = -2; k < 3; k++) {
        g.moveTo(px + k * 2, py);
        g.lineTo(px + k * 4, py - 9 - r() * 5);
      }
      g.stroke();
      g.fillStyle = "rgba(150,115,70,.28)";
      ell(g, px + 9, this.far + r() * (this.near - this.far), 3, 1.6);
      if (r() < 0.25) {
        g.fillStyle = "#fffaf0";
        ell(g, px + 5, py - 8, 3.4, 3.4);
        g.fillStyle = "#f2b632";
        ell(g, px + 5, py - 8, 1.4, 1.4);
      }
    }
    const yAt = (row: number) => this.far + row * (this.near - this.far);
    const deep = (row: number) => 0.86 + row * 0.2;
    let drawn = false;
    const me = () => {
      drawn = true;
      const s = this.w.size * deep(this.row) * Math.min(1, h / 330);
      const y = yAt(this.row);
      g.fillStyle = "rgba(60,70,30,.22)";
      ell(g, this.me, y + 1, 62 * s * 1.1, 9 * s);
      g.save();
      g.translate(this.me, y);
      const go = this.begun && !this.over;
      const step = x * this.w.legs;
      this.e.pet(g, { ...POSE, face: 1, run: go ? 0.6 : 0, step, y: go ? -Math.abs(Math.sin(step)) * 2 : 0, beak: this.bite > 0 ? Math.abs(Math.sin(t * 16)) : 0, hy: this.bite > 0 ? 7 : 0, eye: this.hurt > 0 || this.over ? 0.25 : 1, fluff: this.hurt > 0 ? 0.4 : 0, squash: go ? 0 : Math.sin(t * 2.2) * 0.5, tail: Math.sin(t * 3) * 0.3 }, s);
      g.restore();
    };
    for (const o of [...this.things].sort((a, b) => a.row - b.row)) {
      if (!drawn && o.row > this.row) me();
      const k = deep(o.row) * (o.gone ? Math.max(0, 1 - o.gone * 3.4) : 1);
      if (k <= 0) continue;
      const px = o.x - x;
      const y = yAt(o.row);
      g.fillStyle = "rgba(60,70,30,.2)";
      ell(g, px, y + 1, 18 * k, 5 * k);
      g.fillStyle = "rgba(255,252,240,.78)";
      ell(g, px, y - 21 * k, 25 * k, 25 * k);
      drawThing(g, o.pic, px, y - 21 * k, 1.06 * k, Math.sin(t * 2 + o.x) * 0.05);
    }
    if (!drawn) me();
    hearts(g, this.lives);
    if (this.word.t > 0) {
      g.globalAlpha = Math.min(1, this.word.t * 3);
      g.font = "800 16px Manrope, sans-serif";
      const w = g.measureText(this.word.text).width + 30;
      g.fillStyle = this.word.bad ? "#b3382a" : "#2f7a43";
      box(g, W / 2 - w / 2, top * 0.42 - 17, w, 34, 17);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(this.word.text, W / 2, top * 0.42 + 1);
      g.textAlign = "start";
      g.textBaseline = "alphabetic";
      g.globalAlpha = 1;
    }
    if (!this.begun) hint(g, "Slide up and down to steer her", W / 2, top * 0.6);
  }

  private hedge(g: Ctx, W: number, y: number, x: number) {
    for (let i = Math.floor((x * 0.7) / 26); i < (x * 0.7 + W) / 26 + 1; i++) {
      const r = rng(i * 13 + 1);
      const px = i * 26 - x * 0.7;
      g.fillStyle = ["#4f8f4b", "#5a9b52", "#66a85b"][i % 3] ?? "#5a9b52";
      ell(g, px, y - 6 - r() * 8, 22, 18);
      if (r() < 0.4) {
        g.fillStyle = ["#f4a6b8", "#fff3d6", "#c9a2e0"][Math.floor(r() * 3)] ?? "#fff3d6";
        for (let k = 0; k < 3; k++) ell(g, px - 8 + r() * 16, y - 20 + r() * 16, 2.8, 2.8);
      }
    }
  }
  private rails(g: Ctx, W: number, y: number, x: number) {
    const off = (x * 0.7) % 74;
    g.fillStyle = "#c89d68";
    g.fillRect(0, y - 26, W, 5);
    g.fillRect(0, y - 13, W, 5);
    g.fillStyle = "#a87f4e";
    for (let px = -off; px < W + 10; px += 74) box(g, px, y - 34, 8, 38, 2);
  }
}
