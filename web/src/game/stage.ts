/** Runs the kitchen: time, her behaviour, touch, the little games and the drawing. */
import { Puppet } from "../world/puppet";
import { type BirdArt, type Ctx, drawBird, type Pose, POSE, paintBird } from "./art";
import { Audio } from "./audio";
import { type BeastArt, drawBeast, paintBeast } from "./beast";
import { Copycat } from "./copycat";
import { type FishArt, drawFish, paintFish } from "./fish";
import { Flight } from "./flight";
import { CALMED, CAUGHT, FREE, RUNS, SCARED, TOO_DARK } from "./free";
import { tipFor, type Topic } from "./guides";
import { CATCH, type Mood, Outing, type Phase, type Tool } from "./outing";
import { crossPose, nicePose, type Part, partAt, partOf, Strokes } from "./touch";
import * as H from "./homes";
import { paintStable } from "./homes2";
import * as K from "./kitchen";
import { type Extra, fillers, moveBeast, moveFish, QUICK } from "./moves";
import { paintParrot } from "./parrot";
import { type Env, Fetch, type Play, Pop, Rings, Runner, Wand, Wheel } from "./plays";
import { beast } from "./homes2";
import { breedOf, choices, eyeTint, PLAIN, SIZES, type Style, wearTint } from "./breeds";
import type { Dress } from "./looks";
import * as C from "./company";
import * as F from "./family";
import * as N from "./nest";
import * as S from "./sim";
import { he } from "./words";
import { type Danger, type Food, type GameId, type Item, type Kind, SPECIES, type Trick } from "./species";
import { drawThing } from "./things";
import { drawTortoise, paintTortoise, type TortoiseArt } from "./tortoise";
import { Trail } from "./trail";

export type Mode = "home" | "water" | "clean" | "ball" | "cups" | "play" | "lesson";
type Hazard = Danger & { t: number };
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  kind: "puff" | "heart" | "note" | "husk" | "drop" | "z" | "star";
}

export interface Snap {
  pet: S.Pet;
  mode: Mode;
  plea: string;
  toast: string;
  hazard: string | null; // what the button that fixes it says
  lesson: { trick: Trick; left: number; hits: number; done: boolean; gained: boolean } | null;
  cups: { round: number; state: "watch" | "pick" | "over"; won: number } | null;
  score: number;
  game: { id: GameId; got: number; over: boolean; best: number; record: boolean; left: number } | null;
  spilt: boolean;
  /** Out of the cage: how far it has got, and how she feels. */
  out: { phase: Phase; tool: Tool; mood: Mood; unsafe: number; treats: number; tired: boolean } | null;
  tip: { topic: Topic; text: string } | null; // something true about the real animal
  /** She has just been touched and ran: there's more room to chase her outside her home. */
  chase: boolean;
}

const HAZARD_TIME = 26;
const ease = (t: number) => t * t * (3 - 2 * t);
/** On her feet, so not swimming or flying. */
const bird = (k: Kind) => k === "budgie" || k === "parrot";
const walks = (k: Kind) => k !== "fish" && !bird(k);
const CALLS: Partial<Record<Kind, string>> = { dog: "Woof!", cat: "Meow!", guinea: "Wheek!", pony: "Neigh!" };
/** What it sounds like when it is cross with another. */
const CROSS: Partial<Record<Kind, string>> = { dog: "Grrr!", cat: "Hiss!", rabbit: "Grunt!", hamster: "Squeak!", guinea: "Chatter!", pony: "Squeal!", tortoise: "Hiss!", budgie: "Squawk!", parrot: "Squawk!" };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How much dirt a walk or a game outdoors brings each second, and at most each time. */
const MUDDY: Partial<Record<Kind, Partial<Record<GameId, [number, number]>>>> = {
  dog: { run: [0.25, 14], fetch: [0.12, 8] },
  pony: { run: [0.18, 12], trail: [0.12, 10], out: [0.1, 10] },
  tortoise: { trail: [0.1, 8], out: [0.06, 8] },
};

/** Running round the room at home: where the ring starts, which way and how far round she is, how fast, and how many rounds. */
interface Lap {
  x: number;
  way: 1 | -1;
  a: number;
  v: number;
  end: number;
}
/** Tag: how often she's been touched, how long ago, and how long she still waits to be stroked after being caught. */
const newTag = () => ({ hits: 0, ago: 99, held: 0, calm: 0 });
/** These run a ring round the kitchen or the stable; the others dash about where they live. */
const rounds = (k: Kind) => k === "dog" || k === "cat" || k === "pony" || k === "rabbit" || k === "guinea";
/** How deep the ring is, and how much smaller she is at the back of it. */
const DEEP = 42;

/** What each pet has of her own on the screen: her body, where it is and what it's doing. */
const BODY = ["art", "artKey", "pose", "at", "dir", "hop", "act", "idleIn", "blink", "gaze", "gazeIn", "tilt", "pet_", "strokes", "puppet", "extra", "zoom", "lap", "tag"] as const;
type Body = Record<(typeof BODY)[number], unknown> & { at: { x: number; y: number }; hop: { x1: number } | null };
const body = (): Body => ({ art: null, artKey: "", pose: { ...POSE }, at: { x: 0, y: 0 }, dir: 1, hop: null, act: { name: "none", t: 0, len: 0 }, idleIn: 1 + Math.random() * 3, blink: 1, gaze: 0.4, gazeIn: 2, tilt: 0, pet_: 0, strokes: new Strokes(), puppet: new Puppet(), extra: { zoom: 1, prop: "" }, zoom: 1, lap: null, tag: newTag() });

export class Stage {
  pet = S.load();
  audio = new Audio();
  mode: Mode = "home";
  /** The bodies of those who live with her, in the order of `pet.mates`. */
  private buds: Body[] = [];
  /** True while one of the others stands in the lead for a moment, to be moved or drawn. */
  private guest = false;
  /** The player is busy with one of them: the others stay at the side. */
  private aside = false;
  private plan: { t: number; id: number; run: () => void }[] = [];
  private playIn = 6;
  private subs = new Set<() => void>();
  private snap: Snap;
  private canvas: HTMLCanvasElement | null = null;
  private g: Ctx | null = null;
  private room: HTMLCanvasElement | null = null;
  private roomKey = "";
  private art: BirdArt | BeastArt | FishArt | TortoiseArt | null = null;
  private artKey = "";
  private w = 0;
  private h = 0;
  private s = 1;
  private view: K.View = { w: 360, top: -225, bottom: 170, counter: 60 };
  private cam = { x: 0, y: 0, z: 1 };
  private raf = 0;
  private last = 0;
  t = 0;
  private emitIn = 0;
  private saveIn = 5;

  private pose: Pose = { ...POSE };
  private at = { x: 0, y: 0 };
  private dir = 1;
  private hop: { x0: number; y0: number; x1: number; y1: number; t: number; len: number; fly: boolean; then?: () => void } | null = null;
  private act: { name: string; t: number; len: number } = { name: "none", t: 0, len: 0 };
  private idleIn = 2;
  private blink = 0;
  private gaze = 0.75;
  private gazeIn = 3;
  private bits: Bit[] = [];
  private bubble = { text: "", t: 0 };
  private bell = 0;
  private night = 0;
  private foodTint = "#d9b45f";
  private tilt = 0;
  private pet_ = 0; // how much she's being stroked right now
  private strokes = new Strokes();
  private lap: Lap | null = null;
  private tag = newTag();
  /** Someone was touched and ran a moment ago, so the button to the big room shows. */
  private chasing = 0;
  /** The day on which the room was last made safe. */
  private safeOn = -1;
  private held = 0;
  private struck = false;

  private toast = "";
  private toastFor = 0;
  private tip: Snap["tip"] = null;
  private tipLeft = 0;
  private due: Topic | null = null;
  private told: Partial<Record<Topic, number>> = {};
  private hazard: Hazard | null = null;
  private hazardIn = 100;
  private open = 0;

  private down: { x: number; y: number; id: number; t: number; moved: number } | null = null;
  private pour = { old: 0, level: 0, on: false, done: false };
  /** How much dirt is on each of the twelve places, 0 to 1: on her coat, or around her home. It comes and goes little by little. */
  private mud = new Float32Array(12);
  /** Where that dirt is on her, while she's being washed. */
  private stuck: [number, number][] = [];
  /** How clean she was when the washing began, and how much mud this walk has brought. */
  private was = 100;
  private picked = 0;
  private cloth = { x: 0, y: 0, on: false };
  private ball = { x: 40, vx: 0, r: 0, hits: 0 };
  private lesson: { trick: Trick; shown: number; hits: number; judged: boolean; done: boolean; gained: boolean; gap: number } | null = null;
  private cups: { x: number[]; treat: number; round: number; state: "show" | "mix" | "pick" | "reveal" | "over"; t: number; swaps: number; a: number; b: number; won: number; chosen: number } | null = null;
  private game: { id: GameId; run: Play; over: boolean; record: boolean } | null = null;
  private extra: Extra = { zoom: 1, prop: "" };
  private zoom = 1;
  private lid = 0;
  private crumbs = 0;
  private wheel = 0;

  constructor() {
    this.audio.kind = this.pet.kind;
    this.foodTint = SPECIES[this.pet.kind].foods[0]!.tint;
    this.catchUp();
    this.settle();
    this.snap = this.make();
  }

  private puppet = new Puppet();
  private get den(): H.Den & { mid?: number } {
    const d = H.DENS[this.pet.kind];
    const { kind, breed, mates } = this.pet;
    const n = 1 + mates.length;
    // Close to her for a wash, or in a game of her own, she's as big as when she lives alone.
    const alone = n < 2 || (!this.guest && (this.mode === "clean" || this.mode === "play"));
    const z = (SIZES[this.pet.style.size] ?? 1) * (alone ? 1 : C.shrink(kind, n));
    const y = d.y + (alone || kind === "fish" ? 0 : C.depth(kind, this.lane, n, this.pet.split));
    if (bird(kind)) {
      const k = (d.eatX - d.foodX) * z;
      if (this.pet.split && n > 1 && this.mode === "home") {
        const [foodX, waterX] = N.bowls(this.pet, this.lane);
        const slim = kind === "parrot" ? (n > 2 ? 0.8 : 0.92) : 1; // nobody reaches through the bars
        return { ...d, size: d.size * z * slim, top: d.top * z * slim, foodX, waterX, eatX: foodX + k * slim, mid: (foodX + waterX) / 2, roam: (waterX - foodX) / 2 };
      }
      const x = K.dishAt(this.pet);
      return { ...d, size: d.size * z, top: d.top * z, foodX: -x, waterX: x, eatX: -x - (d.foodX - d.eatX) * z, roam: n < 2 ? d.roam : x - 10 };
    }
    const roam = n < 2 ? d.roam : kind === "fish" ? 74 : Math.min(104, d.waterX - 22, kind === "tortoise" ? 104 : 156 - Math.abs(d.eatX - d.foodX) * z);
    if (kind === "fish" || kind === "tortoise") return { ...d, y, roam, size: d.size * z, top: d.top * z };
    return { ...d, ...beast(kind, d.size * z, d.waterX, d.y, breed, this.puppet), y, roam };
  }
  /** Her place among those who live here, in the order they moved in. */
  private get lane() {
    const { id, mates } = this.pet;
    return mates.reduce((n, m) => n + (m.id < id ? 1 : 0), 0);
  }
  /** Where she belongs when nothing is going on. */
  private get spot(): number {
    const n = 1 + this.pet.mates.length;
    const { mid } = this.den;
    if (mid !== undefined) return mid;
    return n < 2 ? 0 : C.place(this.lane, n, this.den.roam);
  }

  /* ---------- several of them ---------- */

  private trade(i: number) {
    const me = this as unknown as Record<string, unknown>;
    const b = this.buds[i]! as Record<string, unknown>;
    for (const k of BODY) [me[k], b[k]] = [b[k], me[k]];
  }
  /** Runs something for one of the others, as if she were the one looked after. */
  private with(i: number, f: () => void) {
    if (i < 0 || this.guest) return f();
    const { mode, game, cups, lesson } = this;
    this.aside = mode !== "home";
    this.mode = "home";
    this.game = this.cups = this.lesson = null;
    this.trade(i);
    S.swap(this.pet, i);
    this.guest = true;
    f();
    this.guest = false;
    S.swap(this.pet, i);
    this.trade(i);
    Object.assign(this, { mode, game, cups, lesson, aside: false });
  }
  private all(f: (i: number) => void) {
    f(-1);
    this.others(f);
  }
  private others(f: (i: number) => void) {
    this.buds.forEach((_, i) => this.with(i, () => f(i)));
  }
  /** For one of them, by her number, wherever she stands by then. */
  private as(id: number, f: () => void) {
    if (this.pet.id === id) f();
    else {
      const i = this.pet.mates.findIndex((m) => m.id === id);
      if (i >= 0) this.with(i, f);
    }
  }
  private later(t: number, id: number, run: () => void) {
    this.plan.push({ t, id, run });
  }
  /** Another one is looked after from now on. */
  choose_(id: number) {
    const i = this.pet.mates.findIndex((m) => m.id === id);
    if (i < 0 || this.mode !== "home" || S.newcomer(this.pet)) return;
    this.trade(i);
    S.swap(this.pet, i);
    this.emit();
  }
  /** Someone new stands in the kitchen, to be looked at first. She lives here only once she's welcomed. */
  tryFriend() {
    const p = this.pet;
    if (this.mode !== "home" || S.newcomer(p) || p.asleep) return;
    const { coats } = breedOf(p.kind, p.breed);
    const worn = S.everyone(p).map((m) => m.colour);
    const colour = (coats.find((c) => !worn.includes(c.id)) ?? coats[0]!).id;
    const { food, water } = p;
    if (!S.befriend(p, { name: this.sp.name, colour, style: { ...PLAIN, size: p.style.size } })) return;
    Object.assign(p, { food, water });
    const it = p.mates.at(-1)!;
    it.trial = true;
    const taken = S.everyone(p).map((m) => m.name);
    for (let i = 2; taken.includes(it.name); i++) it.name = `${this.sp.name.slice(0, 9)} ${i}`;
    this.roomKey = "";
    this.reset();
    this.audio.wake();
    this.audio.chirp();
    this.as(it.id, () => this.play("look", 1.6));
    this.emit();
  }
  dressFriend(look: { colour?: string; style?: Partial<Style>; sex?: S.Sex }) {
    const it = S.newcomer(this.pet);
    if (!it) return;
    if (look.sex) it.sex = look.sex;
    if (look.colour) it.colour = look.colour;
    if (look.style) it.style = { ...it.style, ...look.style };
    this.audio.tap();
    this.emit();
  }
  /** Not this time. */
  sendBack() {
    const i = this.pet.mates.findIndex((m) => m.trial);
    if (i < 0) return;
    this.pet.mates.splice(i, 1);
    this.buds.splice(i, 1);
    this.roomKey = "";
    this.reset();
    this.emit();
  }
  welcome(name: string) {
    const it = S.newcomer(this.pet);
    if (!it) return;
    this.sendBack();
    this.befriend({ name, colour: it.colour, style: it.style, sex: it.sex });
  }
  /** One more of the same moves in. */
  befriend(o: { name: string; colour: string; style: Style; sex?: S.Sex }) {
    const name = o.name.trim().slice(0, 12) || this.sp.name;
    if (!S.befriend(this.pet, { ...o, name })) return false;
    this.roomKey = "";
    this.reset();
    this.all(() => this.play("happy", 1.4));
    this.audio.warble();
    this.hearts(5);
    this.playIn = 5;
    S.save(this.pet);
    this.say(`${name} has moved in!`, 4);
    return true;
  }
  /** Everyone in her own place, with a body for each. */
  private settle() {
    const n = this.pet.mates.length;
    while (this.buds.length < n) this.buds.push(body());
    if (this.buds.length !== n) this.buds.length = n;
    this.fit();
    this.soil();
    this.plan = [];
    this.all(() => {
      this.at = { x: this.spot, y: this.rest_() };
      this.hop = null;
      this.stopLap();
      this.act = { name: "none", t: 0, len: 0 };
    });
  }
  /** The others go to the sides while she has the floor. */
  private makeRoom() {
    this.plan = [];
    const { kind, mates } = this.pet;
    this.others((i) => {
      const side = i === 0 ? (this.at.x < 0 ? -1 : 1) : this.buds[0]!.at.x < 0 ? 1 : -1;
      if (mates.length > 1 || i === 0) this.go(side * (bird(kind) ? K.dishAt(this.pet) : kind === "fish" ? 96 : 122), this.rest_() + (kind === "fish" ? -30 : 0), bird(kind));
      this.idleIn = 4;
    });
  }

