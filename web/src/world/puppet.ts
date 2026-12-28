/** The pet in 3D, drawn to a canvas of its own and laid into the picture where the flat one would be. */
import type { Dress } from "../game/looks";
import type { Pose } from "../game/art";
import type { Animal } from "./body";
import type { M4, V3 } from "./math";

type Ctx = CanvasRenderingContext2D;
type Maker = (d: Dress, young: boolean) => Animal;

const MAKERS: Record<string, () => Promise<Maker>> = {
  dog: () => import("./dog").then((m) => m.makeDog),
  cat: () => import("./cat").then((m) => m.makeCat),
  rabbit: () => import("./rabbit").then((m) => m.makeRabbit),
  hamster: () => import("./hamster").then((m) => m.makeHamster),
  guinea: () => import("./guinea").then((m) => m.makeGuinea),
  pony: () => import("./pony").then((m) => m.makePony),
  tortoise: () => import("./tortoise").then((m) => m.makeTortoise),
  fish: () => import("./fish").then((m) => m.makeFish),
  budgie: () => import("./budgie").then((m) => m.makeBudgie),
  parrot: () => import("./parrot").then((m) => m.makeParrot),
};

/** Times this, an animal as big as the sculptor made it is as big as the room needs it. */
const SCALE: Record<string, number> = { dog: 1.8, cat: 1.85, rabbit: 2.1, hamster: 2.3, guinea: 2.2, pony: 1.75, tortoise: 2, fish: 1, budgie: 1, parrot: 1 };
/** How far she steps up to the bowl when she eats, so that her mouth is in it. */
const STEP: Record<string, number> = { dog: 4, cat: 30, rabbit: 17, guinea: 8, pony: 0 };
/** How high the eye is that looks at her. */
const EYE: Record<string, number> = { fish: 6, budgie: 84, parrot: 84 };
const FAR = 430;

/** One point in eight, enough to know where she is and what a finger is on. */
interface Dots {
  n: number;
  /** So many of them are on her coat; the rest are whiskers and the like. */
  skin: number;
  pos: Float32Array;
  bone: Uint8Array;
}

interface Doll {
  key: string;
  kind: string;
  animal: Animal;
  dots: Dots;
  /** Where the dots are on the picture, x and y, in the units of her pose. */
  seen: Float32Array;
  /** How near each of them is to us. */
  deep: Float32Array;
  reach: number;
  tall: number;
  half: number;
  /** Where dirt sits on her, as dots. */
  places?: number[];
}

const REST: Pose = { x: 0, y: 0, face: 1, lean: 0, head: 0, hx: 0, hy: 0, fluff: 0, open: 0, flap: 0, eye: 1, beak: 0, foot: 0, tail: 0, squash: 0, sit: 0, lie: 0, rear: 0, dip: 0, roll: 0, run: 0, step: 0, swim: 0 };

function dotsOf(a: Animal): Dots {
  const pos: number[] = [], bone: number[] = [];
  for (const { coat } of a.coats) {
    const s = coat.skin;
    for (let i = 0; i < s.n; i += 8) {
      let b = 0;
      for (let k = 1; k < 4; k++) if (s.hold[i * 4 + k]! > s.hold[i * 4 + b]!) b = k;
      pos.push(s.pos[i * 3]!, s.pos[i * 3 + 1]!, s.pos[i * 3 + 2]!);
      bone.push(s.bone[i * 4 + b]!);
    }
  }
  const skin = bone.length;
  for (const { s } of a.solids) {
    for (let i = 0; i < s.pos.length / 3; i += 8) {
      pos.push(s.pos[i * 3]!, s.pos[i * 3 + 1]!, s.pos[i * 3 + 2]!);
      bone.push(s.how[i * 4 + 3]!);
    }
  }
  return { n: bone.length, skin, pos: new Float32Array(pos), bone: new Uint8Array(bone) };
}

/** Puts every dot where she holds it now, as the eye sees it. Answers left, right, bottom and top. */
function lay(d: Dots, out: Float32Array, bones: M4[], place: M4, high: number, times: (a: M4, b: M4) => M4, deep?: Float32Array): [number, number, number, number] {
  const all = bones.map((b) => times(place, b));
  let l = 1e9, r = -1e9, b = 1e9, t = -1e9;
  for (let i = 0; i < d.n; i++) {
    const m = all[d.bone[i]!] ?? all[0]!;
    const x = d.pos[i * 3]!, y = d.pos[i * 3 + 1]!, z = d.pos[i * 3 + 2]!;
    const k = FAR / Math.max(60, FAR - (m[2]! * x + m[6]! * y + m[10]! * z + m[14]!));
    const X = (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) * k;
    const Y = high + (m[1]! * x + m[5]! * y + m[9]! * z + m[13]! - high) * k;
    if (deep) deep[i] = k;
    out[i * 2] = X;
    out[i * 2 + 1] = Y;
    if (X < l) l = X;
    if (X > r) r = X;
    if (Y < b) b = Y;
    if (Y > t) t = Y;
  }
  return [l, r, b, t];
}

