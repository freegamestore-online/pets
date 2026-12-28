/**
 * What a finger on her does. Each animal likes to be stroked in some places and not in others,
 * and this knows where the finger is and how she takes it. The facts are in the guides (see free.ts).
 */
import type { Pose } from "./art";
import type { Kind } from "./kinds";

export type Part = "head" | "ears" | "neck" | "back" | "belly" | "rump" | "tail" | "legs";
export type Feeling = "" | "nice" | "fine" | "cross" | "enough";

const beast = (high: number, bone: number): Part => {
  // The order the bones have in world/four.ts.
  if (bone === 4 || bone === 5) return "head";
  if (bone === 6 || bone === 7) return "ears";
  if (bone === 2 || bone === 3) return "neck";
  if (bone === 0 || bone === 1) return high < 0.34 ? "belly" : bone === 0 ? "rump" : "back";
  if (bone >= 8 && bone <= 12) return "tail";
  // The top of a leg is the shoulder, and that is a good place.
  if (bone === 13 || bone === 16) return high > 0.4 ? "neck" : "legs";
  if (bone === 19 || bone === 23) return high > 0.4 ? "rump" : "legs";
  return "legs";
};
const flyer = (high: number, bone: number): Part => (bone >= 2 && bone <= 6 ? "head" : bone >= 7 && bone <= 9 ? "tail" : bone >= 20 ? "legs" : bone === 1 && high > 0.6 ? "neck" : high < 0.4 ? "belly" : "back");
const slow = (bone: number): Part => (bone === 0 ? "back" : bone <= 4 ? "head" : bone === 13 ? "tail" : "legs");

/** Which part of her a bone belongs to. `high` is how far up her the finger is, 0 to 1. */
export const partOf = (kind: Kind, bone: number, high: number): Part => (kind === "tortoise" ? slow(bone) : kind === "budgie" || kind === "parrot" ? flyer(high, bone) : beast(high, bone));

/** The same for the flat pet: `x` is -1 at her tail and 1 at her nose. */
export function partAt(kind: Kind, x: number, high: number): Part {
  if (kind === "budgie" || kind === "parrot") return high > 0.66 ? "head" : high < 0.22 ? "tail" : "back";
  if (high > 0.55 && x > 0.2) return "head";
  if (kind === "tortoise") return high > 0.3 ? "back" : "legs";
  if (high < 0.3) return "legs";
  return x < -0.72 ? "tail" : x > 0.2 ? "neck" : "back";
}

/** 1: loves it. 0: doesn't mind. -1: wants it to stop. */
const TASTE: Record<Kind, Partial<Record<Part, 1 | -1>>> = {
  dog: { neck: 1, back: 1, ears: -1, head: -1, tail: -1, legs: -1, belly: -1 },
  cat: { head: 1, ears: 1, neck: 1, belly: -1, tail: -1, rump: -1, legs: -1 },
  rabbit: { head: 1, ears: 1, neck: -1, belly: -1, tail: -1, legs: -1, rump: -1 },
  guinea: { head: 1, ears: 1, belly: -1, legs: -1, rump: -1 },
  hamster: { back: 1, neck: 1, head: -1, belly: -1, legs: -1, tail: -1 },
  pony: { neck: 1, back: 1, head: -1, ears: -1, belly: -1, tail: -1, legs: -1, rump: -1 },
  tortoise: { back: 1, head: -1, legs: -1, tail: -1 },
  budgie: { head: 1, neck: 1, back: -1, belly: -1, tail: -1, legs: -1 },
  parrot: { head: 1, neck: 1, back: -1, belly: -1, tail: -1, legs: -1 },
  fish: { head: -1, back: -1, tail: -1, belly: -1, neck: -1, legs: -1, ears: -1, rump: -1 },
};
export const taste = (kind: Kind, part: Part) => TASTE[kind][part] ?? 0;

/** How many finger lengths she takes before she has had enough. Cats say so first. */
const ENOUGH: Partial<Record<Kind, number>> = { cat: 900, rabbit: 1400, guinea: 1100, hamster: 600, budgie: 700, parrot: 1000, tortoise: 900 };

/** Keeps how she feels about being stroked. */
export class Strokes {
  /** How cross she is, and how far this stroke has gone. */
  cross = 0;
  long = 0;
  /** While this runs she wants to be left alone. */
  alone = 0;

