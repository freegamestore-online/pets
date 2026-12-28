/**
 * Out of the cage. First the room is made safe, then she comes out: you stroke her, throw a toy, lead her with a treat
 * or leave her alone, and she takes it as a real animal would. A chase is fun for a dog and frightening for the others.
 */
import { type Pose, POSE } from "./art";
import { CALMED, CAUGHT, ENOUGH_TREATS, FREE, HOME_SAFE, NOT_YET, ON_FINGER, RUNS, type Risk, SCARED } from "./free";
import type { Kind } from "./kinds";
import { type Extra, moveBeast } from "./moves";
import { clamp, type Env, type Play } from "./plays";
import * as R from "./rooms";
import { drawThing } from "./things";
import { crossPose, nicePose, type Part, partAt, Strokes, taste } from "./touch";

export type Tool = "hand" | "toy" | "treat";
export type Phase = "safe" | "open" | "out" | "home" | "over";
/** What the panel below the room says about her. */
export type Mood = "happy" | "calm" | "scared" | "hiding" | "cross" | "wild" | "tired" | "loving" | "busy" | "caught";

export interface Hooks {
  say(text: string, secs?: number): void;
  /** Which part of the 3D pet is under a point, in the units of her pose; undefined when it isn't on her, null when she is flat. */
  touch(x: number, y: number): Part | undefined | null;
  trust(n: number): void;
  fun(n: number): void;
  clock: number;
  treat: string;
  /** How big she is among her own kind. */
  grown: number;
  /** The room was made safe earlier today, so that needn't be done again. */
  safe?: boolean;
  /** The last danger has just gone. */
  made?(): void;
}

type Ctx = CanvasRenderingContext2D;
interface Way {
  place: R.Place;
  size: number;
  walk: number;
  dash: number;
  pace: number;
  home: [number, number];
  den: [number, number, number];
  toy: "ball" | "wand" | "willow";
}
const WAYS: Record<Exclude<Kind, "fish">, Way> = {
  dog: { place: "room", size: 0.98, walk: 95, dash: 235, pace: 0.11, home: [-150, 190], den: [150, 190, 1], toy: "ball" },
  cat: { place: "room", size: 0.92, walk: 72, dash: 230, pace: 0.12, home: [-150, 190], den: [128, 170, 1.05], toy: "wand" },
  rabbit: { place: "room", size: 0.72, walk: 62, dash: 210, pace: 0.13, home: [-132, 175], den: [126, 165, 0.86], toy: "willow" },
  guinea: { place: "room", size: 0.6, walk: 46, dash: 165, pace: 0.24, home: [-132, 170], den: [122, 160, 0.72], toy: "willow" },
  hamster: { place: "pen", size: 0.56, walk: 42, dash: 130, pace: 0.3, home: [-86, 160], den: [84, 150, 0.56], toy: "willow" },
  tortoise: { place: "garden", size: 0.62, walk: 15, dash: 19, pace: 0.2, home: [-130, 175], den: [126, 170, 0.8], toy: "ball" },
  budgie: { place: "room", size: 0.4, walk: 30, dash: 210, pace: 0.2, home: [-118, 165], den: [150, 150, 0], toy: "ball" },
  parrot: { place: "room", size: 0.56, walk: 30, dash: 200, pace: 0.2, home: [-118, 165], den: [150, 150, 0], toy: "ball" },
  pony: { place: "field", size: 1.02, walk: 72, dash: 215, pace: 0.085, home: [-160, 235], den: [150, 240, 0], toy: "ball" },
};
const flies = (k: Kind) => k === "budgie" || k === "parrot";
/** These hide when they are frightened. */
const hides = (k: Kind) => k === "cat" || k === "rabbit" || k === "guinea" || k === "hamster";
const TREATS = 5;
/** She runs at the first touch, and at this one she's caught. */
export const CATCH = 4;

/** Where each unsafe thing is, and how high up to tap it. */
const SPOT: Record<string, [number, number, number]> = {
  door: [R.DOOR.x + R.DOOR.w / 2, 90, R.BACK],
  window: [(R.PANE.x0 + R.PANE.x1) / 2, 190, R.BACK],
  gate: [(R.GATE.x0 + R.GATE.x1) / 2, 34, R.BACK],
  fan: [40, 372, 170],
  gap: [40, 14, 14],
  cable: [70, 0, 120],
  choc: [20, 34, 60],
  lily: [-20, 40, 90],
  plant: [-30, 40, 80],
  mower: [30, 20, 110],
  foxglove: [-60, 26, 70],
  ragwort: [-30, 26, 90],
  trash: [90, 16, 60],
};

export class Outing implements Play {
  got = 0;
  over = false;
  left = 1;
  phase: Phase = "safe";
  tool: Tool = "hand";
  mood: Mood = "calm";
  treats = TREATS;
  readonly risks: (Risk & { a: number; fixed: boolean })[];
  /** 0 to 1: how worn out she is. */
  tired = 0;
  readonly strokes = new Strokes();