  /** Forward to the big bowls, for one who lives a little further back. */
  private get front() {
    return this.pet.kind === "fish" || this.pet.split ? 0 : H.DENS[this.pet.kind].y - this.den.y;
  }

  private stepPlan(dt: number) {
    const p = this.pet;
    if (!p.mates.length || p.asleep || !p.alive || this.mode !== "home") {
      this.plan = [];
      return;
    }
    const now = this.plan.filter((b) => (b.t -= dt) <= 0);
    if (now.length) {
      this.plan = this.plan.filter((b) => b.t > 0);
      for (const b of now) this.as(b.id, b.run);
    }
    if (this.plan.length || this.down || this.hazard || (this.playIn -= dt) > 0) return;
    let calm = true;
    this.all(() => {
      if (this.hop || this.lap || this.tag.ago < 6 || this.tag.held > 0 || this.act.t < this.act.len || this.pet.ill || this.pet.health < 25 || this.pet_ > 0.1) calm = false;
    });
    if (!calm || p.food < 12 || p.water < 12) return;
    this.playIn = 9 + Math.random() * 8;
    if (p.split) return;
    if (F.tense(p)) this.quarrel(false);
    else this.meet();
  }
  /** Two of them, or all three, do something together. */
  private meet() {
    const p = this.pet;
    const who: { id: number; x: number; name: string }[] = [];
    this.all(() => who.push({ id: this.pet.id, x: this.at.x, name: this.pet.name }));
    who.sort((a, b) => a.x - b.x);
    // On a perch only neighbours can meet.
    const first = who.length > 2 ? Math.floor(Math.random() * 2) : 0;
    const two = [who[first]!, who[first + 1]!];
    if (Math.random() < 0.5) two.reverse();
    const third = who.find((w) => !two.includes(w));
    const cast = [...two, ...(third ? [third] : [])];
    const { size, roam } = this.den;
    const nose = bird(p.kind) ? 58 * size : p.kind === "fish" ? 44 * size : p.kind === "tortoise" ? 80 * size : Math.abs(this.den.eatX - this.den.foodX) * 0.9;
    const beats = C.together(p.kind, { a: two[0]!.x, b: two[1]!.x, c: third?.x, nose, reach: roam, walk: (d) => this.pace(d) }, Math.random);
    for (const b of beats)
      this.later(b.t, cast[b.who]!.id, () => {
        if (b.go !== undefined) this.go(b.go, b.y ?? this.rest_(), false, undefined, b.fast);
        if (b.face) this.dir = b.face;
        if (b.act) this.play(...b.act);
        if (b.hearts) this.hearts(b.hearts);
        this.idleIn = 2 + Math.random() * 2;
      });
    if (C.glad(p.kind)) for (const w of cast) this.later(beats.at(-1)!.t, w.id, () => S.amuse(this.pet, 6));
    if (!this.toast && !this.tip && this.met < 2) {
      this.met += 1;
      const names = third && (p.kind === "guinea" || p.kind === "fish") ? `${two[0]!.name}, ${two[1]!.name} and ${third.name}` : `${two[0]!.name} and ${two[1]!.name}`;
      this.say(`${names} ${C.TOGETHER[p.kind]}`, 4);
    }
  }
  private met = 0;
  private get sp() {
    return SPECIES[this.pet.kind];
  }
  private rest_() {
    if (this.pet.kind !== "fish") return 0;
    const y = this.pet.mates.length ? C.depth("fish", this.lane, 1 + this.pet.mates.length) : 0;
    return this.pet.asleep ? 54 + y * 0.25 : y;
  }