  /** The finger went `d` over one part of her. */
  feel(kind: Kind, part: Part, d: number): Feeling {
    if (this.alone > 0) return "";
    const like = taste(kind, part);
    if (like < 0) {
      this.cross += d / 130;
      if (this.cross >= 1) return this.stop("cross");
      return "";
    }
    this.cross = Math.max(0, this.cross - d / 300);
    this.long += d;
    if (this.long > (ENOUGH[kind] ?? 1e9)) return this.stop("enough");
    return like > 0 ? "nice" : "fine";
  }

  private stop(f: Feeling): Feeling {
    this.alone = 3;
    this.cross = 1;
    this.long = 0;
    return f;
  }

  lift() {
    this.long *= 0.5;
  }

  step(dt: number) {
    this.alone = Math.max(0, this.alone - dt);
    if (this.alone <= 0) this.cross = Math.max(0, this.cross - dt * 0.35);
    this.long = Math.max(0, this.long - dt * 60);
  }
}

/** How she shows that she'd like it to stop. */
export function crossPose(kind: Kind, q: Pose, c: number, t: number) {
  if (c < 0.12) return;
  switch (kind) {
    case "cat": // the tail swishes and she sinks away from the hand
      q.tail = Math.sin(t * 9) * 0.75 * c;
      q.hy += 5 * c;
      q.head = -0.12 * c;
      q.eye = 1;
      break;
    case "dog": // turns her head away, tail low, licks her lips
      q.tail = 0;
      q.head = -0.2 * c;
      q.hy += 6 * c;
      q.beak = Math.max(0, Math.sin(t * 7)) * 0.2 * c;
      break;
    case "pony": // stamps and swishes
      q.foot = Math.max(0, Math.sin(t * 7)) * 0.5 * c;
      q.tail = Math.sin(t * 13) * 0.7 * c;
      q.head = -0.14 * c;
      break;
    case "tortoise":
      q.fluff = Math.max(q.fluff, 0.95 * Math.min(1, c * 1.4));
      break;
    case "budgie":
    case "parrot":
      q.lean = -0.22 * c;
      q.beak = 0.5 * c;
      q.open = Math.max(q.open, 0.22 * c);
      q.eye = 1;
      break;
    default: // low, still and wide-eyed
      q.lie = Math.max(q.lie, 0.6 * c);
      q.hy += 5 * c;
      q.head = 0;
      q.eye = 1;
  }
}

/** Strokes she likes: eyes half shut, leaning in. */
export function nicePose(kind: Kind, q: Pose, n: number, t: number) {
  if (n <= 0.05) return;
  q.eye = Math.min(q.eye, 1 - 0.95 * n);
  if (kind === "budgie" || kind === "parrot") {
    // Head down with the feathers up: the way a bird asks for more.
    q.head = (0.55 + Math.sin(t * 2.2) * 0.12) * n;
    q.hy += 9 * n;
    q.fluff = Math.max(q.fluff, 0.85 * n);
    q.lean += Math.sin(t * 2.2) * 0.07 * n;
    return;
  }
  if (kind === "tortoise") {
    // The neck comes right out, and she sways from side to side.
    q.hx += (9 + Math.sin(t * 1.6) * 3) * n;
    q.hy -= 5 * n;
    q.foot = Math.max(q.foot, 0.25 * n);
    return;
  }
  if (kind === "dog") {
    // Head up into the hand, the whole back end wagging, mouth open.
    q.head = (-0.22 + Math.sin(t * 2.6) * 0.1) * n;
    q.tail = Math.sin(t * 20) * 0.95 * n;
    q.lean += Math.sin(t * 20) * 0.03 * n;
    q.beak = Math.max(q.beak, 0.32 * n);
    q.eye = Math.max(q.eye, 0.35);
    return;
  }
  if (kind === "cat") {
    // Pushes up against the hand, tail in the air, kneading.
    q.head = (-0.26 + Math.sin(t * 2.4) * 0.16) * n;
    q.hy -= 3 * n;
    q.dip = Math.max(q.dip, 0.16 * n);
    q.foot = Math.max(0, Math.sin(t * 5)) * 0.35 * n;
    q.tail = Math.sin(t * 1.8) * 0.4 * n;
    return;
  }
  if (kind === "pony") {
    // The neck stretches, the head drops and the lip hangs.
    q.head = (0.3 + Math.sin(t * 1.7) * 0.08) * n;
    q.hy += 9 * n;
    q.hx += 5 * n;
    q.beak = Math.max(q.beak, (0.12 + Math.sin(t * 6) * 0.1) * n);
    return;
  }
  // The small ones melt flat under the hand.
  q.head = 0.2 * n;
  q.hy += 5 * n;
  q.lie = Math.max(q.lie, 0.95 * n);
  q.squash = Math.sin(t * 5) * 0.3 * n;
}