/** Everything that needs the card in the phone that draws 3D. There is one for the whole game. */
class Studio {
  canvas = document.createElement("canvas");
  ok = false;
  private kit?: { gl: typeof import("./gl"); body: typeof import("./body"); math: typeof import("./math") };
  private easel?: import("./gl").Easel;

  async open() {
    const [gl, body, math] = await Promise.all([import("./gl"), import("./body"), import("./math")]);
    this.kit = { gl, body, math };
    this.canvas.addEventListener?.("webglcontextlost", (e) => {
      e.preventDefault();
      this.ok = false;
    });
    this.canvas.addEventListener?.("webglcontextrestored", () => this.light());
    this.light();
  }

  private light() {
    const how = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "default" } as const;
    try {
      const gl = this.canvas.getContext("webgl", how) as WebGLRenderingContext | null;
      if (!gl || !this.kit) return;
      this.easel = new this.kit.gl.Easel(gl);
      this.ok = true;
    } catch {
      this.ok = false;
    }
  }

  get math() {
    return this.kit!.math;
  }

  drop(a: Animal) {
    if (!this.easel) return;
    for (const c of a.coats) this.easel.drop(c.coat);
    for (const s of a.solids) this.easel.drop(s.s);
  }

  /** Draws her on the canvas, `w` by `h` dots, showing only the window she is in. */
  shoot(a: Animal, held: ReturnType<Animal["pose"]>, win: [number, number, number, number], high: number, w: number, h: number, fine: number, mud?: import("./gl").Mud) {
    const { easel, kit } = this;
    if (!easel || !kit) return;
    if (this.canvas.width < w || this.canvas.height < h) {
      this.canvas.width = Math.max(this.canvas.width, w);
      this.canvas.height = Math.max(this.canvas.height, h);
    }
    const eye: V3 = [0, high, FAR];
    easel.begin(w, h);
    kit.body.show({ easel, eye, cam: kit.math.windowed(...win, eye, 50, 1200), lamp: kit.gl.DAYLIGHT, mud }, a, held.bones, held.place, held.open, held.puff, fine);
  }
}

let studio: Studio | undefined;
let opening: Promise<Studio> | undefined;
const inStudio = () =>
  (opening ??= (async () => {
    const s = new Studio();
    await s.open();
    studio = s;
    return s;
  })());

/** What finger is on: which bone, and how high up her that is, 0 to 1. */
export interface Touch {
  bone: number;
  high: number;
  near: number;
}

export class Puppet {
  private dolls: Doll[] = [];
  private want_ = "";
  private busy = false;
  private next?: () => void;
  private now?: Doll;
  private shown = 0;
  private last = 0;
  private pace = 16;
  private slow = 0;
  /** 0 is the best picture; each step up is lighter work for the phone. */
  private ease = 0;
  private box: [number, number, number, number] = [0, 0, 0, 0];
  private at: [number, number] = [0, 0];

  /** Asks for this pet. She is there a moment later; until then the flat one stands in. */
  want(kind: string, dress: Dress, young: boolean, key: string) {
    if (key === this.want_) return;
    this.want_ = key;
    const had = this.dolls.find((d) => d.key === key);
    if (had) {
      this.now = had;
      return;
    }
    if (this.now && this.now.kind !== kind) {
      this.now = undefined;
      this.shown = 0;
    }
    this.next = () => void this.make(kind, { ...dress }, young, key);
    if (!this.busy) this.pull();
  }

  private pull() {
    const go = this.next;
    this.next = undefined;
    if (go) {
      this.busy = true;
      go();
    }
  }

  private async make(kind: string, dress: Dress, young: boolean, key: string) {
    try {
      const s = await inStudio();
      const maker = s.ok ? await MAKERS[kind]?.() : undefined;
      // A breath, so that a tap shows before the work starts.
      await new Promise((r) => setTimeout(r, 40));
      if (maker && this.want_ === key) {
        const animal = maker(dress, young);
        const dots = dotsOf(animal);
        const doll: Doll = { key, kind, animal, dots, seen: new Float32Array(dots.n * 2), deep: new Float32Array(dots.n), reach: 0, tall: 0, half: 0 };
        this.size(doll, s);
        this.dolls.unshift(doll);
        for (const old of this.dolls.splice(4)) s.drop(old.animal);
        this.now = doll;
      }
    } catch {
      // No 3D on this phone: the flat pet stays.
    }
    this.busy = false;
    this.pull();
  }

