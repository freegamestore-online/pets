/** She calls a tune, one colour at a time, and you call it back. */
import { type Ctx, POSE } from "./art";
import { box, clamp, ell, type Env, fade, hint, type Play } from "./plays";

const PADS: [string, string, string][] = [
  ["#d9473d", "#ff8f80", "#96281f"],
  ["#e0a315", "#ffdc6b", "#97690a"],
  ["#2f9a57", "#7fe0a0", "#1b6236"],
  ["#2f78c4", "#86c5ff", "#1b4c82"],
];

export class Copycat implements Play {
  got = 0;
  over = false;
  lives = 2;
  private tune: number[] = [];
  private at = 0; // how far through the tune
  private phase: "wait" | "show" | "turn" | "good" | "bad" = "wait";
  private t = 0;
  private lit = -1;
  private glow = 0;
  private spots: { x: number; y: number; r: number }[] = [];

  constructor(private e: Env) {}
  private get beat() {
    return Math.max(0.34, 0.62 - this.tune.length * 0.022);
  }
  private light(i: number) {
    this.lit = i;
    this.glow = 1;
    if (this.e.note) this.e.note(i);
    else this.e.sfx("tap");
  }
  private more() {
    this.tune.push(Math.floor(this.e.rnd() * 4) % 4);
    this.play();
  }
  private play() {
    this.phase = "show";
    this.at = 0;
    this.t = -0.45;
  }
  press(x: number, y: number) {
    if (this.over) return;
    if (this.phase === "wait") return this.more();
    if (this.phase !== "turn") return;
    const i = this.spots.findIndex((s) => Math.hypot(x - s.x, y - s.y) < s.r * 1.12);
    if (i < 0) return;
    this.light(i);
    if (i !== this.tune[this.at]) {
      this.lives -= 1;
      this.phase = "bad";
      this.t = 0;
      this.e.sfx("bad");
      return;
    }
    this.at += 1;
    if (this.at < this.tune.length) return;
    this.got += 1;
    this.phase = "good";
    this.t = 0;
  }
  drag() {}
  lift() {}
  step(dt: number) {
    this.glow = Math.max(0, this.glow - dt * 3);
    this.t += dt;
    if (this.over) return;
    if (this.phase === "show" && this.t >= this.beat) {
      this.t = 0;
      if (this.at < this.tune.length) this.light(this.tune[this.at++]!);
      else {
        this.phase = "turn";
        this.at = 0;
      }
    } else if (this.phase === "good" && this.t > 0.75) this.more();
    else if (this.phase === "bad" && this.t > 1) {
      if (this.lives <= 0) this.over = true;
      else this.play();
    }
  }
  draw(g: Ctx, w: number, h: number, t: number) {
    g.fillStyle = fade(g, 0, h, "#cdeadf", "#f5ecd2");
    g.fillRect(0, 0, w, h);
    // Big soft leaves behind her.
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(w / 2, h * 0.52);
      g.rotate(i * 0.7 + Math.sin(t * 0.5 + i) * 0.02);
      g.fillStyle = i % 2 ? "rgba(74,150,100,.2)" : "rgba(74,150,100,.12)";
      ell(g, 0, -h * 0.42, w * 0.07, h * 0.3);
      g.restore();
    }
    const wide = w > h * 1.15;
    const r = wide ? Math.min(h * 0.2, w * 0.1) : Math.min(w * 0.16, h * 0.13);
    const dx = wide ? w * 0.33 : w * 0.3;
    const cy = h * 0.53;
    const dy = wide ? h * 0.235 : h * 0.27;
    this.spots = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: w / 2 + a! * dx, y: cy + b! * dy, r }));
    // Her perch, and the parrot on it.
    const s = Math.min(1.25, (h * 0.62) / 270);
    const foot = cy + 74 * s;
    g.fillStyle = "#8a5f3a";
    box(g, w / 2 - 6, foot, 12, h - foot, 4);
    g.fillStyle = "#a9784b";
    box(g, w / 2 - 64 * s, foot - 1, 128 * s, 12, 6);
    const say = this.phase === "show" ? this.glow : this.phase === "good" ? Math.abs(Math.sin(t * 9)) : 0;
    const sad = this.phase === "bad" || this.over;
    g.save();
    g.translate(w / 2, foot);
    this.e.pet(g, { ...POSE, beak: say, head: (this.lit >= 0 && this.glow > 0 ? (this.lit % 2 ? 0.12 : -0.12) * this.glow : 0) + (sad ? 0.16 : 0), y: this.phase === "good" ? -Math.abs(Math.sin(t * 8)) * 9 : 0, open: this.phase === "good" ? 0.5 : 0, eye: sad ? 0.4 : 1, fluff: sad ? 0.5 : 0, squash: Math.sin(t * 2.4) * 0.4 }, s);
    g.restore();
    this.spots.forEach((p, i) => {
      const [body, light, rim] = PADS[i]!;
      const on = this.lit === i ? this.glow : 0;
      const push = on * 4;
      g.fillStyle = rim;
      ell(g, p.x, p.y + 6, p.r, p.r);
      g.fillStyle = body;
      ell(g, p.x, p.y + push, p.r, p.r);
      if (on > 0) {
        g.globalAlpha = Math.min(1, on * 1.5);
        g.fillStyle = light;
        ell(g, p.x, p.y + push, p.r, p.r);
        g.globalAlpha = 1;
      }
      g.fillStyle = "rgba(255,255,255,.24)";
      ell(g, p.x, p.y + push - p.r * 0.5, p.r * 0.62, p.r * 0.26);
      // Each pad has its own mark, so colour isn't the only clue.
      g.fillStyle = "#fffdf6";
      for (let k = 0; k <= i; k++) ell(g, p.x + (k - i / 2) * p.r * 0.36, p.y + push + p.r * 0.14, p.r * 0.12, p.r * 0.12);
    });
    const text = this.phase === "wait" ? "Tap to hear her tune" : this.phase === "show" ? "Listen" : this.phase === "turn" ? "Your turn" : this.phase === "good" ? "That's it!" : this.over ? "" : "Not quite. Listen again";
    if (text) hint(g, text, w / 2, clamp(h * 0.075, 26, 40));
  }
}