  /* ---------- talking to React ---------- */

  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => {
      this.subs.delete(f);
    };
  };
  read = () => this.snap;

  private make(): Snap {
    const l = this.lesson;
    const c = this.cups;
    return {
      pet: { ...this.pet },
      mode: this.mode,
      plea: he(this.pet.sex, S.plea(this.pet)),
      toast: this.toast,
      hazard: this.hazard?.call ?? null,
      lesson: l ? { trick: l.trick, left: 5 - l.shown, hits: l.hits, done: l.done, gained: l.gained } : null,
      cups: c ? { round: c.round, won: c.won, state: c.state === "pick" ? "pick" : c.state === "over" ? "over" : "watch" } : null,
      score: this.ball.hits,
      game: this.game ? { id: this.game.id, got: this.game.run.got, over: this.game.over, best: this.pet.best[this.game.id] ?? 0, record: this.game.record, left: Math.ceil(this.game.run.left ?? 0) } : null,
      spilt: this.pour.level > 1,
      out: this.game?.run instanceof Outing ? { phase: this.game.run.phase, tool: this.game.run.tool, mood: this.game.run.mood, unsafe: this.game.run.unsafe, treats: this.game.run.treats, tired: this.game.run.tired >= 1 } : null,
      tip: this.tip,
      chase: this.mode === "home" && this.chasing > 0 && this.pet.kind !== "fish",
    };
  }

  emit() {
    if (this.guest) {
      this.emitIn = 0; // when it's the lead's turn again
      return;
    }
    this.snap = this.make();
    this.emitIn = 0.25;
    for (const f of this.subs) f();
  }

  /** After she's been looked after, a line from her guide follows: the first time, then every second time. */
  private learn(topic: Topic) {
    const n = (this.told[topic] ?? -1) + 1;
    this.told[topic] = n;
    if (n === 0 || n % 2 === 0) this.due = topic;
  }

  hideTip() {
    this.tip = null;
    this.due = null;
    this.emit();
  }

  private stepTip(dt: number) {
    if (this.mode !== "home" || this.hazard || !this.pet.alive || this.pet.asleep) {
      if (this.tip) this.hideTip();
      return;
    }
    if (this.tip) {
      if ((this.tipLeft -= dt) <= 0) this.hideTip();
    } else if (this.due && !this.toast) {
      this.tip = { topic: this.due, text: tipFor(this.pet.kind, this.due, Math.floor((this.told[this.due] ?? 0) / 2)) };
      this.tipLeft = 9;
      this.due = null;
      this.emit();
    }
  }

  say(text: string, secs = 3.2) {
    this.toast = he(this.pet.sex, text);
    this.toastFor = secs;
    this.emit();
  }

  /* ---------- life outside the page ---------- */

  /** The pet was changed in another window: take over what it saved. */
  reload() {
    this.pet = S.load();
    this.audio.kind = this.pet.kind;
    this.foodTint = this.sp.foods[0]!.tint;
    this.artKey = "";
    this.roomKey = "";
    this.reset();
    this.emit();
  }

  private catchUp() {
    const p = this.pet;
    const gone = (Date.now() - p.seen) / 1000;
    if (!p.adopted || !p.alive || gone < 60) return;
    S.live(p, gone / S.AWAY_DAY, true);
    p.lights = true;
    if (p.alive && gone > 1800) {
      const hours = Math.round(gone / 3600);
      this.toast = hours < 1 ? "You're back!" : hours < 48 ? `You were away for ${hours} hour${hours === 1 ? "" : "s"}.` : `You were away for ${Math.round(hours / 24)} days.`;
      this.toastFor = 4;
    }
    S.save(p);
  }

  /** How much of the kitchen is in view: a little more when several live here, so that a bigger cage fits. */
  private fit() {
    if (!this.w || !this.h) return;
    const { kind, mates } = this.pet;
    const wide = !mates.length || kind === "fish" ? 312 : bird(kind) ? K.halfOf(this.pet) * 2 + 14 : 324;
    this.s = Math.min(this.w / wide, this.h / 395);
    const extra = this.h / this.s - 395;
    this.view = { w: this.w / this.s, top: -225 - extra * 0.62, bottom: 170 + extra * 0.38, counter: 60 };
    this.roomKey = "";
    this.artKey = "";
    for (const b of this.buds) b.artKey = "";
  }

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
    const size = () => {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const d = Math.min(window.devicePixelRatio || 1, 2.5);
      this.w = r.width;
      this.h = r.height;
      canvas.width = Math.round(r.width * d);
      canvas.height = Math.round(r.height * d);
      this.fit();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const press = (e: PointerEvent) => {
      if (this.down) return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // The finger can already be gone.
      }
      this.audio.wake();
      const p = this.point(e);
      this.down = { ...p, id: e.pointerId, t: this.t, moved: 0 };
      this.pressed(p.x, p.y);
    };
    const move = (e: PointerEvent) => {
      if (!this.down || e.pointerId !== this.down.id) return;
      const p = this.point(e);
      const d = Math.hypot(p.x - this.down.x, p.y - this.down.y);
      this.down.moved += d;
      this.dragged(p.x, p.y, d);
      this.down.x = p.x;
      this.down.y = p.y;
    };
    const lift = (e: PointerEvent) => {
      if (!this.down || e.pointerId !== this.down.id) return;
      const d = this.down;
      this.down = null;
      this.held = this.t - d.t;
      this.lifted(d.x, d.y, d.moved);
    };
    const vis = () => {
      if (document.hidden) S.save(this.pet);
      else {
        this.catchUp();
        this.last = 0;
        this.emit();
      }
    };
    const bye = () => S.save(this.pet);
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", lift);
    canvas.addEventListener("pointercancel", lift);
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", bye);
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
      this.last = now;
      this.step(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(this.raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", lift);
      canvas.removeEventListener("pointercancel", lift);
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("pagehide", bye);
      S.save(this.pet);
    };
  }

  private point(e: PointerEvent) {
    const r = this.canvas!.getBoundingClientRect();
    // Games with a screen of their own work in plain pixels.
    if (this.game?.run.draw) return { x: e.clientX - r.left, y: e.clientY - r.top };
    const z = this.s * this.cam.z;
    return {
      x: (e.clientX - r.left - this.w / 2) / z + this.cam.x,
      y: (e.clientY - r.top - this.h / 2) / z + this.cam.y,
    };
  }

  /* ---------- what the buttons do ---------- */

  /** Try an animal or a coat before the choice is made. */
  dress(kind: Kind, look: { breed?: string; colour?: string; style?: Partial<Style>; sex?: S.Sex } = {}) {
    const p = this.pet;
    if (p.adopted) return;
    if (p.kind !== kind) {
      // After a loss this copy stays with the same kind of animal.
      if (p.past.length) return;
      this.pet = S.fresh(undefined, kind);
      this.audio.kind = kind;
      this.foodTint = this.sp.foods[0]!.tint;
      this.reset();
      this.roomKey = "";
      this.play("happy", 1.2);
      this.audio.wake();
      this.audio.chirp();
    }
    const q = this.pet;
    if (look.breed !== undefined && look.breed !== q.breed && !q.past.length) {
      const was = q.colour;
      q.breed = look.breed;
      const { coats } = breedOf(kind, q.breed);
      q.colour = (coats.find((c) => c.id === was) ?? coats[0]!).id;
      q.style = { ...PLAIN, wear: q.style.wear };
      this.play("happy", 1.2);
    }
    if (look.sex) q.sex = look.sex;
    if (look.colour) q.colour = look.colour;
    // Markings and eyes that don't go with this breed or colour are dropped.
    const kept = { ...q.style, ...look.style };
    for (const k of Object.keys(kept) as (keyof Style)[]) if (!choices(kind, q.breed, q.colour).some((c) => c.key === k && c.list.some((o) => o.id === kept[k]))) kept[k] = "";
    q.style = kept;
    this.emit();
  }

  /** A new collar or leg ring, at any time. */
  wear(id: string) {
    this.pet.style = { ...this.pet.style, wear: id };
    S.save(this.pet);
    this.emit();
  }

  /** The extra care her breed needs. */
  job() {
    const due = S.jobDue(this.pet);
    const said = S.doJob(this.pet);
    if (due && !this.pet.asleep) {
      this.play("happy", 1.4);
      this.hearts(4);
      this.audio.chirp();
    }
    S.save(this.pet);
    this.say(said);
    this.emit();
  }

  adopt(name: string) {
    const p = this.pet;
    if (p.adopted) return;
    p.name = name.trim().slice(0, 12) || this.sp.name;
    p.adopted = true;
    p.seen = Date.now();
    this.play("happy", 1.4);
    this.audio.warble();
    this.hearts(6);
    S.save(p);
    this.say(`Hello, ${p.name}!`);
  }

  /** After a loss: a new one of the same kind. */
  another() {
    if (this.pet.alive) return;
    this.pet = S.fresh(this.pet);
    this.buds = [];
    this.roomKey = "";
    this.reset();
    S.save(this.pet);
    this.emit();
  }

  /** After a loss, when others still live here: back to them. */
  goOn() {
    const i = this.pet.mates.reduce((best, m, j, all) => (best < 0 || m.id < all[best]!.id ? j : best), -1);
    if (this.pet.alive || i < 0) return;
    const [b] = this.buds.splice(i, 1);
    S.nextMate(this.pet);
    Object.assign(this, b);
    this.roomKey = "";
    this.reset();
    S.save(this.pet);
    this.emit();
  }

  private reset() {
    this.mode = "home";
    this.settle();
    this.lesson = null;
    this.cups = null;
    this.game = null;
    this.hazard = null;
    this.hazardIn = 90;
    this.bits = [];
  }

  /** Back home from any of the games. */
  home() {
    if (this.game?.run.scene) this.at.x = Math.max(-60, Math.min(60, this.at.x));
    if (this.game && !this.game.over) this.finish();
    if (this.game || this.mode === "ball" || this.mode === "cups" || this.mode === "lesson") this.learn("play");
    if (this.mode === "ball" && this.ball.hits >= 3) this.pet.coins += Math.min(5, Math.floor(this.ball.hits / 3));
    this.mode = "home";
    this.lesson = null;
    this.cups = null;
    this.game = null;
    if (this.picked > 5) this.say(`${this.pet.name} got a bit muddy out there. Wash or brush off the mud when you're back.`, 5);
    this.picked = 0;
    this.act = { name: "none", t: 0, len: 0 };
    if (this.at.y !== this.rest_() || (this.buds.length && bird(this.pet.kind))) this.go(this.spot, this.rest_(), bird(this.pet.kind));
    this.others(() => bird(this.pet.kind) && this.go(this.spot, 0, true));
    this.idleIn = 1.5;
    this.playIn = Math.max(this.playIn, 5);
    S.save(this.pet);
    this.emit();
  }

  private wont(effort: boolean) {
    const no = S.refuses(this.pet, effort);
    if (no) {
      this.audio.bad();
      this.say(no);
    }
    return no !== "";
  }

  feed(f: Food) {
    const p = this.pet;
    if (p.asleep) return this.say("Shh, she's asleep.");
    const before = p.food;
    const words = S.feed(p, f);
    if (p.food !== before || f.bad) {
      this.foodTint = f.tint;
      const fish = p.kind === "fish";
      if (fish) this.crumbs = 5;
      this.go(this.den.eatX, fish ? H.surface(p) + 34 : this.front, false, () => {
        this.dir = -1;
        this.play("eat", 3.2);
      });
      if (!f.bad) this.meal("eat", 3.2);
      if (f.bad) this.audio.bad();
      if (f.id === this.sp.treat) this.hearts(5);
    }
    this.say(words, f.bad ? 6 : 3.2);
    if (f.bad) this.learn("health");
    else if (p.food !== before) this.learn("food");
    S.save(p);
  }

  /** The others eat or drink too, each from a bowl of her own. */
  private meal(act: "eat" | "drink", secs: number) {
    this.plan = [];
    const p = this.pet;
    const fish = p.kind === "fish";
    const side = act === "eat" ? -1 : 1;
    const n = p.mates.length;
    this.others((i) => {
      const { roam, foodX, eatX, waterX, mid } = this.den;
      const x = mid !== undefined ? (act === "eat" ? eatX : waterX - eatX + foodX) : fish ? this.den.eatX + (i ? 78 : 42) : bird(p.kind) ? -side * roam * (n < 2 ? 0.42 : i ? 0.98 : 0.3) : -side * roam * (n < 2 ? 0.75 : i ? 1.05 : 0.45);
      this.go(x, fish ? H.surface(p) + 40 : 0, false, () => {
        this.dir = side;
        this.play(act, secs + 0.4 * i);
      });
    });
  }

  startWater() {
    if (this.pet.asleep) return this.say("Shh, she's asleep.");
    this.mode = "water";
    this.pour = { old: 1, level: 0, on: false, done: false };
    this.audio.splash();
    this.emit();
  }

  startClean() {
    if (this.pet.clean > 93) return this.say(this.sp.clean.already);
    this.mode = "clean";
    this.was = this.pet.clean;
    this.stuck = [];
    // Nothing new shows up: only what could already be seen.
    this.soil();
    this.act = { name: "none", t: 0, len: 0 };
    this.hop = null;
    if (H.onHer(this.pet.kind)) {
      this.at = { x: 0, y: 0 };
      this.dir = 1;
    }
    this.emit();
  }

  start(id: GameId) {
    if (id === "cups") return this.startCups();
    if (id === "ball") return this.startBall();
    if (this.wont(true)) return;
    const { kind } = this.pet;
    if (id === "out" && (kind === "pony" || kind === "tortoise") && S.isNight(this.pet)) return this.say(TOO_DARK);
    const env: Env = {
      kind,
      size: this.den.size / C.shrink(kind, 1 + this.pet.mates.length),
      toys: this.pet.owned,
      rnd: Math.random,
      sfx: (s) => this.audio[s](),
      note: (i) => this.audio.note(i),
      pet: (g, q, size) => {
        g.save();
        g.scale(size, size);
        this.paintPet(g, q);
        g.restore();
      },
    };
    this.makeRoom();
    const run: Play = id === "out" ? new Outing(env, this.hooks()) : id === "flight" ? new Flight(env) : id === "fetch" ? new Fetch(env) : id === "run" ? new Runner(env) : id === "wand" ? new Wand(env, this.den.y) : id === "pop" ? new Pop(env) : id === "wheel" ? new Wheel(env) : id === "trail" ? new Trail(env) : id === "copy" ? new Copycat(env) : new Rings(env);
    this.hop = null;
    this.all(() => this.stopLap());
    this.act = { name: "none", t: 0, len: 0 };
    this.at = { x: 0, y: 0 };
    this.mode = "play";
    this.game = { id, run, over: false, record: false };
    this.audio.chirp();
    this.emit();
  }

  /** What happens to her while she is out of the cage. */
  private hooks() {
    const p = this.pet;
    return {
      say: (text: string, secs?: number) => this.say(text, secs),
      touch: (x: number, y: number) => this.part(x, y),
      trust: (n: number) => S.love(p, n),
      fun: (n: number) => S.amuse(p, n),
      clock: p.clock,
      treat: this.sp.treatPic,
      grown: SIZES[p.style.size] ?? 1,
      safe: this.safeOn === Math.floor(p.age),
      made: () => void (this.safeOn = Math.floor(p.age)),
    };
  }
  /** Which part of her is at a point in the units of her pose: undefined when none is, null when only the flat pet is there. */
  private part(x: number, y: number): Part | undefined | null {
    if (!this.puppet.ready) return null;
    const z = this.puppet.touch(x, y);
    return z && partOf(this.pet.kind, z.bone, z.high);
  }
  /** The buttons while she is out. */
  outTool(tool: Tool) {
    if (this.game?.run instanceof Outing) this.game.run.choose(tool);
    this.audio.tap();
    this.emit();
  }
  letOut() {
    if (this.game?.run instanceof Outing) this.game.run.letOut();
    this.emit();
  }
  callHome() {
    if (this.game?.run instanceof Outing) this.game.run.callHome();
    this.emit();
  }

  /** The game is over, or she was called home early. */
  private finish() {
    const z = this.game!;
    const p = this.pet;
    z.over = true;
    if (z.run instanceof Outing) {
      const out = z.run;
      if (out.phase !== "over") return;
      S.amuse(p, 12, 5 + Math.min(10, out.got));
      p.rest = Math.max(0, p.rest - 4 - out.tired * 8);
      p.food = Math.max(0, p.food - 2);
      this.learn("touch");
      S.save(p);
      return;
    }
    const n = z.run.got;
    // Every game is worth about the same, however fast its points come.
    const coins = Math.min(25, Math.round(n * (z.id === "copy" ? 3 : z.id === "wand" ? 1.5 : z.id === "wheel" || z.id === "rings" || z.id === "pop" ? 0.5 : 1)));
    if (n > 0) S.amuse(p, 10 + Math.min(20, coins), coins);
    p.rest = Math.max(0, p.rest - 6);
    p.food = Math.max(0, p.food - 3);
    z.record = n > (p.best[z.id] ?? 0);
    if (z.record) p.best[z.id] = n;
    S.save(p);
  }

  private startBall() {
    if (this.wont(true)) return;
    this.makeRoom();
    this.mode = "ball";
    this.ball = { x: 60, vx: -60, r: 0, hits: 0 };
    const walk = walks(this.pet.kind);
    this.go(walk ? -30 : -40, walk ? 0 : K.FLOOR - 8, !walk);
    this.emit();
  }

  private startCups() {
    if (this.wont(false)) return;
    this.makeRoom();
    this.mode = "cups";
    this.go(0, 0, false);
    this.cups = { x: [-88, 0, 88], treat: Math.floor(Math.random() * 3), round: 1, state: "show", t: 0, swaps: 0, a: 0, b: 1, won: 0, chosen: -1 };
    this.emit();
  }

  teach(id: string) {
    if (this.wont(true)) return;
    const trick = this.sp.tricks.find((t) => t.id === id)!;
    this.makeRoom();
    this.mode = "lesson";
    this.lesson = { trick, shown: 0, hits: 0, judged: false, done: false, gained: false, gap: 0 };
    this.go(bird(this.pet.kind) && id !== "bell" ? -14 : 0, 0, false, () => {
      this.dir = 1;
    });
    this.act = { name: "look", t: 0, len: 1.4 };
    this.emit();
  }

  /** The clicker: praise the exact moment she gets it right. */
  click() {
    const l = this.lesson;
    if (!l || l.done || l.judged) return;
    this.audio.click();
    l.judged = true;
    if (this.act.name === l.trick.id) {
      l.hits += 1;
      this.star();
      this.hearts(2);
      this.audio.chirp();
    } else {
      l.hits = Math.max(0, l.hits - 1);
      this.audio.bad();
      this.say("Too soon. That muddled her.", 1.4);
    }
    this.emit();
  }

  perform(id: string) {
    if (this.wont(true)) return;
    const p = this.pet;
    if (!S.willDo(p, id)) {
      this.play(Math.random() > 0.5 ? "groom" : "scratch", 1.8);
      this.say("Not this time. More practice will help.");
      return;
    }
    this.makeRoom();
    const long = this.sp.tricks.find((t) => t.id === id)!.secs;
    this.go(bird(p.kind) && id !== "bell" ? -14 : 0, 0, false, () => {
      if (id !== "turn") this.dir = 1;
      this.play(id, long);
      if (id === "talk") this.speak(p.word);
      else if (id === "dance") this.audio.warble(16);
    });
    p.rest = Math.max(0, p.rest - 1.5);
    S.amuse(p, 4);
    p.coins += Math.random() < 0.5 ? 1 : 0;
    this.star();
  }

  setWord(w: string) {
    this.pet.word = w.replace(/\s+/g, " ").trim().slice(0, 16) || "hello";
    S.save(this.pet);
    this.emit();
  }

  rename(n: string) {
    this.pet.name = n.trim().slice(0, 12) || this.pet.name;
    S.save(this.pet);
    this.emit();
  }

  lights() {
    const p = this.pet;
    if (!p.alive) return;
    if (p.asleep && !p.lights) {
      p.lights = true;
      p.asleep = S.isNight(p) && p.rest < 40;
      if (!p.asleep) this.audio.chirp();
      return this.say(p.asleep ? "She's still very sleepy." : `${p.name} is awake.`);
    }
    if (!p.asleep && !S.isNight(p) && p.rest > 55) return this.say("She isn't sleepy yet.");
    this.reset();
    p.lights = false;
    p.asleep = true;
    S.love(p, 1);
    this.audio.sad();
    this.say(S.isNight(p) ? "Good night. The night passes quickly." : "A little nap.");
  }

  medicine() {
    const p = this.pet;
    const words = S.dose(p);
    if (words.startsWith("Good") || words.endsWith("better!")) {
      this.audio.good();
      this.play("shake", 1);
      if (!p.ill) this.hearts(8);
    }
    this.say(words, 4);
    S.save(p);
  }

  buy(it: Item) {
    const had = this.pet.owned.includes(it.id);
    if (!S.buy(this.pet, it)) {
      this.audio.bad();
      return this.say(`You need ${it.cost - this.pet.coins} more coins.`);
    }
    if (!had) this.audio.good();
    this.roomKey = "";
    S.save(this.pet);
    this.emit();
  }

  /** For the keyboard and for screen readers, which can't tap the pan or the window. */
  fixHazard() {
    const z = this.hazard;
    if (!z) return;
    this.hazard = null;
    this.hazardIn = 130 + Math.random() * 90;
    S.love(this.pet, 3);
    this.pet.coins += 2;
    this.audio.good();
    this.say(z.fixed, 4);
  }

  /** The space bar stands in for a finger. */
  space(on: boolean) {
    this.audio.wake();
    if (on) {
      if (this.mode === "lesson") this.click();
      else if (this.mode === "water" || this.mode === "play") this.pressed(this.w / 2, this.h / 2);
    } else if (this.mode === "water" || this.mode === "play") this.lifted(0, 0, 0);
  }

  /* ---------- touch ---------- */

  /** Dirt number `i`, around her home. */
  private messAt(i: number) {
    const { kind, breed, style } = this.pet;
    return { ...H.messAt(kind, i, breed, SIZES[style.size]), left: this.mud[i]! };
  }
  /** Lets the dirt that shows follow how clean she is, at most `most` of a place at a time. */
  private soil(most = 12) {
    const { mud } = this;
    let more = S.dirtOf(this.pet.clean) - mud.reduce((n, v) => n + v, 0);
    more = Math.max(-most, Math.min(most, more));
    // The first place that has room takes it on; the last one loses it.
    for (let i = 0; i < 12 && more > 0; i++) {
      const n = Math.min(more, 1 - mud[i]!);
      mud[i]! += n;
      more -= n;
    }
    for (let i = 11; i >= 0 && more < 0; i--) {
      const n = Math.min(-more, mud[i]!);
      mud[i]! -= n;
      more += n;
    }
  }
  /** Rubs at a place. What comes off is off, also when she's only half washed. */
  private rub(x: number, y: number, d: number) {
    const her = H.onHer(this.pet.kind);
    let off = false;
    for (let i = 0; i < 12; i++) {
      if (this.mud[i]! <= 0) continue;
      const m = this.messAt(i);
      const [mx, my] = (her && this.stuck[i]) || [m.x, m.y];
      if (Math.abs(mx - x) > (her ? 30 : 24) || Math.abs(my - y) > (her ? 25 : 17)) continue;
      const left = this.mud[i]! - d * 0.028;
      // The last bit of a place is too faint to look for.
      this.mud[i] = left < 0.1 ? 0 : left;
      off = true;
      if (!this.mud[i]) this.audio.wipe();
    }
    if (off) this.pet.clean = S.cleanOf(this.mud.reduce((n, v) => n + v, 0));
  }

  private onPet(x: number, y: number) {
    const d = this.den;
    const y0 = d.y + this.at.y;
    if (bird(this.pet.kind)) return Math.abs(x - this.at.x) < 52 * d.size && y > y0 - 178 * d.size && y < y0 + 14;
    const z = C.shrink(this.pet.kind, 1 + this.pet.mates.length);
    if (this.pet.kind === "fish") return Math.abs(x - this.at.x) < 62 * z && Math.abs(y - y0) < 44 * z;
    return Math.abs(x - this.at.x) < 78 * z && y > y0 - d.top - 12 && y < y0 + 12;
  }

  private pressed(x: number, y: number) {
    const p = this.pet;
    if (!p.adopted || !p.alive) return;
    if (this.mode === "water") {
      if (this.pour.old <= 0 && !this.pour.done) this.pour.on = true;
      return;
    }
    if (this.game) {
      if (!this.game.over) this.game.run.press(x, y);
      return;
    }
    if (this.mode === "clean") {
      this.cloth = { x, y, on: true };
      this.dragged(x, y, 6);
      return;
    }
    if (this.mode === "cups") this.pick(x, y);
    if (this.mode === "lesson") this.click();
    // A finger on one of the others: she's the one looked after now.
    if (this.mode === "home" && this.buds.length) {
      const hit: { id: number; y: number }[] = [];
      this.all(() => this.onPet(x, y) && hit.push({ id: this.pet.id, y: this.den.y + Math.min(0, -Math.abs(x - this.at.x)) * 0.5 }));
      hit.sort((a, b) => b.y - a.y);
      if (hit.length && hit[0]!.id !== p.id) this.choose_(hit[0]!.id);
    }
    // While she runs, a touch on her or close to her counts at once.
    this.struck = this.mode === "home" && this.fleeing && this.close(x, y);
    if (this.struck) this.poke(x, y);
  }

  private dragged(x: number, y: number, d: number) {
    if (this.game) {
      if (!this.game.over) this.game.run.drag(x, y);
      return;
    }
    if (this.mode === "clean") {
      this.cloth.x = x;
      this.cloth.y = y;
      this.rub(x, y, d);
      if (this.mud.every((m) => m <= 0)) {
        S.scrub(this.pet, this.was);
        this.audio.good();
        this.play("happy", 1.4);
        this.home();
        this.say(this.sp.clean.done);
        this.learn("clean");
      }
      return;
    }
    if (this.mode === "home") {
      if (this.fleeing && this.tag.ago > 0.6 && this.close(x, y)) {
        this.struck = true;
        return this.poke(x, y);
      }
      if (!this.struck) this.stroke(x, y, d);
    }
  }

  /* ---------- touch her and she runs ---------- */

  private get fleeing() {
    return this.tag.hits > 0 && (this.lap !== null || this.hop !== null);
  }
  private close(x: number, y: number) {
    const { top, y: floor } = this.den;
    return Math.abs(x - this.at.x) < 72 && Math.abs(y - (floor + this.at.y - (this.pet.kind === "fish" ? 0 : top * 0.45))) < Math.max(58, top * 0.6);
  }
  private stopLap() {
    if (this.lap && !bird(this.pet.kind)) this.at.y = this.rest_();
    this.lap = null;
    delete this.pose.turn;
  }

  /** A quick touch. A well pet runs, and after a few touches she's caught. */
  private poke(x: number, y: number) {
    const p = this.pet, g = this.tag, k = p.kind;
    if (p.asleep) return this.say("Shh, she's asleep.");
    if (p.ill || p.health < 25) {
      this.play("shake", 1.3);
      this.audio.sad();
      return;
    }
    if (this.mode !== "home") return;
    const f = FREE[k];
    this.bits.push({ x, y: y - 10, vx: 0, vy: -60, t: 0, life: 0.6, kind: "star" });
    this.pet_ = 0;
    this.idleIn = 4;
    if (k === "tortoise") {
      // In goes the head. She comes out when she's left alone.
      this.hop = null;
      g.held = 4;
      g.ago = 0;
      this.audio.tap();
      return this.say(f.chase, 5);
    }
    const again = g.held > 0;
    g.hits = g.ago > 7 && !this.fleeing ? 1 : g.hits + 1;
    g.ago = 0;
    this.chasing = 9;
    if (again && k !== "dog") {
      // Pushed again while she's frightened.
      g.held = 0;
      g.hits = 1;
      this.audio.bad();
      S.love(p, -2);
      this.say(f.chase, 5);
    } else if (g.hits >= CATCH) return this.catch_();
    else {
      this.audio.chirp();
      S.amuse(p, k === "dog" ? 1.5 : 0.6);
      if (g.hits === 1) this.say(k === "fish" || bird(k) ? f.chase : RUNS, 4);
    }
    if (k === "fish") return this.go(this.at.x > 0 ? -66 : 66, Math.random() * 90 - 45, false, undefined, 3.2);
    const { roam } = this.den;
    if (bird(k)) {
      // With others about, she flies to a free place.
      if (this.buds.length) return this.go(this.stroll(), 0, true, () => this.play("look", 1.2));
      const at = this.spot + (this.at.x > this.spot ? -1 : 1) * roam * 0.8;
      return this.go(this.den.mid === undefined ? Math.max(-roam, Math.min(roam, at)) : at, 0, true, () => this.play("look", 1.2));
    }
    if (rounds(k)) {
      const v = (k === "pony" ? 3.4 : 4.6) * (1 - 0.1 * g.hits);
      if (this.lap) {
        // Touched on the run: off again, a little slower, and round once more.
        this.lap.v = v;
        this.lap.end += Math.PI * 2;
        return;
      }
      this.hop = null;
      this.act = { name: "none", t: 0, len: 0 };
      this.lap = { x: this.at.x, way: x > this.at.x ? -1 : 1, a: 0, v, end: Math.PI * 4 };
      return;
    }
    // From side to side, as fast as she can.
    const wide = Math.max(46, roam);
    const side = x > this.at.x ? -1 : 1;
    const run = (n: number) => this.go(side * (n % 2 ? wide : -wide), 0, false, () => (n < 5 ? run(n + 1) : this.play("stand", 1.4)), 2.4 - g.hits * 0.25);
    run(1);
  }

  private catch_() {
    const p = this.pet, g = this.tag, k = p.kind;
    g.hits = 0;
    if (k === "fish" || bird(k)) {
      this.audio.bad();
      S.love(p, -1);
      this.go(this.spot > this.at.x ? this.spot + 40 : this.spot - 40, 0, bird(k));
      return this.say(FREE[k].chase, 5);
    }
    if (this.lap) {
      // She stops where she is and trots back to the front.
      const { x } = this.at;
      this.lap = null;
      delete this.pose.turn;
      this.go(Math.max(-60, Math.min(60, x)), 0, false, () => this.gotcha(), 2.4);
    } else {
      this.hop = null;
      this.gotcha();
    }
  }
  private gotcha() {
    const p = this.pet;
    this.chasing = 12;
    if (p.kind === "dog") {
      this.play("roll", 1.8);
      this.audio.good();
      this.hearts(6);
      S.amuse(p, 4);
      S.love(p, 1);
      return this.say(CAUGHT, 4);
    }
    this.tag.held = 8;
    this.tag.calm = 0;
    this.idleIn = 8;
    this.audio.sad();
    this.say(SCARED, 5);
  }

  private stepTag(dt: number) {
    const g = this.tag;
    g.ago += dt;
    if (g.held > 0 && (g.held -= dt) <= 0) g.held = 0;
    const l = this.lap;
    if (!l) return;
    if (this.mode !== "home" || this.pet.asleep || this.pet.ill || !this.pet.alive) return this.stopLap();
    // She gets going and slows down again.
    l.a += l.v * dt * Math.min(1, 0.35 + l.a * 1.2, 0.3 + (l.end - l.a) * 0.9);
    const wide = Math.min(this.pet.kind === "pony" ? 66 : 96, 150 - Math.abs(l.x)), far = (1 - Math.cos(l.a)) / 2;
    this.at.x = l.x + l.way * Math.sin(l.a) * wide;
    this.at.y = -DEEP * far;
    const dx = l.way * Math.cos(l.a) * wide;
    this.dir = Math.sign(dx) || 1;
    this.pose.turn = Math.atan2(Math.sin(l.a) * 62, dx);
    if (l.a < l.end - 0.03) return;
    this.lap = null;
    this.at = { x: l.x, y: 0 };
    delete this.pose.turn;
    this.dir = l.way;
    this.pose.face = l.way;
    // Are you coming?
    this.play(this.pet.kind === "dog" ? "bow" : "look", 1.8);
  }

  /** A finger moves over her at home: what she thinks of it depends on where it is. */
  private stroke(x: number, y: number, d: number) {
    const p = this.pet;
    if (!p.alive || p.asleep || this.hop || this.lap || !this.onPet(x, y)) return;
    const { size, y: floor } = this.den;
    const u = (x - this.at.x) / size, v = (y - floor - this.at.y) / size;
    let part = this.part(u, v);
    if (part === undefined) return;
    if (part === null) {
      const tall = this.den.top / size;
      part = partAt(p.kind, (u / 60) * this.dir, bird(p.kind) ? (-v + 40) / 130 : -v / tall);
    }
    const f = FREE[p.kind];
    const n = this.strokes.feel(p.kind, part, d / size);
    if (n === "nice" || n === "fine") {
      this.pet_ = Math.min(n === "nice" ? 1 : 0.4, this.pet_ + d * 0.02);
      S.amuse(p, d * (n === "fine" ? 0.01 : p.fun < 60 ? 0.05 : 0.012));
      if (n === "nice" && Math.random() < d * 0.02) this.hearts(1);
      if (n === "nice" && this.tag.held > 0 && p.kind !== "tortoise" && (this.tag.calm += d) > 130) {
        this.tag.held = 0;
        this.audio.good();
        this.hearts(5);
        S.love(p, 2);
        this.say(CALMED, 4);
      }
      if (Math.random() < d * 0.004) this.audio.chirp();
    } else if (n) {
      if (n === "cross") {
        this.audio.bad();
        S.love(p, -2);
      }
      this.say(n === "cross" ? f.no : p.kind === "cat" ? f.back : f.like, 5);
      this.pet_ = 0;
      // Away from the hand.
      const { roam } = this.den;
      if (p.kind === "fish") this.go(x > 0 ? -62 : 62, 46, false);
      else if (p.kind !== "tortoise" && !(this.mode === "home" && p.ill)) this.go(this.at.x > 0 ? -roam : roam, 0, false);
    }
  }

  private lifted(x: number, y: number, moved: number) {
    this.cloth.on = false;
    this.strokes.lift();
    if (this.game) return this.game.run.lift();
    if (this.mode === "water" && this.pour.on) {
      this.pour.on = false;
      if (this.pour.level > 0.12) this.filled();
      return;
    }
    if (this.mode === "ball") {
      this.ball.vx = Math.max(-300, Math.min(300, (x - this.ball.x) * 2.2));
      this.audio.tap();
      return;
    }
    if (this.mode !== "home" || moved > 14 || !this.pet.alive || !this.pet.adopted) return;
    const z = this.hazard?.id;
    if (z === "pan" && x > 60 && y > this.den.counter - 86 && y < this.den.counter + 50) return this.fixHazard();
    const b = K.windowBox(this.view);
    if (z === "window" && x < b.x + b.w + 10 && y < b.y + b.h + 20) return this.fixHazard();
    const spot = H.SPOTS[z ?? ""];
    if (spot && Math.hypot(x - spot.x, y - spot.y) < 54) return this.fixHazard();
    if (this.pet.kind === "budgie" && Math.hypot(x - K.BELL.x, y - K.BELL.y - 10) < 26) {
      this.bell = 1;
      this.audio.bell();
      return;
    }
    if (this.onPet(x, y)) {
      // A quick touch sets her off; a hand that rests on her doesn't.
      if (!this.struck && this.held < 0.45) this.poke(x, y);
      return;
    }
    if (this.pet.asleep || this.pet.ill || this.struck || this.lap) return;
    const { roam, y: ground } = this.den;
    if (this.pet.kind === "fish") {
      // She comes to a finger on the glass.
      if (Math.abs(x) < 130 && y > H.surface(this.pet) && y < H.TANK.bed) this.go(Math.max(-70, Math.min(70, x)), Math.max(-66, Math.min(62, y)), false);
    } else if (Math.abs(x) < 130 && Math.abs(y - ground) < 60) this.go(Math.max(-roam, Math.min(roam, x)), 0, false);
  }

  private filled() {
    const { level } = this.pour;
    this.pour.done = true;
    S.pour(this.pet, level);
    const perfect = level >= 0.68 && level <= 0.9;
    if (perfect) this.pet.coins += 1;
    this.audio[perfect ? "good" : "splash"]();
    this.home();
    if (this.pet.kind === "fish") this.play("happy", 1.6);
    else
      this.go(this.den.mid === undefined ? -this.den.eatX : this.den.waterX - this.den.eatX + this.den.foodX, this.front, false, () => {
        this.dir = 1;
        this.play("drink", 3);
      });
    if (this.pet.kind === "fish") this.others(() => this.play("happy", 1.6));
    else this.meal("drink", 3);
    this.say(perfect ? this.sp.water.good : level > 1 ? "Oops, a bit of a flood. She has fresh water." : level < 0.68 ? "That's only a little water." : "Fresh water. Nearly spilled!");
    this.learn("water");
  }

  private pick(x: number, y: number) {
    const c = this.cups;
    if (!c || c.state !== "pick" || y < 30) return;
    let best = 0;
    c.x.forEach((cx, i) => {
      if (Math.abs(cx - x) < Math.abs(c.x[best]! - x)) best = i;
    });
    this.choose(best);
  }

  /** `i` counts from the left. */
  chooseCup(i: number) {
    const c = this.cups;
    if (!c || c.state !== "pick") return;
    const order = [0, 1, 2].sort((a, b) => c.x[a]! - c.x[b]!);
    this.choose(order[i]!);
  }

  private choose(i: number) {
    const c = this.cups!;
    c.chosen = i;
    c.state = "reveal";
    c.t = 0;
    if (i === c.treat) {
      c.won += 1;
      S.amuse(this.pet, 7, 2);
      this.audio.good();
      this.play("happy", 1.3);
      this.hearts(4);
    } else {
      this.audio.bad();
      S.amuse(this.pet, 3);
      this.play("look", 1.2);
    }
    this.emit();
  }

  /* ---------- her body ---------- */

  private play(name: string, len: number) {
    if (name === "speak") {
      this.bubble = { text: CALLS[this.pet.kind] ?? "Hello!", t: 1.5 };
      this.audio.chirp();
    }
    this.stopLap();
    this.act = { name, t: 0, len };
  }

  private go(x: number, y: number, fly: boolean, then?: () => void, fast = 1) {
    const d = Math.hypot(x - this.at.x, y - this.at.y);
    if (d < 4) {
      this.hop = null;
      then?.();
      return;
    }
    if (Math.abs(x - this.at.x) > 3) this.dir = Math.sign(x - this.at.x);
    this.act = { name: "none", t: 0, len: 0 };
    this.lap = null;
    delete this.pose.turn;
    if (fly) this.audio.flap();
    this.hop = { x0: this.at.x, y0: this.at.y, x1: x, y1: y, t: 0, len: fly ? 0.75 : this.pace(d) / fast, fly, then };
  }

  /** How long she takes to get somewhere: a tortoise ambles, a budgie hops. */
  private pace(d: number) {
    const [wait, speed] = ({ budgie: [0.18, 210], parrot: [0.24, 150], fish: [0.35, 120], tortoise: [0.5, 42], pony: [0.4, 62] } as Partial<Record<Kind, [number, number]>>)[this.pet.kind] ?? [0.2, 110];
    return wait + d / speed;
  }

  private hearts(n: number) {
    for (let i = 0; i < n; i++) this.bits.push({ x: this.at.x + 20 + Math.random() * 40 - 30, y: this.den.y + this.at.y - this.den.top + Math.random() * 20, vx: Math.random() * 30 - 15, vy: -38 - Math.random() * 26, t: -i * 0.09, life: 1.5, kind: "heart" });
  }

  private star() {
    for (let i = 0; i < 7; i++) this.bits.push({ x: this.at.x + 16, y: this.den.y + this.at.y - this.den.top * 0.8, vx: Math.cos(i * 0.9) * 90, vy: Math.sin(i * 0.9) * 90, t: 0, life: 0.7, kind: "star" });
  }

  private speak(text: string) {
    this.bubble = { text, t: 2.6 };
    this.audio.talk(text);
  }

  /* ---------- time ---------- */

  step(dt: number) {
    this.t += dt;
    const p = this.pet;
    const alive = p.alive;
    const lead = p.id;
    const sick = S.everyone(p).filter((m) => m.ill).map((m) => m.id);
    if (p.adopted && alive) {
      const fast = p.asleep && !p.lights ? 14 : 1;
      const slept = p.asleep;
      // Looking after her stops the clock: it shouldn't run while the tap does.
      const busy = this.mode === "water" || this.mode === "clean" || !!S.newcomer(p);
      const was = { fights: p.fights, tense: F.tense(p), born: p.litter, due: S.everyone(p).some((m) => m.due !== undefined), grown: F.grown(p) };
      S.live(p, busy ? 0 : (dt * fast) / S.DAY);
      if (p.id !== lead) this.trade(p.mates.findIndex((m) => m.id === lead));
      if (!p.alive) {
        this.reset();
        this.toast = "";
        this.at.y = 0;
        this.audio.farewell();
        S.save(p);
        this.emit();
      } else if (slept && !p.asleep) {
        this.audio.warble(12);
        this.all(() => this.play("sing", 2.2));
        this.say(`Good morning! It's day ${Math.floor(p.age) + 1} with ${p.name}.`, 4);
      } else if (!slept && p.asleep) this.reset();
      if (p.alive) this.home_(was);
      const poorly = p.alive && p.fights === was.fights && S.everyone(p).find((m) => m.ill && !sick.includes(m.id));
      if (poorly) {
        this.audio.squawk();
        this.say(`${poorly.name} isn't well. Open Check-up.`, 6);
        if (this.mode !== "water" && this.mode !== "clean") this.home();
      }
      this.danger(dt);
    }
    if (this.mode !== "clean") this.soil(dt * 0.5);
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) {
      this.toast = "";
      this.emit();
    }
    this.stepTip(dt);
    if (this.mode === "water") this.stepWater(dt);
    if (this.mode === "ball") this.stepBall(dt);
    if (this.mode === "cups") this.stepCups(dt);
    if (this.mode === "lesson") this.stepLesson(dt);
    const z = this.game;
    if (z) {
      z.run.step(dt);
      // Outdoors the mud comes with every step. It shows at once, a little at a time.
      const [rate, most] = MUDDY[p.kind]?.[z.id] ?? [0, 0];
      const out = z.run instanceof Outing ? z.run.phase === "out" : !z.run.over;
      const n = out ? Math.min(rate * dt, most - this.picked) : 0;
      if (n > 0) {
        S.muddy(p, n);
        this.picked += n;
      }
      if (z.run.over && !z.over) {
        this.finish();
        if (z.run.left === undefined) this.audio.sad();
        else this.audio.good();
        this.emit();
      }
    }
    this.stepPlan(dt);
    this.all(() => {
      this.behave(dt);
      this.pose_(dt);
      this.pet_ = Math.max(0, this.pet_ - dt * 0.7);
      this.strokes.step(dt);
    });
    for (const b of this.bits) {
      b.t += dt;
      if (b.t < 0) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.kind === "husk" || b.kind === "drop") b.vy += 420 * dt;
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    this.bubble.t -= dt;
    this.chasing = Math.max(0, this.chasing - dt);
    this.bell = Math.max(0, this.bell - dt * 0.6);
    this.crumbs = Math.max(0, this.crumbs - dt);
    this.lid += ((this.act.name === "jump" && this.act.t < this.act.len ? 1 : 0) - this.lid) * Math.min(1, dt * 9);
    this.night += ((p.lights ? (S.isNight(p) ? 0.32 : 0) : 1) - this.night) * Math.min(1, dt * 2.5);
    this.open += ((this.hazard?.id === "window" ? 1 : 0) - this.open) * Math.min(1, dt * 3);
    if ((this.emitIn -= dt) <= 0) this.emit();
    if ((this.saveIn -= dt) <= 0) {
      this.saveIn = 5;
      S.save(p);
    }
  }

  private danger(dt: number) {
    const p = this.pet;
    if (this.mode !== "home") return;
    if (this.hazard) {
      this.hazard.t += dt;
      if (this.hazard.id === "pan" && Math.random() < dt * 1.5) this.audio.sizzle();
      if (this.hazard.t > HAZARD_TIME) {
        const z = this.hazard;
        this.hazard = null;
        this.hazardIn = 150;
        p.health = Math.max(6, p.health - z.harm);
        S.catchIll(p, z.ill);
        this.audio.squawk();
        this.say(`${p.name} ${z.late}`, 6);
      }
      return;
    }
    if (p.asleep || S.isNight(p) || p.ill) return;
    if ((this.hazardIn -= dt) <= 0) {
      this.hazard = { ...this.sp.dangers[Math.random() < 0.5 ? 0 : 1], t: 0 };
      this.audio.squawk();
      this.emit();
    }
  }

  private stepWater(dt: number) {
    const w = this.pour;
    if (w.old > 0) {
      w.old = Math.max(0, w.old - dt / 1.1);
      return;
    }
    if (w.on) {
      w.level += dt * 0.42;
      if (Math.random() < dt * 14) this.audio.pour();
      if (w.level > 1.12) {
        w.on = false;
        this.filled();
      }
    }
  }

  private stepBall(dt: number) {
    const b = this.ball;
    b.x += b.vx * dt;
    b.r += (b.vx * dt) / 13;
    b.vx *= Math.exp(-dt * 0.9);
    if (b.x < -100) {
      b.x = -100;
      b.vx = Math.abs(b.vx) * 0.8;
    }
    if (b.x > 100) {
      b.x = 100;
      b.vx = -Math.abs(b.vx) * 0.8;
    }
    if (this.hop || this.act.name === "happy") return;
    const d = b.x - this.at.x;
    const slow = walks(this.pet.kind); // the tortoise has a long body, and noses it along
    if (Math.abs(d) < (slow ? 66 : 46)) {
      this.dir = Math.sign(d) || 1;
      b.vx = this.dir * (150 + Math.random() * 90) * (Math.abs(b.x) > 70 && Math.sign(b.x) === this.dir ? -1 : 1);
      b.hits += 1;
      S.amuse(this.pet, 5);
      this.pet.rest = Math.max(0, this.pet.rest - 1.2);
      this.audio.chirp();
      this.audio.tap();
      this.play("happy", 0.6);
      this.hearts(1);
      this.emit();
      if (S.refuses(this.pet, true)) {
        this.home();
        this.say("That's enough for now. She's tired.");
      }
    } else if (Math.abs(b.vx) < 120) this.go(slow ? Math.max(-46, Math.min(46, b.x - Math.sign(d) * 58)) : Math.max(-78, Math.min(78, b.x - Math.sign(d) * 34)), slow ? 0 : K.FLOOR - 8, false);
  }

  private stepCups(dt: number) {
    const c = this.cups!;
    c.t += dt;
    const speed = Math.max(0.24, 0.52 - c.round * 0.055);
    if (c.state === "show" && c.t > 1.7) {
      c.state = "mix";
      c.t = 0;
      c.swaps = 2 + c.round;
      this.mix(c);
    } else if (c.state === "mix") {
      const slot = [-88, 0, 88];
      if (c.t >= speed) {
        // Settle on exact places before the next swap.
        c.x = c.x.map((x) => slot.reduce((m, s) => (Math.abs(s - x) < Math.abs(m - x) ? s : m), slot[0]!));
        c.t = 0;
        if (--c.swaps <= 0) {
          c.state = "pick";
          this.emit();
        } else this.mix(c);
      } else {
        const k = ease(c.t / speed);
        c.x[c.a] = lerp(this.from[0]!, this.from[1]!, k);
        c.x[c.b] = lerp(this.from[1]!, this.from[0]!, k);
      }
    } else if (c.state === "reveal" && c.t > 1.5) {
      if (c.chosen === c.treat && c.round < 6) {
        c.round += 1;
        c.treat = Math.floor(Math.random() * 3);
        c.state = "show";
      } else c.state = "over";
      c.t = 0;
      this.emit();
    }
  }

  private from = [0, 0];
  private mix(c: { a: number; b: number; x: number[] }) {
    c.a = Math.floor(Math.random() * 3);
    c.b = (c.a + 1 + Math.floor(Math.random() * 2)) % 3;
    this.from = [c.x[c.a]!, c.x[c.b]!];
    this.audio.wipe();
  }

  private stepLesson(_dt: number) {
    const l = this.lesson!;
    if (l.done || this.hop || this.act.t < this.act.len) return;
    // The last thing she did has finished.
    if (this.act.name === l.trick.id && l.shown >= 5) {
      l.done = true;
      const was = this.pet.tricks[l.trick.id] ?? 0;
      const now = S.lesson(this.pet, l.trick.id, l.hits);
      l.gained = now > was;
      if (l.gained) {
        this.audio.good();
        this.hearts(6);
        this.play("happy", 1.4);
      } else this.audio.sad();
      S.save(this.pet);
      this.emit();
      return;
    }
    l.judged = false;
    const others = fillers(this.pet.kind, l.trick.id);
    if (l.gap >= 2 || (l.gap > 0 && Math.random() < 0.5)) {
      l.gap = 0;
      l.shown += 1;
      this.play(l.trick.id, Math.max(1.25, l.trick.secs * 0.62));
      if (l.trick.id === "talk") this.speak("chk-chk");
      this.emit();
    } else {
      l.gap += 1;
      this.play(others[Math.floor(Math.random() * others.length)]!, 1.1);
    }
  }

  private behave(dt: number) {
    const p = this.pet;
    this.stepTag(dt);
    if (this.hop) {
      const h = this.hop;
      h.t += dt;
      const k = Math.min(1, h.t / h.len);
      this.at.x = lerp(h.x0, h.x1, ease(k));
      this.at.y = lerp(h.y0, h.y1, ease(k));
      if (k >= 1) {
        this.hop = null;
        h.then?.();
      }
    }
    const a = this.act;
    if (a.t < a.len) {
      const was = a.t;
      a.t += dt;
      const every = (n: number) => Math.floor(was / n) !== Math.floor(a.t / n);
      if (a.name === "eat" && every(0.42)) {
        this.audio.crunch();
        for (let i = 0; i < 3; i++) this.bits.push({ x: this.guest && p.kind !== "fish" ? this.bowl : this.den.foodX, y: this.pet.kind === "fish" ? H.surface(p) + 10 : this.den.y, vx: Math.random() * 60 - 30, vy: -50 - Math.random() * 40, t: 0, life: 0.6, kind: "husk" });
      }
      if (a.name === "jump" && ((was < a.len * 0.32 && a.t >= a.len * 0.32) || (was < a.len * 0.86 && a.t >= a.len * 0.86))) {
        this.audio.splash();
        for (let i = 0; i < 12; i++) this.bits.push({ x: this.at.x + (Math.random() - 0.5) * 30, y: H.surface(p), vx: Math.random() * 160 - 80, vy: -70 - Math.random() * 110, t: 0, life: 0.8, kind: "drop" });
      }
      if (a.name === "drink" && every(0.5)) this.audio.sip();
      if (a.name === "bell" && every(0.45) && a.t > 0.3) {
        this.bell = 1;
        this.audio.bell();
      }
      if (a.name === "turn" && was < a.len * 0.35 && a.t >= a.len * 0.35) this.dir *= -1;
      if (a.name === "turn" && was < a.len * 0.75 && a.t >= a.len * 0.75) this.dir *= -1;
      if (bird(p.kind) && (a.name === "sing" || a.name === "dance") && every(0.4)) this.bits.push({ x: this.at.x + this.dir * 44, y: this.at.y - 140, vx: this.dir * 26, vy: -30, t: 0, life: 1.3, kind: "note" });
      if (a.t >= a.len && this.mode !== "lesson") this.act = { name: "none", t: 0, len: 0 };
      return;
    }
    if (!p.alive || this.hop || this.lap) return;
    if (p.asleep) {
      if (Math.random() < dt * 0.7) this.bits.push({ x: this.at.x + 40, y: this.den.y + this.at.y - (walks(p.kind) ? 62 : p.kind === "fish" ? 26 : 130), vx: 9, vy: -20, t: 0, life: 2.4, kind: "z" });
      return;
    }
    if (this.mode !== "home" || (this.idleIn -= dt) > 0) return;
    this.idleIn = 1.8 + Math.random() * 3.2;
    if (this.guest && this.aside) {
      // The others watch.
      this.dir = this.at.x > 0 ? -1 : 1;
      return this.play(Math.random() < 0.7 ? "look" : "groom", 1.8);
    }
    if (this.buds.length) this.idleIn += 1;
    if (p.ill || p.health < 25) {
      if (this.at.x !== this.spot || this.at.y !== this.rest_()) this.go(this.spot, this.rest_(), false);
      else if (Math.random() < 0.3) this.audio.sad();
      return;
    }
    const r = Math.random();
    if (!bird(p.kind)) return this.idle(r);
    if (r < 0.24) this.play("groom", 2.2);
    else if (r < 0.36) this.play("scratch", 1.2);
    else if (r < 0.56) this.go(this.buds.length ? this.stroll() : Math.round(Math.random() * 100 - 50), 0, false);
    else if (r < 0.7) {
      this.play("sing", 1.8);
      if (p.fun > 35) this.audio.warble();
    } else if (r < 0.78 && (p.tricks.talk ?? 0) >= 1) {
      this.play("talk", 1.6);
      this.speak(p.word);
    } else if (r < 0.9) this.play("look", 1.4);
    else this.dir *= -1;
  }

  private stroll() {
    const { size, roam } = this.den;
    const { kind } = this.pet;
    const { mid } = this.den;
    if (mid !== undefined) return Math.round(mid + (Math.random() * 2 - 1) * roam);
    if (this.plan.length) return this.at.x; // two of them are busy with each other
    return C.stroll(kind, this.at.x, this.buds.map((b) => b.hop?.x1 ?? b.at.x), roam, (bird(kind) ? 92 : kind === "fish" ? 90 : 130) * size, Math.random);
  }
  /** Where the bowl of one of the others stands: as far in front of her as the big one is when she eats there. */
  private get bowl() {
    const { eatX, foodX } = this.den;
    return this.at.x + this.dir * Math.abs(foodX - eatX);
  }

  private idle(r: number) {
    const p = this.pet;
    const { roam } = this.den;
    if (p.kind === "fish") {
      if (r < 0.74) {
        this.idleIn = 0.6 + Math.random() * 1.8;
        this.go(this.buds.length ? this.stroll() : Math.round((Math.random() - 0.5) * 2 * roam), Math.round(-50 + Math.random() * 100), false);
      } else if (r < 0.88) this.go(this.at.x, 6, false, () => this.play("groom", 2.6));
      else this.play("look", 1.6);
      return;
    }
    const known = this.sp.tricks.filter((t) => (p.tricks[t.id] ?? 0) >= 2);
    if (r < 0.2) this.play("groom", 2.4);
    else if (r < 0.3) this.play("scratch", 1.3);
    else if (r < 0.6) this.go(this.buds.length ? this.stroll() : Math.round((Math.random() - 0.5) * 2 * roam), 0, false);
    else if (r < 0.66 && known.length) {
      // Showing off, hoping for a treat.
      const t = known[Math.floor(Math.random() * known.length)]!;
      this.go(this.buds.length ? this.at.x : 0, 0, false, () => this.play(t.id, t.secs));
    } else if (r < 0.72 && CALLS[p.kind]) this.play("speak", 1.1);
    else if (r < 0.92) this.play("look", 1.8);
    else this.dir *= -1;
  }

  private pose_(dt: number) {
    const p = this.pet;
    const t = this.t;
    const a = this.act;
    const k = a.len ? a.t / a.len : 0;
    const inOut = Math.sin(Math.min(1, k * 1.0) * Math.PI);
    const q: Pose = { ...POSE, face: this.dir };
    this.extra = { zoom: 1, prop: "" };
    q.squash = Math.sin(t * 2.4) * 0.12;
    q.head = this.tilt;
    if (Math.random() < dt * 0.5) this.tilt = (Math.random() - 0.5) * 0.36;
    if ((this.blink -= dt) < 0) this.blink = 2 + Math.random() * 3.5;
    q.eye = this.blink < 0.13 ? 0 : 1;
    let quick = 11;

    if (!bird(p.kind)) return this.poseOther(dt, q, a.t < a.len ? a.name : "none", k);
    if (this.at.y > 20) {
      // On the tray she stands level, tail clear of the floor.
      q.lean = 0.78;
      q.head = -0.62;
    }
    const act = a.t < a.len ? a.name : "none";
    if (act === "eat" || act === "drink") {
      const dip = act === "eat" ? Math.abs(Math.sin(a.t * 7.5)) : a.t % 1 < 0.45 ? 1 : 0;
      const up = act === "drink" && !dip;
      q.lean = up ? 0.75 : 1.2 + dip * 0.2;
      q.head = up ? -1.05 : 0.38 + dip * 0.14;
      q.hx = 6;
      q.hy = up ? 0 : 6 + dip * 5;
      q.beak = act === "eat" ? 0.3 * (1 - dip) : 0;
    } else if (act === "groom") {
      q.head = 0.75;
      q.hx = -13;
      q.hy = 12 + Math.sin(a.t * 16) * 2;
      q.lean = -0.08;
      q.fluff = 0.35;
      q.eye = 0.55;
    } else if (act === "preen") {
      // Nibbling at a friend's head and neck.
      q.lean = 0.22;
      q.head = 0.16 + Math.sin(a.t * 9) * 0.05;
      q.hx = 7 + Math.sin(a.t * 13) * 2;
      q.hy = 4 + Math.sin(a.t * 5) * 3;
      q.beak = 0.12 + Math.abs(Math.sin(a.t * 13)) * 0.2;
      q.eye = 0.7;
    } else if (act === "enjoy") {
      q.head = 0.42;
      q.hx = -2;
      q.hy = 9;
      q.fluff = 0.75;
      q.eye = 0.25;
    } else if (act === "scratch") {
      q.foot = 0.75;
      q.head = 0.45 + Math.sin(a.t * 34) * 0.06;
      q.hy = 7;
      q.eye = 0.4;
    } else if (act === "wave") {
      q.foot = inOut * (0.95 + Math.sin(a.t * 15) * 0.12);
      q.head = -0.12;
      q.lean = -0.05;
    } else if (act === "sing") {
      q.head = -0.16 + Math.sin(a.t * 9) * 0.07;
      q.beak = 0.35 + Math.abs(Math.sin(a.t * 17)) * 0.5;
      q.fluff = 0.2;
    } else if (act === "talk") {
      q.head = Math.sin(a.t * 6) * 0.1;
      q.beak = 0.25 + Math.abs(Math.sin(a.t * 14)) * 0.75;
      q.lean = 0.07;
    } else if (act === "dance") {
      q.hy = Math.sin(a.t * 13) * 13;
      q.head = Math.sin(a.t * 6.5) * 0.26;
      q.squash = Math.sin(a.t * 13) * 0.9;
      q.x += Math.sin(a.t * 6.5) * 9;
      quick = 30;
    } else if (act === "happy") {
      q.y -= Math.abs(Math.sin(a.t * 10)) * 9;
      q.open = 0.55 * inOut;
      q.flap = Math.sin(a.t * 26) * 0.4;
      q.beak = 0.3;
      quick = 30;
    } else if (act === "bell") {
      q.hy = -13;
      q.hx = -4;
      q.lean = -0.14 + Math.sin(a.t * 14) * 0.05;
      q.head = -0.62 + Math.sin(a.t * 14) * 0.2;
      quick = 20;
    } else if (act === "step") {
      const on = Math.min(1, k * 4, (1 - k) * 4);
      q.x += on * 30;
      q.y -= on * 26 + Math.sin(Math.min(1, k * 4) * Math.PI) * 12;
      quick = 24;
    } else if (act === "wings") {
      // Both wings held wide, to show them off.
      const on = Math.min(1, k * 5, (1 - k) * 5);
      q.open = on;
      q.flap = Math.sin(a.t * 5) * 0.25 * on;
      q.head = -0.1;
      quick = 20;
    } else if (act === "turn") {
      q.y -= Math.abs(Math.sin(k * Math.PI * 2)) * 8;
      quick = 16;
    } else if (act === "look") {
      q.head = 0.34;
      q.hx = 4;
      q.lean = 0.12;
    } else if (act === "shake") {
      q.fluff = 1;
      q.head = Math.sin(a.t * 30) * 0.16;
      quick = 30;
    }
    if (this.mode === "cups" && act === "none") {
      const c = this.cups!;
      q.lean = 0.2;
      q.head = 0.4 + c.x[c.treat]! * 0.001;
      this.dir = c.x[c.treat]! < -30 ? -1 : c.x[c.treat]! > 30 ? 1 : this.dir;
    }
    if (this.pet_ > 0.05 && act !== "eat" && act !== "drink") {
      nicePose(p.kind, q, this.pet_, t);
    }
    if (!p.asleep) crossPose(p.kind, q, this.strokes.cross, t);
    if (p.asleep) {
      q.fluff = 0.9;
      q.eye = 0;
      q.head = 0.34;
      q.hx = -6;
      q.hy = 11;
      q.squash = Math.sin(t * 1.5) * 0.35;
      quick = 4;
    } else if (p.ill || p.health < 25) {
      q.fluff = Math.max(q.fluff, 0.95);
      q.eye = Math.min(q.eye, 0.42);
      q.hy += 7;
      q.tail = Math.sin(t * 5) * 0.09;
    } else if (S.isNight(p) || p.rest < 18) q.eye = Math.min(q.eye, 0.55);

    const h = this.hop;
    if (h) {
      const kk = Math.min(1, h.t / h.len);
      if (h.fly) {
        q.open = Math.min(1, Math.sin(kk * Math.PI) * 2.4);
        q.flap = Math.sin(t * 34);
        q.lean = 0.5;
        q.y -= Math.sin(kk * Math.PI) * 46;
      } else {
        const n = Math.max(1, Math.round(Math.hypot(h.x1 - h.x0, h.y1 - h.y0) / 34));
        q.y -= Math.abs(Math.sin(kk * Math.PI * n)) * 9;
      }
      quick = 26;
    }
    const m = 1 - Math.exp(-dt * quick);
    const o = this.pose;
    o.x = q.x;
    o.y = lerp(o.y, q.y, h ? 1 : m);
    if (Math.abs(q.y - o.y) > 60) o.y = q.y;
    o.face = lerp(o.face, q.face, 1 - Math.exp(-dt * (this.puppet.ready ? 8 : 16)));
    for (const key of ["lean", "head", "hx", "hy", "fluff", "open", "eye", "beak", "foot", "tail", "squash"] as const) o[key] = lerp(o[key], q[key], key === "eye" ? 1 - Math.exp(-dt * 22) : m);
    o.flap = q.flap;
    this.glance(dt, a.t < a.len || !!h || !!this.game);
  }

  /** In 3D she looks round: mostly at you, now and then at something else. */
  private glance(dt: number, busy: boolean) {
    if ((this.gazeIn -= dt) < 0) {
      this.gazeIn = 1.4 + Math.random() * 3.4;
      const r = Math.random();
      this.gaze = r < 0.62 ? 0.75 : r < 0.85 ? 0.1 : -0.45;
    }
    const want = this.pet.asleep ? 0 : busy ? 0.3 : this.gaze;
    this.pose.doze = lerp(this.pose.doze ?? 0, this.pet.asleep ? 1 : 0, 1 - Math.exp(-dt * 2.2));
    this.pose.look = lerp(this.pose.look ?? 0, want, 1 - Math.exp(-dt * 5));
  }

  /** The same for everyone but the birds. */
  private poseOther(dt: number, q: Pose, act: string, k: number) {
    const p = this.pet;
    const t = this.t;
    const o = this.pose;
    const kind = p.kind;
    const fish = kind === "fish";
    let quick = QUICK[act] ?? 11;
    if (fish) moveFish(q, act, this.act.t, k, t, this.extra, this.den.y + this.at.y - H.surface(p));
    else moveBeast(kind, q, act, this.act.t, k, t, this.extra);
    if (this.mode === "cups" && act === "none") {
      const x = this.cups!.x[this.cups!.treat]!;
      if (Math.abs(x) > 30) this.dir = Math.sign(x);
      if (fish) q.lean = 0.3 * this.dir;
      else q.head = 0.3;
    }
    if (this.pet_ > 0.05 && act !== "eat" && act !== "drink") {
      nicePose(kind, q, this.pet_, t);
    }
    if (!p.asleep && !fish) crossPose(kind, q, this.strokes.cross, t);
    const h = this.hop;
    // Caught, or a tortoise that has been pushed: small and still.
    if (this.tag.held > 0 && !h && !fish && kind !== "dog") {
      const c = Math.min(1, this.tag.held) * Math.max(0, 1 - this.tag.calm / 160);
      crossPose(kind, q, 0.9 * c, t);
      if (kind === "pony") q.dip = Math.max(q.dip, 0.2 * c);
      else if (kind !== "tortoise") q.lie = Math.max(q.lie, 0.75 * c);
    }
    if (this.lap) {
      q.run = kind === "rabbit" ? 0.85 : 1;
      q.step = o.step + this.lap.v * dt * ({ cat: 4.6, rabbit: 4.2, guinea: 5.5, pony: 3.6 }[kind as string] ?? 4.4);
      if (kind === "rabbit") q.y -= Math.abs(Math.sin(q.step * 0.5)) * 15;
      if (kind === "dog") q.beak = 0.25;
      quick = 26;
    }
    if (h) {
      const kk = Math.min(1, h.t / h.len);
      if (fish) {
        q.swim = t * 13;
        q.lean = Math.max(-0.5, Math.min(0.5, (h.y1 - h.y0) / 130)) * this.dir * Math.sin(kk * Math.PI);
      } else {
        q.run = kind === "rabbit" ? 0.8 : this.tag.ago < 4 ? 0.9 : 0.55;
        q.step = t * (({ hamster: 20, guinea: 18, pony: 8, tortoise: 5 } as Partial<Record<Kind, number>>)[kind] ?? 11);
        if (kind === "rabbit") q.y -= Math.abs(Math.sin(kk * Math.PI * Math.max(1, Math.round(Math.abs(h.x1 - h.x0) / 40)))) * 15;
      }
      quick = 26;
    }
    if (p.asleep) {
      q.eye = 0;
      const stands = fish || kind === "pony" || kind === "tortoise";
      q.lie = stands ? 0 : 1;
      q.tail = 0;
      q.hy = stands ? 0 : 9;
      q.head = stands ? 0 : 0.24;
      if (kind === "pony") q.dip = 0.22; // ponies doze on their feet
      if (kind === "tortoise") q.fluff = 0.85; // tucked into her shell
      q.beak = 0;
      q.squash = Math.sin(t * 1.5) * 0.9;
      if (fish) q.swim = t * 1.6;
      quick = 4;
    } else if (p.ill || p.health < 25) {
      q.fluff = 1;
      q.eye = Math.min(q.eye, 0.42);
      q.beak = 0;
      if (fish) {
        q.lean = 0.4 + Math.sin(t * 0.8) * 0.12;
        q.swim = t * 2.4;
      } else if (kind === "tortoise") {
        q.fluff = 0.45;
        q.tail = 0;
      } else if (kind === "pony") {
        q.fluff = 0;
        q.dip = act === "none" && !h ? 0.36 : q.dip;
        q.tail = 0;
      } else if (act === "none" && !h) {
        q.lie = 0.85;
        q.hy = 8;
        q.tail = 0;
      }
    } else if (S.isNight(p) || p.rest < 18) q.eye = Math.min(q.eye, 0.55);

    const run = this.game?.run;
    if (run?.pose) {
      Object.assign(q, POSE, { eye: 1, swim: t * 5 });
      run.pose(q, t);
      this.at = { x: q.x, y: 0 };
      this.dir = q.face;
      q.x = 0;
      q.y /= run.size ?? 1;
      o.y = q.y;
      quick = 22;
    }
    const m = 1 - Math.exp(-dt * quick);
    o.x = q.x;
    o.y = lerp(o.y, q.y, h || this.lap ? 1 : m);
    o.face = act === "spin" || act === "circle" ? q.face : lerp(o.face, q.face, 1 - Math.exp(-dt * (this.puppet.ready ? 8 : 16)));
    this.glance(dt, act !== "none" || !!h || !!this.lap || !!run?.pose);
    for (const key of ["lean", "head", "hx", "hy", "fluff", "open", "eye", "beak", "foot", "tail", "squash", "sit", "lie", "rear", "dip", "run"] as const) o[key] = lerp(o[key], q[key], m);
    o.roll = q.roll;
    o.step = q.step;
    o.swim = q.swim;
  }

  /* ---------- drawing ---------- */

  private draw() {
    const g = this.g;
    if (!g || !this.w || !this.canvas) return;
    const d = this.canvas.width / this.w;
    const p = this.pet;
    g.setTransform(d, 0, 0, d, 0, 0);
    if (this.mode === "water") {
      K.drawSink(g, this.w, this.h, this.pour.level, this.pour.old, this.pour.on, this.t);
      return;
    }
    this.all(() => this.paintArt(g, d));
    this.paintCubs(d);
    if (this.game?.run.draw) {
      g.lineCap = "round";
      g.lineJoin = "round";
      this.game.run.draw(g, this.w, this.h, this.t);
      return;
    }
    const den = this.den;
    const v: K.View = { ...this.view, counter: den.counter, floor: den.floor };
    const stable = p.kind === "pony";
    const rk = `${stable}${den.counter}${p.wall}${this.w}x${this.h}`;
    if (rk !== this.roomKey) {
      this.roomKey = rk;
      const c = this.room ?? document.createElement("canvas");
      const k = this.s * Math.min(d, 1.5) * 0.72;
      c.width = Math.ceil(v.w * k);
      c.height = Math.ceil((v.bottom - v.top) * k);
      const rg = c.getContext("2d");
      if (rg) {
        rg.setTransform(k, 0, 0, k, (v.w / 2) * k, -v.top * k);
        if (stable) paintStable(rg, v, p);
        else K.paintRoom(rg, v, p);
      }
      this.room = c;
    }
    const want = this.mode === "clean" ? { ...den.clean } : { x: 0, y: (v.top + v.bottom) / 2, z: 1 };
    if (want.z > 1) {
      // On a wide screen there's room to see all of her without coming so close.
      want.z = Math.min(want.z, Math.max(1.05, this.h / this.s / 300));
      const half = this.h / this.s / want.z / 2;
      want.y = Math.min(want.y, v.bottom - half);
    }
    const m = Math.min(1, 0.14);
    this.cam.x += (want.x - this.cam.x) * m;
    this.cam.y += (want.y - this.cam.y) * m;
    this.cam.z += (want.z - this.cam.z) * m;
    if (want.z === 1 && Math.abs(this.cam.z - 1) < 0.004) this.cam = { ...want };
    const z = this.s * this.cam.z;
    g.translate(this.w / 2, this.h / 2);
    g.scale(z, z);
    g.translate(-this.cam.x, -this.cam.y);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.drawImage(this.room!, -v.w / 2, v.top, v.w, v.bottom - v.top);
    if (!stable) K.paintSky(g, v, p.clock, this.open);
    const bad = this.hazard?.id ?? "";
    const smoke = bad === "pan" ? Math.min(1, 0.35 + this.hazard!.t / 12) : 0;
    if (!stable) K.drawPan(g, v, smoke, this.t);
    if (H.onHer(p.kind) && this.mode !== "clean" && p.adopted) H.drawHints(g, p);
    H.drawHome(g, v, p, { t: this.t, night: this.night, tint: this.foodTint, hazard: bad, bell: this.bell, crumbs: this.crumbs > 0, turn: this.wheel });
    const messes = H.onHer(p.kind) || !p.adopted ? [] : Array.from(this.mud, (_, i) => this.messAt(i)).filter((m) => m.left > 0.02);
    const over = p.kind === "fish";
    if (!over) for (const x of messes) H.drawMess(g, p.kind, x);
    if (p.ill && p.ill.doses > 0) H.drawCare(g, p);
    const run = this.game?.run;

    if (p.alive) {
      if (this.mode === "ball") this.drawBall(g);
      if (this.act.name === "step" || this.lesson?.trick.id === "step") {
        const yy = this.act.name === "step" && this.act.t < this.act.len ? -24 : -12;
        g.fillStyle = "#c08a4e";
        g.beginPath();
        g.roundRect(-4, yy, v.w / 2 + 10, 9, 5);
        g.fill();
        g.fillStyle = "rgba(255,235,190,.4)";
        g.fillRect(0, yy + 1.5, v.w / 2, 2);
      }
      run?.back?.(g, this.t);
      // Those further back first.
      const row: { i: number; y: number }[] = [];
      const alone = this.mode === "clean" && H.onHer(p.kind);
      if (!alone) this.others((i) => row.push({ i, y: this.den.y + (p.kind === "fish" ? 0 : this.at.y) + (bird(p.kind) ? this.at.x * 0.01 : 0) }));
      row.push({ i: -1, y: den.y + (p.kind === "fish" ? 0 : this.at.y) + (this.mode === "home" ? 0 : 20) });
      row.sort((a, b) => a.y - b.y);
      const { litter } = p;
      const due = S.everyone(p).find((m) => m.due !== undefined);
      const nest = !alone && this.mode === "home" && (litter || (due && F.YOUNG[p.kind].eggs));
      const floor = H.DENS[p.kind].y;
      const birds = bird(p.kind);
      if (nest && birds) this.drawFamily(g, floor);
      if (p.split && birds && this.mode === "home") N.drawBowls(g, p, this.foodTint);
      row.forEach(({ i }, at) => {
        this.with(i, () => this.drawHer(g));
        // The wall stands between one row and the next.
        if (p.split && !birds && this.mode === "home" && at < row.length - 1) N.drawFence(g, (row[at]!.y + row[at + 1]!.y) / 2 + 2, p.kind === "hamster" || p.kind === "tortoise" ? 34 : p.kind === "pony" ? 62 : 46);
      });
      if (p.split && birds && this.mode === "home") N.drawBars(g, p);
      if (nest && !birds) this.drawFamily(g, floor);
    } else this.drawFarewell(g);
    H.drawFront(g, p, this.t, bad, this.lid);
    if (over)
      for (const x of messes) H.drawMess(g, p.kind, x);
    H.drawRing(g, bad, this.t);
    run?.front?.(g, this.t);
    if (this.cups) this.drawCups(g);
    if (this.mode === "clean" && this.cloth.on) {
      g.save();
      g.translate(this.cloth.x, this.cloth.y);
      g.fillStyle = "#f2c64b";
      g.beginPath();
      g.roundRect(-24, -13, 48, 26, 7);
      g.fill();
      g.strokeStyle = "rgba(160,110,10,.5)";
      g.lineWidth = 1.5;
      for (let i = -14; i <= 14; i += 9) {
        g.beginPath();
        g.moveTo(i, -9);
        g.lineTo(i, 9);
        g.stroke();
      }
      g.restore();
    }
    for (const b of this.bits) this.drawBit(g, b);
    if (this.bubble.t > 0) this.drawBubble(g);

    if (this.night > 0.01) {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.globalCompositeOperation = "multiply";
      g.fillStyle = `rgba(48,58,112,${0.8 * this.night})`;
      g.fillRect(0, 0, this.w, this.h);
      g.globalCompositeOperation = "source-over";
    }
    if (smoke > 0.6) {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = `rgba(110,108,112,${(smoke - 0.6) * 0.5})`;
      g.fillRect(0, 0, this.w, this.h);
    }
  }

  /* ---------- quarrels, the wall and babies ---------- */

  /** The wall goes up or comes down. Up is always safe. */
  wall(up: boolean) {
    const p = this.pet;
    if (!p.mates.length || p.split === up || p.kind === "fish") return;
    p.split = up;
    this.plan = [];
    this.audio.tap();
    this.roomKey = "";
    this.settle();
    this.playIn = 6;
    this.say(up ? F.APART : "The wall is down. Watch them.", 4);
    S.save(p);
  }
  /** The two who like each other least face each other. In a fight one chases the other away. No one is badly hurt. */
  private quarrel(fight: boolean) {
    const p = this.pet;
    const all = S.everyone(p);
    if (all.length < 2 || p.kind === "fish") return;
    const won = all.find((m) => m.id === p.won && fight) ?? all[Math.random() < 0.5 ? 0 : 1]!;
    const lost = all.find((m) => m.id === p.lost && fight && m !== won) ?? all.find((m) => m !== won)!;
    let a = 0, b = 0;
    this.as(won.id, () => (a = this.at.x));
    this.as(lost.id, () => (b = this.at.x));
    const { size, roam } = this.den;
    const nose = bird(p.kind) ? 58 * size : p.kind === "tortoise" ? 80 * size : Math.abs(this.den.eatX - this.den.foodX) * 0.9;
    const s = a <= b ? 1 : -1;
    const mid = Math.max(-1, Math.min(1, (a + b) / 2 / Math.max(1, roam))) * Math.max(0, roam - nose);
    const go = (x: number, fast: number) => () => this.go(x, this.rest_(), false, undefined, fast);
    const t = 0.15 + Math.max(this.pace(Math.abs(mid - s * nose - a)), this.pace(Math.abs(mid + s * nose - b))) / 1.6;
    this.later(0, won.id, go(mid - s * nose, 1.6));
    this.later(0, lost.id, go(mid + s * nose, 1.6));
    for (const [id, face] of [[won.id, s], [lost.id, -s]] as const)
      this.later(t, id, () => {
        this.dir = face as 1 | -1;
        this.play("look", 1.3);
        this.idleIn = 3;
      });
    const loud = () => {
      this.play(bird(p.kind) ? "wings" : "speak", 0.8);
      this.bubble = { text: CROSS[p.kind] ?? "", t: 1.5 };
      this.audio.squawk();
    };
    this.later(t + 1.3, won.id, loud);
    if (fight) {
      this.later(t + 1.7, lost.id, () => this.dust());
      this.later(t + 2.1, lost.id, () => this.dust());
    }
    const far = s * Math.max(roam, nose);
    this.later(t + 2.3, lost.id, go(far, fight ? 2.4 : 1.4));
    if (fight) this.later(t + 2.5, won.id, go(far - s * nose * 1.7, 2));
    this.later(t + 4.4, lost.id, () => this.play("look", 1.6));
  }
  private dust() {
    for (let i = 0; i < 12; i++) this.bits.push({ x: this.at.x + Math.random() * 50 - 25, y: this.den.y + this.at.y - Math.random() * this.den.top * 0.7, vx: Math.random() * 60 - 30, vy: -10 - Math.random() * 24, t: 0, life: 0.8 + Math.random() * 0.3, kind: "puff" });
  }
  /** What has changed between them since a moment ago. */
  private home_(was: { fights: number; tense: boolean; born?: F.Litter; due: boolean; grown: boolean }) {
    const p = this.pet;
    const y = F.YOUNG[p.kind];
    if (p.fights > was.fights) {
      if (this.mode !== "home") this.home();
      this.plan = [];
      this.quarrel(true);
      this.audio.squawk();
      this.say(F.FIGHT, 8);
      this.due = null;
      S.save(p);
    } else if (F.tense(p) && !was.tense) {
      if (this.mode === "home") {
        this.plan = [];
        this.quarrel(false);
      }
      this.say(F.WARNING, 6);
    } else if (p.litter && !was.born) {
      const mum = S.everyone(p).find((m) => m.id === p.litter!.mum);
      const n = p.litter.size;
      this.audio.warble();
      this.hearts(6);
      this.say(n === 1 ? `${mum?.name ?? p.name} has a ${y.baby}!` : `${mum?.name ?? p.name} has ${n} ${y.babies}!`, 6);
      this.due = "family";
      S.save(p);
    } else if (!was.due && !p.litter) {
      const mum = S.everyone(p).find((m) => m.due !== undefined);
      if (!mum) return;
      this.say(y.eggs ? `${mum.name} has laid eggs.` : `${mum.name} is going to have babies.`, 6);
      this.due = "family";
    } else if (F.grown(p) && !was.grown) this.say(`The ${p.litter!.coats.length === 1 ? y.baby : y.babies} can go to new homes now.`, 6);
  }
  rehome() {
    if (!F.rehome(this.pet)) return;
    this.audio.good();
    S.save(this.pet);
    this.emit();
  }
  operate() {
    if (!F.fix(this.pet)) return;
    this.audio.good();
    this.say(`${this.pet.name} is back from the vet. Let her rest.`, 5);
    S.save(this.pet);
  }

  private cubs: { doll: Puppet; pic: HTMLCanvasElement; key: string; art: Body["art"] }[] = [];
  /** The babies are drawn small, two pictures for all of them, each brought up to date in turn. */
  private paintCubs(d: number) {
    const l = this.pet.litter;
    if (!l || this.mode !== "home") return;
    const p = this.pet;
    const coats = [...new Set(l.coats)];
    for (let i = 0; i < 2; i++) {
      const colour = coats[i % coats.length]!;
      const cub = (this.cubs[i] ??= { doll: new Puppet(), pic: document.createElement("canvas"), key: "", art: null });
      const key = `${p.kind}${p.breed}${colour}cub`;
      if (cub.key !== key) {
        cub.key = key;
        const dress: Dress = { breed: p.breed, colour, mark: "", eye: eyeTint(p.kind, ""), wear: undefined };
        cub.doll.want(p.kind, dress, true, key);
        cub.art = this.flat(this.g!, dress, true, Math.min(3, this.s * d));
        cub.pic.width = cub.pic.height = 0;
      }
      if (cub.pic.width && Math.floor(this.t * 14) % 2 !== i) continue;
      const k = Math.min(2.2, this.s * d * 0.62);
      const side = Math.round(300 * k);
      if (cub.pic.width !== side) cub.pic.width = cub.pic.height = side;
      const g = cub.pic.getContext("2d");
      if (!g) continue;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, side, side);
      g.setTransform(k, 0, 0, k, side / 2, side * 0.72);
      const up = l.age / F.YOUNG[p.kind].grow > 0.45;
      const q = N.cubPose(p.kind, up, this.t, i);
      if (cub.doll.here < 1) this.paintFlat(g, q, cub.art);
      cub.doll.paint(g, q, this.t);
    }
  }
  private drawFamily(g: Ctx, floor: number) {
    const p = this.pet;
    const l = p.litter;
    N.drawNest(g, p.kind, floor, "back");
    if (!l) N.drawEggs(g, p.kind, floor, 4);
    else
      N.babies(p.kind, floor, l, this.t).forEach((b, i) => {
        const pic = this.cubs[i % 2]?.pic;
        if (!pic?.width) return;
        const w = 300 * b.s;
        g.save();
        g.translate(b.x, b.y);
        if (p.kind === "fish" && b.face !== (i % 2 ? -1 : 1)) g.scale(-1, 1);
        g.drawImage(pic, -w / 2, -w * 0.72, w, w);
        g.restore();
      });
    N.drawNest(g, p.kind, floor, "front");
  }

  private drawHer(g: Ctx) {
    const { den } = this;
    const { kind } = this.pet;
    const run = this.game?.run;
    const ring = this.extra.prop === "hoop";
    if (ring) H.drawRingBack(g, this.at.x, den.y, 46);
    this.zoom += (this.extra.zoom - this.zoom) * 0.2;
    const size = (run?.size ?? den.size) * this.zoom * (this.lap ? 1 + (this.at.y / DEEP) * 0.3 : 1);
    const { act } = this;
    // The others have small bowls of their own, put down for the meal.
    if (this.guest && kind !== "fish" && (act.name === "eat" || act.name === "drink") && act.t < act.len) {
      g.save();
      g.globalAlpha = Math.min(1, act.t * 5, (act.len - act.t) * 5);
      const eats = act.name === "eat";
      K.dish(g, this.bowl, eats ? 70 : 80, !eats, eats ? this.foodTint : "", 0, bird(kind) ? 8 : den.y + (kind === "tortoise" ? 14 : 14), bird(kind) ? 0.8 : 0.86);
      g.restore();
    }
    g.save();
    g.translate(this.at.x, den.y + this.at.y);
    g.scale(size, size);
    this.paintPet(g, this.pose);
    if (this.mode === "clean" && H.onHer(kind))
      for (let i = 0; i < 12; i++) {
        const [x, y] = this.puppet.place(i) ?? this.flatAt(i, this.pose.lie);
        this.stuck[i] = [this.at.x + x * size, den.y + this.at.y + y * size];
      }
    if (this.extra.prop === "seed") drawThing(g, "sunflower", 26 * Math.sign(this.pose.face), -44, 0.62, 0.5);
    g.restore();
    if (ring) H.drawRingFront(g, this.at.x, den.y, 46);
  }

  /** Her looks, painted again when they change. */
  private paintArt(g: Ctx, d: number) {
    const p = this.pet;
    const young = S.isYoung(p);
    const ak = `${p.kind}${p.breed}${p.colour}${Object.values(p.style)}${young}${this.w}x${this.h}`;
    if (ak !== this.artKey) {
      this.artKey = ak;
      const res = Math.min(5, this.s * d * 1.1 * Math.max(1, this.den.size));
      const dress: Dress = { breed: p.breed, colour: p.colour, mark: p.style.mark, eye: eyeTint(p.kind, p.style.eyes), wear: wearTint(p.style.wear) || undefined };
      this.puppet.want(p.kind, dress, young, `${p.kind}${p.breed}${p.colour}${Object.values(p.style)}${young}`);
      this.art = this.flat(g, dress, young, res);
    }
  }

  private flat(g: Ctx, dress: Dress, young: boolean, res: number) {
    const p = this.pet;
    return p.kind === "budgie" ? paintBird(dress, young, res) : p.kind === "fish" ? paintFish(dress, young, res) : p.kind === "parrot" ? paintParrot(dress, young, res) : p.kind === "tortoise" ? paintTortoise(dress, young, res) : paintBeast(g, p.kind, dress, young, res);
  }

  private paintPet(g: Ctx, q: Pose) {
    const { kind } = this.pet;
    if (this.puppet.ready) {
      const flying = q.open > 0.5;
      if (!bird(kind) && kind !== "fish" && !flying) this.puppet.shade(g, q);
      if (this.puppet.here < 1) this.paintFlat(g, q);
      this.puppet.mud = H.onHer(kind) && this.pet.adopted ? this.mud : undefined;
      if (this.puppet.paint(g, q, this.t)) return;
    }
    this.paintFlat(g, q);
    if (H.onHer(kind) && this.pet.adopted) this.flatMud(g, q);
  }
  /** Where dirt number `i` is on the flat pet, in the units of her pose. */
  private flatAt(i: number, lie = 0): [number, number] {
    const { kind, breed } = this.pet;
    const m = H.messAt(kind, i, breed);
    const { size, y } = H.DENS[kind];
    // Lying down, her body is lower, and the dirt with it.
    const low = Math.min(1, lie);
    return kind === "tortoise" ? [m.x / size, (m.y - y) / size] : [m.x / size, ((m.y - y) / size - (kind === "pony" ? 0 : 24) * (1 - low)) * (1 - low * 0.42)];
  }
  private flatMud(g: Ctx, q: Pose) {
    const { kind } = this.pet;
    this.mud.forEach((left, i) => {
      if (left < 0.02) return;
      const [x, y] = this.flatAt(i, q.lie);
      g.save();
      g.translate(q.x + x * q.face, q.y + y);
      g.scale(0.85, 0.85);
      H.drawMess(g, kind, { x: 0, y: 0, kind: i % 3, left: left * Math.min(1, Math.abs(q.face) * 1.4) });
      g.restore();
    });
  }

  /** The pet as she was before 3D: for a phone that can't draw it, and while the 3D one is being made. */
  private paintFlat(g: Ctx, q: Pose, art: Body["art"] = this.art) {
    const { kind } = this.pet;
    if (bird(kind)) drawBird(g, art as BirdArt, q);
    else if (kind === "fish") drawFish(g, art as FishArt, q);
    else if (kind === "tortoise") drawTortoise(g, art as TortoiseArt, q);
    else drawBeast(g, art as BeastArt, q);
  }

  private drawBall(g: Ctx) {
    const b = this.ball;
    g.fillStyle = "rgba(40,20,5,.3)";
    g.beginPath();
    g.ellipse(b.x + 2, K.FLOOR + 6, 14, 4, 0, 0, 7);
    g.fill();
    g.save();
    g.translate(b.x, K.FLOOR - 8);
    g.rotate(b.r);
    ["#e2574c", "#f3b43f", "#3f86c6", "#4aa564"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 14, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      g.fill();
    });
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 4, 0, 7);
    g.fill();
    g.restore();
    g.fillStyle = "rgba(255,255,255,.4)";
    g.beginPath();
    g.ellipse(b.x - 5, K.FLOOR - 15, 4, 2.5, -0.6, 0, 7);
    g.fill();
  }

  private drawCups(g: Ctx) {
    const c = this.cups!;
    const base = this.den.cupY;
    c.x.forEach((x, i) => {
      let lift = 0;
      if (c.state === "show" && i === c.treat) lift = Math.min(1, c.t * 4, (1.6 - c.t) * 4);
      if ((c.state === "reveal" || c.state === "over") && (i === c.chosen || (c.t > 0.6 && i === c.treat) || (c.state === "over" && i === c.treat))) lift = c.state === "over" ? 1 : Math.min(1, c.t * 5);
      lift = Math.max(0, lift);
      const swap = c.state === "mix" && (i === c.a || i === c.b) ? Math.sin(Math.min(1, c.t / Math.max(0.24, 0.52 - c.round * 0.055)) * Math.PI) * (i === c.a ? 9 : -7) : 0;
      if (i === c.treat && lift > 0.05) {
        if (this.pet.kind === "budgie") K.drawMillet(g, x, base - 6, 1);
        else drawThing(g, this.sp.treatPic, x, base - 12, 0.95);
      }
      K.drawCup(g, x, base + swap, lift, "#4b8f9b");
    });
  }

  private drawFarewell(g: Ctx) {
    // A small bunch of flowers where she used to be, and one feather from a budgie.
    const { kind } = this.pet;
    if (kind !== "budgie") {
      g.translate(-36 * 1.5, this.den.y + (kind === "fish" ? H.TANK.bed - 6 : -4) - K.FLOOR * 1.5);
      g.scale(1.5, 1.5);
      this.flowers(g);
      g.scale(1 / 1.5, 1 / 1.5);
      g.translate(36 * 1.5, -(this.den.y + (kind === "fish" ? H.TANK.bed - 6 : -4) - K.FLOOR * 1.5));
      return;
    }
    g.save();
    g.translate(-34, K.FLOOR - 6);
    g.rotate(-0.22);
    const p = this.art as BirdArt;
    g.scale(0.62, 0.62);
    g.rotate(-1.95);
    g.drawImage(p.tail.c, -28, -8, p.tail.c.width / p.tail.k, p.tail.c.height / p.tail.k);
    g.restore();
    this.flowers(g);
  }

  private flowers(g: Ctx) {
    for (const [x, y, c] of [[24, -16, "#f7f2ff"], [38, -22, "#f4c6d6"], [50, -14, "#fbe9a8"], [36, -9, "#ffffff"]] as const) {
      g.strokeStyle = "#5f8f4e";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(36, K.FLOOR + 6);
      g.lineTo(x, K.FLOOR + y);
      g.stroke();
      g.fillStyle = c;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.ellipse(x + Math.cos(i * 1.05) * 5, K.FLOOR + y + Math.sin(i * 1.05) * 5, 4, 2.7, i * 1.05, 0, 7);
        g.fill();
      }
      g.fillStyle = "#e0a93a";
      g.beginPath();
      g.arc(x, K.FLOOR + y, 2.6, 0, 7);
      g.fill();
    }
  }

  private drawBit(g: Ctx, b: Bit) {
    if (b.t < 0) return;
    const k = b.t / b.life;
    g.save();
    g.translate(b.x, b.y);
    g.globalAlpha = Math.min(1, (1 - k) * 2);
    if (b.kind === "heart") {
      g.fillStyle = "#e8496a";
      g.scale(0.9, 0.9);
      g.beginPath();
      g.moveTo(0, 7);
      g.bezierCurveTo(-13, -2, -7, -12, 0, -5);
      g.bezierCurveTo(7, -12, 13, -2, 0, 7);
      g.fill();
    } else if (b.kind === "star") {
      g.fillStyle = "#f7b92f";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 3 : 7;
        g.lineTo(Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r);
      }
      g.fill();
    } else if (b.kind === "note") {
      g.fillStyle = "#3a3f58";
      g.strokeStyle = "#3a3f58";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 5, 4.4, 3.3, -0.4, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(4, 4);
      g.lineTo(4, -10);
      g.quadraticCurveTo(9, -8, 9, -2);
      g.stroke();
    } else if (b.kind === "puff") {
      const r = 9 + k * 15;
      const dust = g.createRadialGradient(0, 0, 1, 0, 0, r);
      dust.addColorStop(0, "rgba(236,226,208,.85)");
      dust.addColorStop(1, "rgba(236,226,208,0)");
      g.fillStyle = dust;
      g.fillRect(-r, -r, r * 2, r * 2);
    } else if (b.kind === "z") {
      g.fillStyle = "#e9edff";
      g.font = `800 ${13 + k * 10}px Manrope, sans-serif`;
      g.fillText("z", 0, 0);
    } else {
      g.fillStyle = b.kind === "husk" ? "#e2c083" : "#8fd0ee";
      g.beginPath();
      g.ellipse(0, 0, 2.6, 1.6, b.t * 9, 0, 7);
      g.fill();
    }
    g.restore();
  }

  private drawBubble(g: Ctx) {
    g.font = "700 15px Manrope, sans-serif";
    const text = this.bubble.text;
    const w = g.measureText(text).width + 22;
    const lim = this.view.w / 2 - w / 2 - 6;
    const x = Math.max(-lim, Math.min(lim, this.at.x + this.dir * 62));
    const y = this.den.y + this.at.y - this.den.top - 40;
    g.globalAlpha = Math.min(1, this.bubble.t * 3);
    g.fillStyle = "#fffdf7";
    g.beginPath();
    g.roundRect(x - w / 2, y - 15, w, 30, 14);
    g.moveTo(x - this.dir * 14, y + 13);
    g.lineTo(this.at.x + this.dir * 34, y + 30);
    g.lineTo(x - this.dir * 2, y + 13);
    g.fill();
    g.fillStyle = "#2f2a26";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, x, y + 0.5);
    g.textAlign = "start";
    g.textBaseline = "alphabetic";
    g.globalAlpha = 1;
  }
}