  private size(d: Doll, s: Studio) {
    const k = SCALE[d.kind] ?? 1;
    const at = (p: Partial<Pose>) => {
      const h = d.animal.pose({ ...REST, ...p }, 0);
      return lay(d.dots, d.seen, h.bones, h.place, EYE[d.kind] ?? 95, s.math.times);
    };
    at({ dip: 1 });
    let front = 0;
    for (let i = 0; i < d.dots.skin; i++) front = Math.max(front, d.seen[i * 2]!);
    d.reach = (front - 3) * k;
    d.tall = at({ sit: 1 })[3] * k;
    const [l, r] = at({});
    d.half = Math.max(-l, r) * k;
  }

  get ready() {
    return !!this.now && !!studio?.ok;
  }

  /** How far in front of her middle her mouth is when she eats, and how high her head is when she sits. */
  get reach() {
    return this.now && this.shown > 0 ? this.now.reach : undefined;
  }
  get tall() {
    return this.now && this.shown > 0 ? this.now.tall : undefined;
  }

  /** How much of her is there already, 0 to 1. */
  get here() {
    return this.ready ? this.shown : 0;
  }

  paint(g: Ctx, was: Pose, t: number): boolean {
    const d = this.now, s = studio;
    if (!d || !s?.ok) return false;
    const k = SCALE[d.kind] ?? 1;
    const high = EYE[d.kind] ?? 95;
    const q: Pose = { ...was, y: was.y + was.dip * (STEP[d.kind] ?? 0) };
    const p: Pose = { ...q, x: 0, y: 0, hx: q.hx / k, hy: q.hy / k, squash: q.squash / k };
    const held = d.animal.pose(p, t);
    const [l, r, b, top] = lay(d.dots, d.seen, held.bones, held.place, high, s.math.times, d.deep);
    const m = 9;
    const win: [number, number, number, number] = [l - m, r + m, b - m, top + m];
    const f = g.getTransform();
    const dots = Math.hypot(f.a, f.b) * k * [1.5, 1.15, 0.85, 0.65][this.ease]!;
    let w = (win[1] - win[0]) * dots, h = (win[3] - win[2]) * dots;
    const less = Math.min(1, 1100 / Math.max(w, h));
    w = Math.max(8, Math.round(w * less));
    h = Math.max(8, Math.round(h * less));
    s.shoot(d.animal, held, win, high, w, h, [1, 0.8, 0.6, 0.4][this.ease]!, this.dirt(d));
    this.time();
    this.box = [win[0] * k + q.x, -win[3] * k + q.y, (win[1] - win[0]) * k, (win[3] - win[2]) * k];
    this.at = [q.x, q.y];
    const clear = g.globalAlpha;
    g.globalAlpha = clear * this.shown;
    g.imageSmoothingQuality = "high";
    // The canvas only ever grows; she is in its bottom left corner.
    g.drawImage(s.canvas, 0, s.canvas.height - h, w, h, ...this.box);
    g.globalAlpha = clear;
    this.shown = Math.min(1, this.shown + 0.12);
    return true;
  }

  /** The soft dark patch under her. */
  shade(g: Ctx, q: Pose) {
    const d = this.now;
    if (!d) return;
    const side = Math.abs(q.face);
    const rx = d.half * (0.42 + 0.5 * side), ry = d.half * (0.2 + 0.1 * (1 - side));
    const up = Math.min(1, Math.max(0, -q.y) / 90);
    g.save();
    g.translate(q.x, 3);
    g.scale(rx * (1 - up * 0.3), ry * (1 - up * 0.3));
    const c = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    c.addColorStop(0, `rgba(30,16,6,${0.5 - up * 0.3})`);
    c.addColorStop(0.55, `rgba(30,16,6,${0.26 - up * 0.16})`);
    c.addColorStop(1, "rgba(30,16,6,0)");
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.restore();
  }

  /** Slow phones get a lighter picture rather than a jerky one. */
  private time() {
    const now = performance.now();
    const gap = now - this.last;
    this.last = now;
    if (gap > 200 || gap < 1) return;
    this.pace += (gap - this.pace) * 0.05;
    this.slow = this.pace > 30 ? this.slow + 1 : 0;
    if (this.slow > 60 && this.ease < 3) {
      this.ease++;
      this.slow = 0;
      this.pace = 20;
    }
  }