  private way: Way;
  private eye: R.Eye = R.eyeFor(360, 460);
  private room: HTMLCanvasElement | null = null;
  private roomKey = "";
  private at = { x: 0, y: 0, z: 0 };
  private turn = -0.6;
  private speed = 0;
  private to: { x: number; y: number; z: number; v: number; then?: () => void } | null = null;
  private hop: { from: [number, number, number]; to: [number, number, number]; t: number; len: number; then?: () => void } | null = null;
  private act = { name: "none", t: 0, len: 0 };
  private wait = 1;
  private q: Pose = { ...POSE };
  private fear = 0;
  private wild = 0;
  private hidden = false;
  private inside = true;
  private open = 0;
  private wide = 0;
  private nice = 0;
  private finger = { on: false, x: 0, y: 0, v: 0, still: 0, moved: 0, onPet: false, t: 0, hit: false };
  /** Tag: how often she's been touched, how long ago, how many more legs she runs, and whether she's caught and waits to be calmed. */
  private tag = { hits: 0, ago: 9, legs: 0, held: 0 };
  /** The bird sits on your finger. */
  private guest = false;
  private toy: { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; held: boolean; live: boolean } = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, held: false, live: false };
  private crumb: { x: number; y: number; z: number } | null = null;
  private pops: { x: number; y: number; t: number; heart: boolean }[] = [];
  private idle = 0;
  private told = { chase: false, tired: false };
  private t = 0;
  private blink = 2;
  /** Something that happens in a moment. */
  private later: { t: number; f: () => void } | null = null;

  constructor(private e: Env, private hooks: Hooks) {
    this.way = WAYS[e.kind as Exclude<Kind, "fish">];
    this.risks = FREE[e.kind].risks.map((r) => ({ ...r, a: hooks.safe ? 0 : 1, fixed: !!hooks.safe }));
    if (hooks.safe) this.phase = "open";
    const [x, z] = this.way.home;
    this.at = { x, y: flies(e.kind) ? 62 + this.perchUp : 0, z };
    if (["rabbit", "guinea", "hamster", "tortoise", "pony"].includes(e.kind)) this.turn = -Math.PI / 2 + 0.3;
  }
  private get kind() {
    return this.e.kind;
  }
  private get perchUp() {
    return (this.kind === "parrot" ? 168 : 138) * 0.4;
  }
  private get perches(): [number, number, number][] {
    // The stand, the curtain rail, the back of the sofa, the top of the cage.
    const [hx, hz] = this.way.home;
    const lim = R.wide(this.eye, R.BACK) - 26;
    return [[Math.min(150, R.wide(this.eye, 130) - 40), 118, 130], [Math.max(-lim, -190), 272, R.BACK - 6], [60, 104, R.BACK - 10], [hx, 62 + (this.kind === "parrot" ? 168 : 138), hz]];
  }

  /* ---------- the buttons ---------- */

  get unsafe() {
    return this.risks.filter((r) => !r.fixed).length;
  }
  choose(tool: Tool) {
    this.tool = tool;
    this.idle = 0;
    this.finger.on = false;
    if (this.phase === "home") this.phase = "out";
  }
  /** Opens the cage, or says why not. */
  letOut() {
    if (this.phase === "safe") {
      this.e.sfx("bad");
      this.idle = 9;
      return this.hooks.say(NOT_YET, 3);
    }
    if (this.phase !== "open") return;
    this.phase = "out";
    this.e.sfx("click");
    this.wide = 1;
    this.wait = 0.9;
    const [x, z] = this.way.home;
    if (flies(this.kind)) return;
    this.walk(x + 10, z - 95, this.way.walk * 0.7, () => {
      this.inside = false;
      this.do("look", 1.6);
    });
  }
  /** Time to go home: the food goes in and she is left to walk in by herself. */
  callHome() {
    if (this.phase !== "out") return;
    this.phase = "home";
    this.crumb = null;
    this.toy.live = false;
    this.e.sfx("tap");
    this.wait = 0.5;
    this.hooks.say(FREE[this.kind].back, 5);
  }
  fix(id: string) {
    const r = this.risks.find((z) => z.id === id && !z.fixed);
    if (!r) return;
    r.fixed = true;
    this.idle = 0;
    this.e.sfx("good");
    this.hooks.trust(1);
    if (!this.unsafe) {
      this.phase = "open";
      this.hooks.made?.();
    }
    this.hooks.say(r.done, 3.6);
  }

  /* ---------- the finger ---------- */

  private big(k: number) {
    return this.way.size * this.hooks.grown * k;
  }
  private seen(): [number, number, number] {
    const [x, y, k] = R.see(this.eye, this.at.x, this.at.y, this.at.z);
    return [x, y, this.big(k)];
  }
  private partHere(px: number, py: number): Part | undefined {
    if (this.hidden || this.inside) return undefined;
    const [x, y, s] = this.seen();
    const u = (px - x) / s, v = (py - y) / s;
    const hit = this.hooks.touch(u, v);
    // A bird's head is smaller than a fingertip, so close to it is close enough.
    if (hit && flies(this.kind) && taste(this.kind, hit) < 1) {
      const f = 11 / s;
      for (const [a, b] of [[0, -f], [f, -f], [-f, -f]] as const) {
        const near = this.hooks.touch(u + a, v + b);
        if (near && taste(this.kind, near) > 0) return near;
      }
    }
    if (hit) return hit;
    if (hit === undefined) {
      // A finger is wide, and she can be small.
      const f = 15 / s;
      for (const [a, b] of [[0, f], [f, 0], [-f, 0], [0, -f]] as const) {
        const near = this.hooks.touch(u + a, v + b);
        if (near) return near;
      }
      return undefined;
    }
    const tall = flies(this.kind) ? 130 : this.kind === "tortoise" ? 60 : 100, half = 60;
    if (Math.abs(u) > half || v > 8 || v < -tall) return undefined;
    return partAt(this.kind, (u / half) * (Math.cos(this.turn) >= 0 ? 1 : -1), -v / tall);
  }

  press(px: number, py: number) {
    const part = this.partHere(px, py);
    this.finger = { on: true, x: px, y: py, v: 0, still: 0, moved: 0, onPet: part !== undefined, t: this.t, hit: false };
    this.idle = 0;
    if (this.phase === "safe") {
      let best = 1e9, hit = "";
      for (const r of this.risks) {
        if (r.fixed) continue;
        const [x, y, k] = R.see(this.eye, ...SPOT[r.id]!);
        const d = Math.hypot(px - x, py - y) - 46 * k;
        if (d < best) {
          best = d;
          hit = r.id;
        }
      }
      if (best < 30) this.fix(hit);
      return;
    }
    if (this.phase !== "out" && this.phase !== "home") return;
    if (this.tool === "toy" && this.phase === "out") {
      if (this.way.toy === "wand") this.lead(px, py);
      else this.throwTo(px, py);
      return;
    }
    if (this.tool === "treat" && this.phase === "out") return this.offer(px, py);
    // While she runs, any touch on her or close to her counts at once.
    if (this.tool === "hand" && this.running && this.near(px, py, 60)) this.poke(px, py);
  }
  private get running() {
    return this.tag.hits > 0 && this.tag.hits < CATCH && (this.to !== null || this.hop !== null);
  }
  private near(px: number, py: number, by: number) {
    if (this.inside || this.hidden) return false;
    const [x, y, s] = this.seen();
    return Math.hypot(px - x, py - (y - (flies(this.kind) ? 62 : 44) * s)) < Math.max(by * this.eye.s, 64 * s);
  }

  /** A quick touch: she runs, and you run after her. */
  private poke(px: number, py: number) {
    const k = this.kind, g = this.tag, f = this.finger;
    f.hit = true;
    if (this.hidden || this.inside) return;
    if (this.tired >= 1) {
      this.do("look", 1.2);
      return this.hooks.say(FREE[k].back, 5);
    }
    // Pushed again while she's frightened: now she really gets away.
    if (g.held > 0 || (k !== "dog" && !this.running && this.fear > 0.36)) {
      if (k === "dog") return void this.do("roll", 1.6);
      if (k === "tortoise") return void (this.fear = 0.9);
      g.held = 0;
      g.hits = 0;
      return this.fright();
    }
    this.heart(px, py - 16, false);
    this.crumb = null;
    this.toy.held = false;
    this.toy.live = false;
    this.nice = 0;
    if (k === "tortoise") {
      // In goes the head. There's no catching game with a tortoise.
      this.to = null;
      this.act.len = 0;
      this.fear = 0.75;
      this.e.sfx("tap");
      return this.hooks.say(FREE.tortoise.chase, 5);
    }
    g.hits = g.ago > 9 ? 1 : g.hits + 1;
    g.ago = 0;
    this.e.sfx("pop");
    if (g.hits >= CATCH) return this.caught();
    if (k !== "dog") this.fear = Math.max(this.fear, 0.08 * g.hits);
    this.tired = Math.min(1, this.tired + 0.025);
    this.hooks.fun(k === "dog" ? 2 : 0.8);
    if (g.hits === 1) this.hooks.say(RUNS, 3.5);
    if (flies(k)) {
      const best = [0, 2, 3, 1].filter((i) => Math.hypot(this.perches[i]![0] - this.at.x, this.perches[i]![1] - this.at.y) > 40);
      return this.fly(this.perches[best[Math.floor(this.e.rnd() * Math.min(2, best.length))] ?? 0]!, () => this.do("look", 1));
    }
    g.legs = 2 + Math.floor(this.e.rnd() * 2);
    this.leg(px, py);
  }
  /** One dash across the room, then the next. */
  private leg(px: number, py: number) {
    const g = this.tag;
    g.legs -= 1;
    const [hx, hz] = R.floorAt(this.eye, px, py);
    const a = Math.atan2(this.at.z - hz, this.at.x - hx) + (this.e.rnd() - 0.5) * 1.4;
    let [x, z] = this.keep(this.at.x + Math.cos(a) * 200, this.at.z + Math.sin(a) * 140);
    if (Math.hypot(x - this.at.x, z - this.at.z) < 80) [x, z] = this.keep(-Math.sign(this.at.x || 1) * (60 + this.e.rnd() * 110), 215 - this.at.z + (this.e.rnd() - 0.5) * 60);
    this.walk(x, z, this.way.dash * (1 - 0.09 * g.hits), () => {
      if (g.legs > 0) return this.leg(this.at.x, this.at.y);
      // She stops and looks round: are you coming?
      this.do(this.kind === "dog" ? "bow" : this.kind === "rabbit" || this.kind === "hamster" ? "stand" : "look", 1.8);
      this.wait = 2.2;
    });
  }
  private caught() {
    const k = this.kind;
    this.to = null;
    this.hop = null;
    this.speed = 0;
    this.tag.hits = 0;
    this.got += k === "dog" ? 5 : 3;
    if (flies(k)) return this.fright();
    const [x, y, s] = this.seen();
    if (k === "dog") {
      for (let i = 0; i < 7; i++) this.heart(x + (i - 3) * 14, y - (60 + (i % 3) * 18) * s);
      this.e.sfx("good");
      this.do("roll", 2.2);
      this.wait = 2.6;
      this.tag.held = 2;
      this.hooks.fun(6);
      this.hooks.trust(1);
      return this.hooks.say(CAUGHT, 4);
    }
    // The others find it frightening, so now you make it good again.
    this.fear = 0.44;
    this.tag.held = 7;
    this.wait = 3;
    this.act.len = 0;
    this.hooks.trust(-1);
    this.hooks.fun(2);
    this.hooks.say(SCARED, 5);
  }
  /** Slow strokes after the chase: she trusts you again. */
  private calmed() {
    this.tag.held = 0;
    this.fear = 0;
    this.wait = 2;
    this.got += 2;
    this.e.sfx("good");
    this.hooks.trust(3);
    this.hooks.say(CALMED, 4);
    const [x, y, s] = this.seen();
    for (let i = 0; i < 6; i++) this.heart(x + (i - 2.5) * 14, y - (60 + (i % 3) * 18) * s);
  }
  /** A bird comes to a hand that keeps still. */
  private lure() {
    const f = this.finger, k = this.kind;
    if (!flies(k) || this.inside || this.phase !== "out" || this.tool !== "hand") return;
    if (this.guest) {
      if (f.on) return;
      this.guest = false;
      this.wait = 0.2;
      return this.fly(this.perches[0]!);
    }
    if (!f.on || f.still < 1.6 || this.hop || f.onPet || this.fear > 0.7) return;
    const z = 120;
    const [x0, y0] = R.see(this.eye, 0, 0, z), [x1] = R.see(this.eye, 100, 0, z);
    const u = 100 / (x1 - x0);
    this.guest = true;
    this.fly([(f.x - x0) * u, Math.max(0, (y0 - f.y) * u + 14), z], () => {
      if (!this.finger.on) return;
      this.fear = 0;
      this.do("look", 2);
      this.wait = 3;
      this.got += 2;
      this.e.sfx("good");
      this.hooks.trust(2);
      this.hooks.fun(2);
      this.hooks.say(ON_FINGER, 4);
      const [x, y, s] = this.seen();
      for (let i = 0; i < 4; i++) this.heart(x + (i - 1.5) * 13, y - (120 + (i % 2) * 20) * s);
    });
  }

  drag(px: number, py: number) {
    const f = this.finger;
    if (!f.on) return;
    const d = Math.hypot(px - f.x, py - f.y);
    f.moved += d;
    f.v += d * 9;
    f.still = 0;
    f.x = px;
    f.y = py;
    this.idle = 0;
    if (this.phase !== "out" && this.phase !== "home") return;
    if (this.tool === "toy") {
      if (this.way.toy === "wand") this.lead(px, py);
      return;
    }
    if (this.tool !== "hand") return;
    if (this.running && this.tag.ago > 0.6 && this.near(px, py, 44)) return this.poke(px, py);
    if (f.hit) return;
    const part = this.partHere(px, py);
    if (part === undefined || this.speed > this.way.walk * 1.3 || this.hop) return;
    f.onPet = true;
    // Rubbing hard and fast isn't stroking.
    if (f.v > 1500) return;
    const s = this.seen()[2];
    this.to = null;
    if (this.act.name !== "none" && this.act.name !== "sit") this.act.len = 0;
    this.wait = Math.max(this.wait, 1.6);
    const far = d / Math.max(0.3, s);
    const n = this.strokes.feel(this.kind, part, far);
    if (n === "nice") {
      this.nice = Math.min(1, this.nice + far * 0.013);
      this.fear = Math.max(0, this.fear - d * (this.tag.held > 0 ? 0.0035 : 0.002));
      if (this.tag.held > 0 && this.kind !== "dog" && this.fear < 0.1) this.calmed();
      this.hooks.fun(d * 0.02);
      this.hooks.trust(d * 0.0016);
      if (this.e.rnd() < d * 0.018) this.heart(px, py - 14);
      if (this.e.rnd() < d * 0.003) this.e.sfx("chirp");
    } else if (n === "fine") this.nice = Math.min(0.35, this.nice + far * 0.006);
    else if (n === "cross") {
      this.e.sfx("bad");
      this.hooks.trust(-2);
      this.hooks.say(FREE[this.kind].no, 5);
      this.stepAway();
    } else if (n === "enough") {
      this.hooks.say(this.kind === "cat" ? FREE.cat.back : FREE[this.kind].like, 4);
      this.stepAway();
    }
  }

  lift() {
    const f = this.finger;
    this.strokes.lift();
    f.on = false;
    if ((this.phase === "out" || this.phase === "home") && this.tool === "hand" && f.onPet && !f.hit && f.moved <= 14 && this.t - f.t < 0.45) return this.poke(f.x, f.y);
    // A tap on the floor calls her over.
    if (this.phase !== "out" || this.tool !== "hand" || f.moved > 14 || f.onPet || f.hit || this.hidden || this.inside || this.fear > 0.3) return;
    const [x, z] = this.floor(f.x, f.y);
    if (flies(this.kind)) return;
    if (this.tired < 1) this.walk(x, z, this.way.walk, () => this.do("look", 1.2));
  }

  private floor(px: number, py: number): [number, number] {
    const [x, z] = R.floorAt(this.eye, px, py);
    return this.keep(x, z);
  }
  /** Stays inside the room, and inside what can be seen of it. */
  private keep(x: number, z: number): [number, number] {
    const pen = this.way.place === "pen";
    const zz = clamp(z, pen ? 34 : 8, pen ? 206 : 218);
    const side = pen ? Math.min(150, R.wide(this.eye, 20) - 14) - 26 : R.wide(this.eye, zz) - (this.kind === "pony" ? 122 : this.kind === "dog" ? 90 : this.kind === "cat" ? 84 : 52) * this.way.size;
    return [clamp(x, -side, side), zz];
  }

  private throwTo(px: number, py: number) {
    if (this.inside || this.hidden || this.toy.held) return;
    if (this.tired >= 1) return this.hooks.say(FREE[this.kind].back, 4);
    const [x, z] = this.floor(px, py);
    this.toy = { x: 0, y: 40, z: -20, vx: x / 0.8, vy: 250, vz: (z + 20) / 0.8, spin: 0, held: false, live: true };
    this.e.sfx("flap");
    if (this.fear > 0.3) return;
    this.wait = 0.35;
    if (this.kind === "dog") this.e.sfx("chirp");
  }
  /** The feather on a string follows the finger. */
  private lead(px: number, py: number) {
    if (this.inside) return;
    const [x, z] = this.floor(px, py);
    this.toy = { ...this.toy, x, y: 6, z, live: true };
  }
  private offer(px: number, py: number) {
    if (this.inside) return;
    if (this.treats <= 0) return this.hooks.say(ENOUGH_TREATS, 3);
    if (this.crumb) return;
    this.treats -= 1;
    this.e.sfx("tap");
    if (flies(this.kind)) {
      const p = this.perches[0]!;
      this.crumb = { x: p[0] + 16, y: p[1] + 2, z: p[2] };
    } else {
      const [x, z] = this.floor(px, py);
      this.crumb = { x, y: 0, z };
    }
    this.wait = 0.4;
  }

  /* ---------- her ---------- */

  private do(name: string, len: number) {
    this.act = { name, t: 0, len };
  }
  private walk(x: number, z: number, v: number, then?: () => void) {
    this.to = { x, y: 0, z, v, then };
    this.act.len = 0;
  }
  private fly(to: [number, number, number], then?: () => void) {
    const from: [number, number, number] = [this.at.x, this.at.y, this.at.z];
    const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    this.hop = { from, to, t: 0, len: Math.max(0.5, d / (this.fear > 0.4 ? 270 : 190)), then };
    this.act.len = 0;
    this.e.sfx("flap");
  }
  private heart(x: number, y: number, heart = true) {
    this.pops.push({ x, y, t: 0, heart });
  }
  private stepAway() {
    const { x, z } = this.at;
    if (flies(this.kind)) return this.fly(this.perches[2]!);
    if (this.kind === "tortoise") return;
    const [nx, nz] = this.keep(x + (x > 0 ? -1 : 1) * 95, clamp(z + 70, 60, 190));
    this.walk(nx, nz, this.way.walk * 1.4);
    this.wait = 3;
  }

  /** A hand rushing at her. */
  private chase(dt: number) {
    const f = this.finger;
    f.v *= Math.exp(-dt * 7);
    f.still += dt;
    const k = this.kind;
    if (this.phase !== "out" && this.phase !== "home") return;
    if (this.inside) return;
    const [x, y, s] = this.seen();
    const d = Math.hypot(f.x - x, f.y - (y - 40 * s)) / this.eye.s;
    const rush = f.on && this.tool === "hand" && f.v > 420 && d < 170;
    if (this.hidden) {
      // Reaching into the hiding place keeps her in there.
      const near = f.on && d < 90 && this.tool === "hand";
      this.fear = clamp(this.fear + (near ? dt * 0.5 : -dt * 0.13), 0, 1);
      if (this.fear < 0.18) {
        this.hidden = false;
        this.do("look", 1);
        this.wait = 1.4;
        const [nx, nz] = this.keep(this.way.den[0] - 70, this.way.den[1] - 70);
        this.walk(nx, nz, this.way.walk * 0.7, () => this.do("look", 1.5));
      }
      return;
    }
    if (rush && !f.onPet) {
      if (k === "dog") {
        this.tag.hits = Math.max(1, this.tag.hits);
        this.wild = Math.min(1, this.wild + dt * 0.075);
        this.tired = Math.min(1, this.tired + dt * 0.012);
        if (!this.to || this.to.v < 200) this.bolt(f.x, f.y);
        this.hooks.fun(dt * 1.6);
        if (this.wild >= 1 && !this.told.chase) {
          this.told.chase = true;
          this.hooks.say(FREE.dog.chase, 5);
        }
        if (this.wild < 1 && this.e.rnd() < dt * 0.5) {
          this.got += 1;
          this.heart(x, y - 80 * s);
        }
      } else {
        const was = this.fear;
        this.fear = Math.min(1, this.fear + dt * (this.running ? 0.12 : k === "pony" ? 1.1 : 1.7));
        if (was < 0.45 && this.fear >= 0.45) this.fright();
      }
      return;
    }
    if (k === "dog") {
      if (f.still > 1.2 || !f.on) this.wild = Math.max(0, this.wild - dt * 0.16);
      if (this.wild < 0.4) this.told.chase = false;
    }
    if (this.tag.held > 0 && k !== "dog") {
      // Caught: she stays small until she's stroked, or left alone for a while.
      return;
    }
    this.fear = Math.max(0, this.fear - dt * (f.on && d < 80 && !f.onPet ? 0.02 : 0.11));
  }
  /** The dog races off, round and back again. */
  private bolt(fx: number, fy: number) {
    const [hx, hz] = R.floorAt(this.eye, fx, fy);
    const a = Math.atan2(this.at.z - hz, this.at.x - hx) + (this.e.rnd() - 0.5) * 1.5;
    let [x, z] = this.keep(this.at.x + Math.cos(a) * 190, this.at.z + Math.sin(a) * 130);
    if (Math.hypot(x - this.at.x, z - this.at.z) < 70) [x, z] = this.keep(-this.at.x * 1.1, 210 - this.at.z + this.e.rnd() * 40);
    this.walk(x, z, this.way.dash, () => {
      if (!this.finger.on || this.finger.v < 420) this.do("bow", 1.3);
    });
  }
  /** Being chased: she gets away in the way her kind does. */
  private fright() {
    const k = this.kind;
    this.fear = Math.max(this.fear, 0.9);
    this.e.sfx("bad");
    this.hooks.trust(-2);
    this.hooks.say(FREE[k].chase, 5);
    this.crumb = null;
    if (this.toy.held) this.toy.held = false;
    if (k === "tortoise") {
      this.to = null;
      return;
    }
    if (flies(k)) return this.fly(this.perches[1]!);
    if (hides(k)) {
      const [x, z] = this.way.den;
      return this.walk(x, z - 24 * this.way.den[2], this.way.dash, () => {
        this.at.z = z + 6;
        this.hidden = true;
        this.turn = -Math.PI / 2 - 0.35;
      });
    }
    const [x, z] = this.keep(this.at.x > 0 ? -170 : 170, 200);
    this.walk(x, z, this.way.dash);
  }

  step(dt: number) {
    this.t += dt;
    this.idle += dt;
    for (const r of this.risks) if (r.fixed) r.a = Math.max(0, r.a - dt * 2.6);
    this.open += (this.wide - this.open) * Math.min(1, dt * 6);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    this.nice = Math.max(0, this.nice - dt * 0.7);
    this.strokes.step(dt);
    this.tag.ago += dt;
    this.tag.held = Math.max(0, this.tag.held - dt);
    if (this.tag.ago > 9) this.tag.hits = 0;
    this.lure();
    if (this.phase === "out" || this.phase === "home") {
      this.chase(dt);
      if (!this.inside && !this.hidden) this.tired = Math.min(1, this.tired + dt / 110);
      if (this.tired >= 1 && !this.told.tired && this.phase === "out") {
        this.told.tired = true;
        this.hooks.say(FREE[this.kind].back, 5);
      }
    }
    const l = this.later;
    if (l && (l.t -= dt) <= 0) {
      this.later = null;
      l.f();
    }
    this.act.t += dt;
    this.stepToy(dt);
    this.move(dt);
    if ((this.phase === "out" || this.phase === "home") && !this.to && !this.hop && !this.hidden && (this.wait -= dt) <= 0) this.think();
    this.mood = this.feeling();
    this.pose_(dt);
  }

  private feeling(): Mood {
    if (this.hidden) return "hiding";
    if (this.tag.held > 0 && this.kind !== "dog") return "caught";
    if (this.fear > 0.35) return "scared";
    if (this.running) return "happy";
    if (this.strokes.cross > 0.45) return "cross";
    if (this.wild > 0.85) return "wild";
    if (this.nice > 0.25) return "loving";
    if (this.tired >= 1) return "tired";
    if (this.toy.live || this.wild > 0.2) return "happy";
    return this.act.t < this.act.len || this.to ? "busy" : "calm";
  }

  /** What she does next when nothing is going on. */
  private think() {
    const r = this.e.rnd;
    const k = this.kind;
    const w = this.way;
    if (this.act.t < this.act.len) return;
    if (this.phase === "home") return this.goHome();
    if (this.inside && !flies(k)) {
      const [x, z] = w.home;
      return this.walk(x + 10, z - 95, w.walk * 0.7, () => void (this.inside = false));
    }
    if (this.inside) {
      // Birds come out when they feel like it.
      this.fly(this.perches[3]!, () => {
        this.inside = false;
        this.do("look", 1);
        this.wait = 1.6;
      });
      return;
    }
    if (this.guest) return void (this.wait = 0.4);
    if (this.finger.on && this.finger.onPet && this.nice > 0.05) return void (this.wait = 0.4);
    if (this.fear > 0.3) return void (this.wait = 0.5);
    if (this.crumb) return this.toTreat();
    if (this.toy.live && this.tired < 1) return this.toToy();
    this.wait = 0.8 + r() * 1.8;
    if (this.tired >= 1) return this.do(flies(k) ? "groom" : k === "pony" ? "look" : "down", 3);
    if (flies(k)) {
      if (r() < 0.4) return this.fly(this.perches[Math.floor(r() * 4)]!, () => this.do("look", 1));
      return this.do(r() < 0.5 ? "groom" : "look", 1.6);
    }
    if (r() < 0.55) {
      const [x, z] = this.keep((r() * 2 - 1) * 170, 20 + r() * 180);
      return this.walk(x, z, w.walk, () => {
        const eats = k === "tortoise" || k === "pony" || ((k === "rabbit" || k === "guinea") && w.place !== "room");
        this.do(eats ? "eat" : r() < 0.4 ? "groom" : "look", eats ? 2.8 : 1.6);
      });
    }
    const does: Record<string, string[]> = { dog: ["sit", "bow", "scratch", "speak"], cat: ["sit", "groom", "stretch"], rabbit: ["stand", "groom", "flop"], guinea: ["groom", "speak"], hamster: ["stand", "groom"], tortoise: ["eat", "groom"], pony: ["eat", "groom", "scratch"] };
    const list = does[k] ?? ["look"];
    this.do(list[Math.floor(r() * list.length)]!, 1.8);
  }

  private toTreat() {
    const c = this.crumb!;
    if (flies(this.kind)) {
      const p = this.perches[0]!;
      const eat = () => {
        this.do("eat", 1.8);
        this.wait = 1.8;
        this.ate();
      };
      if (Math.hypot(this.at.x - p[0], this.at.y - p[1]) < 5) eat();
      else this.fly(p, eat);
      return;
    }
    const s = this.at.x <= c.x ? 1 : -1;
    const [x, z] = this.keep(c.x - s * 44 * this.way.size, c.z);
    this.walk(x, z, this.way.walk * 1.35, () => {
      this.turn = s > 0 ? -0.35 : -(Math.PI - 0.35);
      this.do("eat", 1.9);
      this.wait = 1.9;
      this.ate();
    });
  }
  private ate() {
    this.got += 1;
    this.fear = Math.max(0, this.fear - 0.2);
    this.hooks.trust(1);
    this.e.sfx("crunch");
    const [x, y, s] = this.seen();
    this.heart(x, y - 80 * s);
    this.later = { t: 0.9, f: () => void (this.crumb = null) };
  }

  private toToy() {
    const y = this.toy;
    const s = this.at.x <= y.x ? 1 : -1;
    if (this.way.toy === "wand") {
      // Low and slow, then the pounce.
      const d = Math.hypot(y.x - this.at.x, y.z - this.at.z);
      if (d > 105) {
        const f = 1 - 84 / d;
        return this.walk(this.at.x + (y.x - this.at.x) * f, this.at.z + (y.z - this.at.z) * f, this.way.walk * 1.3, () => void (this.wait = 0.5));
      }
      const x = y.x - s * 30, z = y.z;
      this.walk(x, z, this.way.dash, () => {
        const near = Math.hypot(this.toy.x - this.at.x, this.toy.z - this.at.z) < 58;
        this.do("paw", 0.9);
        this.wait = 0.9;
        this.tired = Math.min(1, this.tired + 0.02);
        if (!near) return;
        this.got += 1;
        this.hooks.fun(1.5);
        this.e.sfx("pop");
        const [hx, hy, hs] = this.seen();
        this.heart(hx, hy - 80 * hs);
      });
      return;
    }
    if (y.y > 26 && this.kind === "dog") return void (this.wait = 0.1);
    if (flies(this.kind)) {
      // Down to the floor for it, then a push with the beak.
      const [x, z] = this.keep(y.x - s * 26, y.z);
      if (this.at.y > 1 || Math.hypot(x - this.at.x, z - this.at.z) > 90) return this.fly([x, 0, z], () => void (this.wait = 0.1));
      return this.nudge(s);
    }
    const fast = this.kind === "dog" ? this.way.dash : this.way.walk * 1.5;
    const [x, z] = this.keep(y.x - s * (this.kind === "dog" ? 30 : 42) * this.way.size, y.z);
    if (Math.hypot(x - this.at.x, z - this.at.z) > 9) {
      return this.walk(x, z, fast, () => {
        if (Math.hypot(this.toy.x - this.at.x, this.toy.z - this.at.z) > 70) return void (this.wait = 0);
        if (this.kind === "dog") this.fetch();
        else this.nudge(s);
      });
    }
    if (this.kind === "dog") this.fetch();
    else this.nudge(s);
  }
  private fetch() {
    this.toy.held = true;
    this.e.sfx("crunch");
    this.walk(clamp(this.at.x * 0.3, -60, 60), 14, this.way.dash * 0.8, () => {
      this.toy.held = false;
      this.toy.live = false;
      this.score();
      this.do("bow", 1.4);
      this.wait = 1.6;
    });
  }
  private nudge(s: number) {
    this.turn = s > 0 ? -0.3 : -(Math.PI - 0.3);
    this.do(flies(this.kind) ? "eat" : "boop", 0.9);
    this.wait = 1.4;
    this.later = { t: 0.42, f: () => {
      this.toy.vx = s * (this.kind === "tortoise" ? 46 : 105);
      this.toy.vz = (this.e.rnd() - 0.5) * 60;
      this.toy.vy = 40;
      this.score();
    } };
  }
  private score() {
    this.got += 1;
    this.tired = Math.min(1, this.tired + (this.kind === "dog" ? 0.05 : 0.03));
    this.hooks.fun(3);
    this.e.sfx("good");
    const [x, y, s] = this.seen();
    this.heart(x, y - 80 * s);
  }

  private goHome() {
    if (this.fear > 0.22) return void (this.wait = 0.5);
    const [x, z] = this.way.home;
    const done = () => {
      this.inside = true;
      this.wide = 0;
      this.phase = "over";
      this.left = 1;
      this.over = true;
      this.hooks.trust(3);
      this.hooks.say(HOME_SAFE, 4);
      const [px, py, s] = this.seen();
      for (let i = 0; i < 6; i++) this.heart(px + (i - 2.5) * 13, py - (70 + (i % 3) * 16) * s);
    };
    if (flies(this.kind)) return this.fly([x, 62 + this.perchUp, z], done);
    const soft = this.kind === "dog" || this.kind === "cat";
    const v = this.way.walk * (this.tired >= 1 ? 0.9 : 1.15);
    if (soft) return this.walk(x, z, v, () => {
      this.turn = -0.6;
      this.do("down", 1e6);
      done();
    });
    this.walk(x, z - 78, v, () => this.walk(x, z, v * 0.8, () => {
      this.turn = -Math.PI / 2 + 0.3;
      done();
    }));
  }

  private stepToy(dt: number) {
    const y = this.toy;
    if (!y.live || y.held || this.way.toy === "wand") return;
    y.vy -= 620 * dt;
    y.x += y.vx * dt;
    y.y += y.vy * dt;
    y.z += y.vz * dt;
    y.spin += (y.vx * dt) / 11;
    if (y.y < 0) {
      y.y = 0;
      if (y.vy < -90) this.e.sfx("tap");
      y.vy = y.vy < -70 ? -y.vy * 0.45 : 0;
      y.vx *= 0.72;
      y.vz *= 0.72;
    }
    if (y.y <= 0.5) {
      y.vx *= Math.exp(-dt * 1.6);
      y.vz *= Math.exp(-dt * 1.6);
    }
    const [x, z] = this.keep(y.x, y.z);
    if (x !== y.x) y.vx *= -0.6;
    if (z !== y.z && y.z > 30) y.vz *= -0.6;
    y.x = x;
    if (y.z > 0) y.z = z;
  }

  private move(dt: number) {
    const h = this.hop;
    if (h) {
      h.t += dt;
      const k = Math.min(1, h.t / h.len), s = k * k * (3 - 2 * k);
      const [dx, dy, dz] = [h.to[0] - h.from[0], h.to[1] - h.from[1], h.to[2] - h.from[2]];
      this.at = { x: h.from[0] + dx * s, y: h.from[1] + dy * s + Math.sin(k * Math.PI) * 34, z: h.from[2] + dz * s };
      this.face(Math.atan2(dz, dx), dt * 9);
      if (this.e.rnd() < dt * 7) this.e.sfx("flap");
      if (k >= 1) {
        this.hop = null;
        this.wait = 0.8;
        h.then?.();
      }
      return;
    }
    const g = this.to;
    if (!g) {
      this.speed *= Math.exp(-dt * 9);
      // Standing about, she turns so that you can see her.
      if (!this.hidden && !(this.inside && this.phase !== "over")) this.face(Math.cos(this.turn) >= 0 ? -0.55 : -(Math.PI - 0.55), dt * 2.2);
      return;
    }
    const dx = g.x - this.at.x, dz = g.z - this.at.z, d = Math.hypot(dx, dz);
    const want = Math.min(g.v, 30 + d * 3.2);
    this.speed += (want - this.speed) * Math.min(1, dt * 7);
    const aim = Math.atan2(dz, dx);
    this.face(aim, dt * (g.v > 150 ? 11 : this.kind === "tortoise" ? 2.4 : 7));
    let off = Math.abs(((aim - this.turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (!Number.isFinite(off)) off = 0;
    const go = this.speed * dt * Math.max(0.12, Math.cos(Math.min(1.5, off)));
    if (d <= Math.max(3, go)) {
      this.at.x = g.x;
      this.at.z = g.z;
      this.to = null;
      this.wait = Math.max(this.wait, 0.05);
      g.then?.();
      return;
    }
    this.at.x += (dx / d) * go;
    this.at.z += (dz / d) * go;
  }
  /** Turns her towards `a` by the shorter way. */
  private face(a: number, by: number) {
    const d = ((a - this.turn + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
    this.turn += clamp(d, -by, by);
    if (this.turn > Math.PI) this.turn -= Math.PI * 2;
    if (this.turn < -Math.PI) this.turn += Math.PI * 2;
  }

  private pose_(dt: number) {
    const k = this.kind, t = this.t, o = this.q;
    const q: Pose = { ...POSE };
    const a = this.act, on = a.t < a.len;
    const go = this.to !== null && this.speed > 6;
    if ((this.blink -= dt) < 0) this.blink = 2 + this.e.rnd() * 3.5;
    q.eye = this.blink < 0.13 ? 0 : 1;
    q.squash = Math.sin(t * 2.4) * 0.12;
    const x: Extra = { zoom: 1, prop: "" };
    const kk = a.len ? a.t / a.len : 0;
    if (flies(k)) this.perched(q, on ? a.name : "none", a.t);
    else moveBeast(k, q, on ? a.name : "none", a.t, a.len > 1e5 ? 0.5 : kk, t, x);
    if (a.name === "bow" && on) {
      q.dip = 0.62;
      q.lean = 0.16;
      q.foot = 0.34;
      q.tail = Math.sin(t * 22) * 0.7;
    }
    if (go) {
      const run = clamp((this.speed / this.way.dash) * 1.15, k === "rabbit" ? 0.7 : 0.45, 1);
      q.run = run;
      q.step = o.step + this.speed * this.way.pace * dt;
      if (k === "rabbit") q.y -= Math.abs(Math.sin(q.step * 0.5)) * 14 * run;
      if (k === "dog" && this.speed > 120) q.tail = Math.sin(t * 16) * 0.5;
      // A cat stalks low.
      if (k === "cat" && this.toy.live && this.speed < 110) {
        q.hy += 9;
        q.lie = 0.22;
      }
    } else q.step = o.step;
    if (this.hop) {
      q.open = 1;
      q.flap = Math.sin(t * 34);
      q.lean = 0.5;
      q.run = 0;
    }
    if (!go && !this.hop) nicePose(k, q, this.nice, t);
    if (!this.hop) crossPose(k, q, Math.max(this.strokes.cross, k === "tortoise" ? this.fear * 1.6 : go ? 0 : this.fear), t);
    if (this.tag.held > 0 && k !== "dog" && !go) {
      // Caught: she makes herself small.
      if (k === "pony") q.dip = Math.max(q.dip, 0.2);
      else q.lie = Math.max(q.lie, 0.75);
      q.squash = Math.sin(t * 9) * 0.35;
    }
    if (this.hidden) {
      q.lie = 0.8;
      q.eye = 1;
      q.squash = Math.sin(t * 9) * 0.4; // breathing fast
    }
    if (this.fear > 0.35 && flies(k)) q.squash = Math.sin(t * 13) * 0.6;
    if (this.tired >= 1 && !go) q.beak = Math.max(q.beak, k === "dog" ? 0.3 + Math.sin(t * 9) * 0.12 : 0);
    const m = 1 - Math.exp(-dt * (go || this.hop ? 24 : 11));
    for (const f of ["lean", "head", "hx", "hy", "y", "fluff", "open", "flap", "eye", "beak", "foot", "tail", "squash", "sit", "lie", "rear", "dip", "run"] as const) o[f] += (q[f] - o[f]) * m;
    o.roll = q.roll;
    o.step = q.step;
    o.turn = this.turn;
    o.face = Math.cos(this.turn) >= 0 ? 1 : -1;
    o.look = 0.3;
    o.doze = 0;
  }
  private perched(q: Pose, act: string, a: number) {
    const ground = this.at.y < 1;
    q.lean = ground ? 0.5 : 0;
    q.head = ground ? -0.3 : Math.sin(this.t * 0.9) * 0.14;
    if (act === "eat") {
      q.lean = 1.1 + Math.abs(Math.sin(a * 7.5)) * 0.2;
      q.head = 0.38;
    } else if (act === "groom") {
      q.head = 0.75 + Math.sin(a * 12) * 0.14;
      q.fluff = 0.5;
      q.hx = -6;
      q.hy = 6;
    }
  }

  /* ---------- drawing ---------- */

  draw(g: Ctx, w: number, h: number, t: number) {
    const e = (this.eye = R.eyeFor(w, h));
    const { place } = this.way;
    const d = g.getTransform().a;
    const key = `${w}x${h}x${d}`;
    if (key !== this.roomKey) {
      this.roomKey = key;
      const c = this.room ?? document.createElement("canvas");
      const k = Math.min(d, 2);
      c.width = Math.ceil(w * k);
      c.height = Math.ceil(h * k);
      const rg = c.getContext("2d");
      if (rg) {
        rg.setTransform(k, 0, 0, k, 0, 0);
        rg.lineCap = "round";
        R.paintPlace(rg, e, place, this.hooks.clock);
        this.room = c;
      }
      // Her home has to fit on the screen too.
      const [hx, hz] = WAYS[this.kind as Exclude<Kind, "fish">].home, dn = this.way.den;
      const x = Math.max(hx, -(R.wide(e, hz) - (this.kind === "cat" ? 84 : 72)));
      if (this.inside && !this.to) this.at.x = x;
      this.way = { ...this.way, home: [x, hz], den: [Math.min(dn[0], R.wide(e, dn[1]) - 58 * dn[2]), dn[1], dn[2]] };
    }
    if (this.room) g.drawImage(this.room, 0, 0, w, h);
    const risk = (id: string) => this.risks.find((r) => r.id === id);
    if (place === "room" || place === "pen") {
      R.drawDoor(g, e, place, risk("door")?.a ?? 0);
      R.drawPane(g, e, risk("window")?.a ?? 0, t);
      const fan = risk("fan");
      if (fan) R.drawFan(g, e, (this.spin += fan.a * 0.2));
    } else R.drawDoor(g, e, place, risk("gate")?.a ?? 0);
    if (place === "pen") R.drawPen(g, e, false, 0);

    const list: { z: number; f: () => void }[] = [];
    const [hx, hz] = this.way.home;
    const food = this.phase === "home" || this.phase === "over";
    list.push({ z: hz + 30, f: () => R.drawHome(g, e, this.kind, hx, hz, false, this.open, food) });
    list.push({ z: hz - 37, f: () => R.drawHome(g, e, this.kind, hx, hz, true, this.open, food) });
    const [dx, dz, ds] = this.way.den;
    if (hides(this.kind)) list.push({ z: dz, f: () => R.drawDen(g, e, this.kind, dx, dz, ds, this.hidden, () => this.drawPet(g)) });
    if (flies(this.kind)) list.push({ z: this.perches[0]![2] + 2, f: () => R.drawStand(g, e, ...this.perches[0]!) });
    if (!this.hidden) list.push({ z: this.at.z, f: () => this.drawPet(g) });
    for (const r of this.risks) {
      if (r.a <= 0 || ["door", "window", "gate", "fan", "gap"].includes(r.id)) continue;
      const [x, , z] = SPOT[r.id]!;
      list.push({ z, f: () => {
        g.save();
        g.globalAlpha = Math.min(1, r.a * 1.4);
        g.translate(0, (1 - r.a) * -26);
        R.drawRisk(g, e, r.id, x, z, t);
        g.restore();
      } });
    }
    const c = this.crumb;
    if (c) list.push({ z: c.z - 1, f: () => {
      const [x, y, k] = R.see(e, c.x, c.y, c.z);
      drawThing(g, this.hooks.treat, x, y - 9 * k, 0.72 * k);
    } });
    if (this.toy.live && !this.toy.held) list.push({ z: this.toy.z - 1, f: () => this.drawToy(g, e, t) });
    list.sort((a, b) => b.z - a.z);
    for (const l of list) l.f();
    if (place === "pen") R.drawPen(g, e, true, risk("gap")?.a ?? 0);
    if (this.phase === "safe") this.drawRings(g, e, t);
    this.drawHand(g, t);
    for (const p of this.pops) {
      const s = 1 + p.t * 0.5;
      g.globalAlpha = 1 - p.t;
      drawHeart(g, p.x, p.y - p.t * 46, 8 * s);
      g.globalAlpha = 1;
    }
  }
  private spin = 0;

  private drawPet(g: Ctx) {
    const [x, y, s] = this.seen();
    if (flies(this.kind) && !this.inside) {
      const under = this.at.y > 3;
      R.shadow(g, this.eye, this.at.x, this.at.z, 24 * this.way.size * (under ? 1.4 : 1), 12, under ? 0.16 : 0.34);
    }
    g.save();
    const [hx, hz] = this.way.home;
    if (this.at.z > hz - (this.kind === "pony" ? 60 : 38) && Math.abs(this.at.x - hx) < 30) R.clipHome(g, this.eye, this.kind, hx, hz);
    g.translate(x, y);
    this.e.pet(g, this.q, s);
    g.restore();
    if (this.toy.held) {
      const k = Math.cos(this.turn);
      drawBall(g, x + k * 62 * s, y - 62 * s + Math.sin(this.turn) * -8 * s, 9.5 * s, 0);
    }
  }
  private drawToy(g: Ctx, e: R.Eye, t: number) {
    const y = this.toy;
    const [x, sy, k] = R.see(e, y.x, y.y, y.z);
    R.shadow(g, e, y.x, y.z, 13, 8, 0.36);
    if (this.way.toy === "wand") {
      g.strokeStyle = "rgba(90,70,50,.8)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, sy - 14 * k);
      g.quadraticCurveTo(x + 26, sy - 120 * k, x + 60 * k, sy - 190 * k);
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = "#a9804f";
      g.beginPath();
      g.moveTo(x + 60 * k, sy - 190 * k);
      g.lineTo(x + 130 * k, sy - 120 * k);
      g.stroke();
      return drawThing(g, "feather", x, sy - 14 * k, 0.85 * k, Math.sin(t * 7) * 0.4);
    }
    if (this.way.toy === "willow") return drawThing(g, "willow", x, sy - 12 * k, 0.72 * k, y.spin);
    const r = this.kind === "pony" ? 24 : this.kind === "dog" ? 11 : this.kind === "budgie" ? 7 : 10;
    drawBall(g, x, sy - r * k, r * k, y.spin);
  }
  /** After a while, the things that aren't safe light up. */
  private drawRings(g: Ctx, e: R.Eye, t: number) {
    const a = clamp((this.idle - 5) * 0.8, 0, 1);
    if (!a) return;
    for (const r of this.risks) {
      if (r.fixed) continue;
      const [x, y, k] = R.see(e, ...SPOT[r.id]!);
      g.globalAlpha = a * (0.65 + Math.sin(t * 5) * 0.35);
      g.lineWidth = 4;
      g.strokeStyle = "#e0332b";
      g.beginPath();
      g.arc(x, Math.max(30, y), Math.max(24, 46 * k), 0, 7);
      g.stroke();
      g.globalAlpha = 1;
    }
  }
  private drawHand(g: Ctx, t: number) {
    const f = this.finger;
    if (!f.on || this.tool !== "hand" || (this.phase !== "out" && this.phase !== "home")) return;
    const fast = clamp((f.v - 300) / 500, 0, 1);
    g.strokeStyle = fast > 0.4 && this.kind !== "dog" ? "rgba(224,51,43,.75)" : "rgba(255,255,255,.85)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(f.x, f.y, 19 + Math.sin(t * 8) * 1.6 + fast * 7, 0, 7);
    g.stroke();
  }
}

function drawBall(g: Ctx, x: number, y: number, r: number, spin: number) {
  g.save();
  g.translate(x, y);
  g.rotate(spin);
  ["#e2574c", "#f3b43f", "#3f86c6", "#4aa564"].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
    g.fill();
  });
  g.rotate(-spin);
  const l = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  l.addColorStop(0, "rgba(255,255,255,.6)");
  l.addColorStop(0.4, "rgba(255,255,255,0)");
  l.addColorStop(1, "rgba(30,10,0,.42)");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  g.restore();
}
function drawHeart(g: Ctx, x: number, y: number, r: number) {
  g.fillStyle = "#e2504a";
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r);
  g.fill();
}