  /** What a finger at x, y touches, both in the units of her pose. */
  touch(x: number, y: number): Touch | undefined {
    const d = this.now;
    if (!d || this.shown <= 0) return undefined;
    const k = SCALE[d.kind] ?? 1;
    const X = (x - this.at[0]) / k, Y = (this.at[1] - y) / k;
    const far = (i: number) => (d.seen[i * 2]! - X) ** 2 + (d.seen[i * 2 + 1]! - Y) ** 2;
    let best = 1e9, at = 0;
    for (let i = 0; i < d.dots.n; i++) best = Math.min(best, far(i));
    // Of all that is under the finger, the side that faces us.
    const within = (Math.sqrt(best) + 6) ** 2;
    let top = 0;
    for (let i = 0; i < d.dots.n; i++)
      if (d.deep[i]! > top && far(i) < within) {
        top = d.deep[i]!;
        at = i;
      }
    const near = Math.sqrt(best) * k;
    if (near > 16) return undefined;
    return { bone: d.dots.bone[at]!, high: 1 - (y - this.box[1]) / this.box[3], near };
  }

  /** How much dirt is on each of her twelve places, 0 to 1. The game keeps it; nothing here means a clean coat. */
  mud?: ArrayLike<number>;

  /** The dirt the way the painter wants it. */
  private dirt(d: Doll): import("./gl").Mud | undefined {
    const { mud } = this;
    if (!mud) return undefined;
    let any = false;
    for (let i = 0; i < 12; i++) any ||= mud[i]! > 0.02;
    if (!any) return undefined;
    d.places ??= this.spots(12);
    const { pos } = d.dots;
    const at = new Float32Array(48);
    d.places.forEach((j, i) => at.set([pos[j * 3]!, pos[j * 3 + 1]!, Math.abs(pos[j * 3 + 2]!), mud[i]!], i * 4));
    return { at, r: ((d.tall / (SCALE[d.kind] ?? 1)) || 60) * (d.kind === "tortoise" ? 0.24 : 0.13), col: d.kind === "cat" ? [0.1, 0.085, 0.07, 0.5] : [0.075, 0.042, 0.02, 0.93] };
  }

  /** Where dirt number `i` is now, in the units of her pose. */
  place(i: number): [number, number] | undefined {
    const d = this.now;
    if (!d) return undefined;
    d.places ??= this.spots(12);
    const j = d.places[i];
    return j === undefined ? undefined : this.spot(j);
  }

  /** Picks `n` places on her coat, well spread and away from her edges, the lowest first: dirt starts at the feet. */
  private spots(n: number): number[] {
    const d = this.now, s = studio;
    if (!d || !s?.ok) return [];
    const out = new Float32Array(d.dots.n * 2);
    const held = d.animal.pose({ ...REST, face: 1 }, 0);
    const top = lay(d.dots, out, held.bones, held.place, EYE[d.kind] ?? 95, s.math.times)[3];
    const inside: number[] = [];
    // A tortoise wears hers on the shell, which is no part of the skin.
    const end = d.kind === "tortoise" ? d.dots.n : d.dots.skin;
    for (let i = 3; i < end; i += 5) {
      const x = out[i * 2]!, y = out[i * 2 + 1]!;
      if (y < top * 0.05 || y > top * 0.72) continue;
      let all = 0;
      for (let j = 0; j < end && all < 15; j++) {
        const u = out[j * 2]! - x, v = out[j * 2 + 1]! - y, r = Math.hypot(u, v);
        if (r > 6 && r < 11) all |= 1 << ((u > 0 ? 1 : 0) + (v > 0 ? 2 : 0));
      }
      if (all === 15) inside.push(i);
    }
    const got: number[] = [];
    while (got.length < n && inside.length) {
      let far = -1, next = inside[0]!;
      for (const i of inside) {
        let r = 1e9;
        for (const g of got) r = Math.min(r, Math.hypot(out[i * 2]! - out[g * 2]!, out[i * 2 + 1]! - out[g * 2 + 1]!));
        if (r > far) {
          far = r;
          next = i;
        }
        if (!got.length) break;
      }
      got.push(next);
    }
    return got.sort((a, b) => out[a * 2 + 1]! - out[b * 2 + 1]!);
  }

  /** Where one of those places is now. */
  private spot(i: number): [number, number] | undefined {
    const d = this.now;
    if (!d || this.shown <= 0 || i >= d.dots.n) return undefined;
    const k = SCALE[d.kind] ?? 1;
    return [d.seen[i * 2]! * k + this.at[0], this.at[1] - d.seen[i * 2 + 1]! * k];
  }
}
