/** How a four-legged pet or a fish holds herself in everything she does. */
import type { Pose } from "./art";
import type { Kind } from "./species";

/** Bigger when she comes up close; props she needs for the trick. */
export interface Extra {
  zoom: number;
  prop: "" | "seed" | "hoop";
}

export const QUICK: Record<string, number> = { shake: 30, peek: 22, happy: 26, spin: 24, circle: 30, zigzag: 30, jump: 30, hoop: 30, hop: 30, roll: 40, eat: 16, scratch: 24 };

const bell = (k: number, edge = 5) => Math.max(0, Math.min(1, k * edge, (1 - k) * edge));
const soft = (t: number) => t * t * (3 - 2 * t);
/** One quick turn on the spot: right, left, right. */
export const turning = (k: number) => Math.cos(Math.min(1, k * 1.15) * Math.PI * 2);

export function moveBeast(kind: Kind, q: Pose, act: string, a: number, k: number, t: number, x: Extra) {
  const on = soft(bell(k));
  const wag = kind === "dog" ? Math.sin(t * 9) * 0.35 : kind === "cat" ? Math.sin(t * 1.7) * 0.3 : 0;
  q.tail = wag;
  switch (act) {
    case "eat":
      q.dip = 0.9 + Math.sin(a * 11) * 0.1;
      q.beak = Math.max(0, Math.sin(a * 11)) * 0.35;
      q.eye = 0.7;
      break;
    case "drink":
      q.dip = 0.96 + Math.sin(a * 16) * 0.04;
      q.eye = 0.75;
      break;
    case "groom": // washing: a paw to her face
      if (kind === "tortoise") {
        // A good stretch: neck and one front leg.
        q.hx = 10 * on;
        q.foot = 0.5 * on;
        q.eye = 0.6;
        break;
      }
      if (kind === "pony") {
        // Nibbles an itch by her knee.
        q.dip = 0.5 * on;
        q.head = 0.1 + Math.sin(a * 14) * 0.05;
        q.eye = 0.5;
        break;
      }
      q.sit = kind === "rabbit" || kind === "guinea" ? 0.6 : on;
      if (kind === "dog") {
        q.head = 0.35;
        q.hy = 10 + Math.sin(a * 12) * 3;
      } else {
        q.foot = 0.9 + Math.sin(a * 13) * 0.18;
        q.head = 0.22 + Math.sin(a * 13) * 0.1;
        q.hy = 7;
      }
      q.eye = 0.35;
      break;
    case "scratch":
      if (kind === "tortoise") {
        q.fluff = 0.55 * on;
        q.eye = 0.4;
        break;
      }
      if (kind === "pony") {
        // Stamps a hoof and swishes the flies away.
        q.foot = Math.max(0, Math.sin(a * 9)) * 0.5;
        q.tail = Math.sin(t * 14) * 0.6;
        q.head = 0.08;
        break;
      }
      q.sit = 1;
      q.head = 0.32 + Math.sin(a * 38) * 0.05;
      q.squash = Math.sin(a * 38) * 0.7;
      q.eye = 0.3;
      break;
    case "sit":
      q.sit = on;
      q.head = 0.06;
      break;
    case "paw":
      q.sit = kind === "rabbit" || kind === "pony" ? 0 : Math.min(1, on * 1.6);
      if (kind === "hamster") q.rear = on;
      q.foot = on * (1.05 + Math.sin(a * 9) * 0.12);
      q.head = -0.1;
      break;
    case "down":
      q.lie = on;
      break;
    case "flop":
      q.y -= Math.sin(Math.min(1, k * 5) * Math.PI) * 26;
      q.lie = k > 0.12 ? on : 0;
      q.head = 0.42 * on;
      q.fluff = 0.4 * on;
      q.eye = 1 - 0.75 * on;
      break;
    case "sing":
    case "speak":
      q.beak = Math.max(0, Math.sin(a * (kind === "dog" ? 15 : 6.5))) * 0.95;
      q.head = -0.12 - q.beak * 0.1;
      q.hy = -q.beak * 5;
      q.squash = q.beak;
      break;
    case "spin":
      q.face = kind === "tortoise" ? Math.cos(k * Math.PI * 2) : turning(k);
      q.run = 0.7;
      q.step = t * (kind === "tortoise" ? 7 : 20);
      break;
    case "roll":
      q.lie = Math.min(1, bell(k, 7));
      q.roll = Math.max(0, Math.min(1, (k - 0.2) / 0.55));
      q.eye = 0.6;
      break;
    case "stand":
      q.rear = on;
      q.foot = 0.25 * on;
      q.head = -0.05 + Math.sin(a * 3) * 0.08;
      break;
    case "hold":
      q.rear = on;
      q.foot = 0.55 * on;
      q.beak = Math.max(0, Math.sin(a * 13)) * 0.3 * on;
      q.head = 0.08;
      if (on > 0.5) x.prop = "seed";
      break;
    case "boop":
      q.hx = 16 * on;
      q.hy = 4 * on;
      q.head = -0.05;
      q.lean = 0.1 * on;
      x.zoom = 1 + 0.12 * on;
      break;
    case "come":
      x.zoom = 1 + 0.24 * on;
      q.y += 10 * on;
      if (k < 0.2 || k > 0.8) {
        q.run = 0.9;
        q.step = t * (kind === "tortoise" ? 7 : kind === "pony" ? 11 : 18);
        if (kind === "rabbit") q.y -= Math.abs(Math.sin(k * 5 * Math.PI)) * 16;
      }
      break;
    case "stretch":
      q.hy = -20 * on;
      q.hx = 9 * on;
      q.head = -0.28 * on;
      q.rear = 0.16 * on;
      break;
    case "peek": {
      // In she goes, out she pops.
      const hid = k < 0.6 ? soft(Math.min(1, k * 6)) : 1 - soft(Math.min(1, (k - 0.6) * 9));
      q.fluff = hid;
      q.eye = hid > 0.5 ? 0 : 1;
      q.hx = k > 0.68 ? 12 * bell((k - 0.68) / 0.32, 4) : 0;
      break;
    }
    case "smile":
      q.head = -0.34 * on;
      q.hy = -8 * on;
      q.beak = on * (0.85 + Math.sin(a * 12) * 0.15);
      q.eye = 1 - 0.5 * on;
      break;
    case "bow":
      q.dip = 0.62 * on;
      q.lean = 0.16 * on;
      q.foot = 0.34 * on;
      q.eye = 1 - 0.6 * on;
      break;
    case "hop": {
      if (kind === "guinea") {
        // Popcorning: little leaps with a twist, the way a happy guinea pig does.
        const n = Math.abs(Math.sin(k * Math.PI * 3));
        q.y -= n * 38 * Math.min(1, (1 - k) * 6);
        q.lean = Math.sin(k * Math.PI * 6) * 0.22;
        q.run = 0.9;
        q.step = t * 16;
        q.beak = 0.3;
        break;
      }
      const j = Math.max(0, Math.min(1, (k - 0.22) / 0.5));
      q.y -= Math.sin(j * Math.PI) * 74;
      q.lean = j > 0 && j < 1 ? (j - 0.5) * 0.9 : 0;
      q.lie = k < 0.22 ? k * 2.4 : 0;
      q.run = j > 0 && j < 1 ? 1.2 : 0;
      q.step = 0.5;
      break;
    }
    case "happy":
      if (kind === "tortoise") {
        q.head = -0.16 + Math.sin(a * 6) * 0.1;
        q.hy = Math.sin(a * 6) * 5 - 5;
        q.beak = 0.3;
        break;
      }
      q.y -= Math.abs(Math.sin(a * 9)) * (kind === "rabbit" ? 22 : kind === "guinea" ? 16 : 12);
      q.beak = kind === "dog" ? 0.7 : 0.25;
      q.open = 0.4;
      if (kind === "dog") q.tail = Math.sin(t * 24) * 0.6;
      break;
    case "look":
      q.head = Math.sin(a * 2.4) * 0.3;
      q.hx = 5;
      break;
    case "shake":
      q.fluff = 1;
      q.head = Math.sin(a * 30) * 0.2;
      q.squash = Math.sin(a * 36) * 0.8;
      q.eye = 0.2;
      break;
    default:
      if (kind === "dog") q.beak = Math.sin(t * 0.7) > 0 ? 0.34 + Math.sin(t * 9) * 0.06 : 0;
      if (kind === "pony") q.tail = Math.max(0, Math.sin(t * 0.9)) * Math.sin(t * 6) * 0.35;
      if (kind === "rabbit" || kind === "hamster" || kind === "guinea") q.hy += Math.sin(t * 13) * 0.7;
  }
}

/** `up` is how far above her resting place the surface is. */
export function moveFish(q: Pose, act: string, a: number, k: number, t: number, x: Extra, up: number) {
  const on = soft(bell(k));
  q.swim = t * 5;
  q.y += Math.sin(t * 1.3) * 5;
  q.lean = Math.sin(t * 0.9) * 0.05;
  q.beak = Math.max(0, Math.sin(t * 2.2)) * 0.25;
  const way = Math.sign(q.face) || 1;
  switch (act) {
    case "eat":
      q.lean = -0.5 * way * on;
      q.beak = 0.3 + Math.abs(Math.sin(a * 7)) * 0.7;
      q.x += Math.sin(a * 7) * 4;
      break;
    case "come":
      x.zoom = 1 + 0.42 * on;
      q.y += 12 * on;
      break;
    case "kiss":
      x.zoom = 1 + 0.3 * on;
      q.beak = Math.abs(Math.sin(a * 6));
      q.x += Math.sin(a * 6) * 5 * way;
      break;
    case "circle":
    case "spin": {
      const r = k * Math.PI * 2;
      q.x += Math.sin(r) * 46;
      q.y -= (1 - Math.cos(r)) * 27;
      q.face = Math.cos(r) >= 0 ? 1 : -1;
      q.lean = -Math.sin(r) * 0.5 * Math.sign(q.face);
      q.swim = t * 14;
      break;
    }
    case "zigzag":
      q.x += (k - 0.5) * 110 * on;
      q.y += Math.asin(Math.sin(k * Math.PI * 5)) * 26;
      q.face = 1;
      q.lean = Math.sign(Math.cos(k * Math.PI * 5)) * 0.45;
      q.swim = t * 15;
      break;
    case "hoop":
      q.x += -62 + soft(k) * 140 - (k > 0.92 ? (k - 0.92) * 975 : 0);
      q.face = 1;
      q.swim = t * 13;
      x.prop = "hoop";
      break;
    case "jump": {
      const j = Math.max(0, Math.min(1, (k - 0.25) / 0.6));
      q.y += k < 0.25 ? k * 110 : 27 - Math.sin(j * Math.PI) * (up + 92) - j * 27;
      q.x += (j - 0.5) * 60 * (k < 0.25 ? 0 : 1);
      q.lean = (k < 0.25 ? -0.4 : -1 + j * 2) * way;
      q.swim = t * 17;
      break;
    }
    case "happy":
    case "sing":
    case "speak":
      q.y -= Math.sin(a * 8) * 11;
      q.lean = Math.cos(a * 8) * 0.25;
      q.swim = t * 14;
      break;
    case "shake":
      q.x += Math.sin(a * 30) * 4;
      q.swim = t * 20;
      break;
    case "look":
      q.lean = Math.sin(a * 2.2) * 0.3;
      break;
    case "groom": // a browse along the gravel
    case "scratch":
      q.y += 46 * on;
      q.lean = 0.55 * way * on;
      q.beak = Math.abs(Math.sin(a * 5)) * 0.6 * on;
      break;
  }
}

/** What she does in a lesson when it isn't the trick: things that can't be mistaken for it. */
export function fillers(kind: Kind, trick: string): string[] {
  const all: Record<Kind, string[]> = {
    dog: ["look", "scratch", "groom", "spin", "speak", "down"],
    cat: ["look", "scratch", "groom", "spin", "speak", "stand"],
    rabbit: ["look", "scratch", "groom", "spin", "hop", "stand"],
    hamster: ["look", "scratch", "groom", "spin", "come", "roll"],
    guinea: ["look", "scratch", "groom", "spin", "hop", "stand"],
    tortoise: ["look", "groom", "scratch", "spin", "stand", "stretch"],
    parrot: ["groom", "scratch", "look", "wave", "turn", "sing", "dance", "wings"],
    pony: ["look", "groom", "scratch", "smile", "bow", "come"],
    fish: ["look", "groom", "shake", "zigzag", "circle", "come"],
    budgie: ["groom", "scratch", "look", "wave", "turn", "sing", "dance"],
  };
  const alike: Record<string, string[]> = {
    sit: ["scratch", "groom"], peek: ["scratch"], stretch: ["groom", "look"], bow: ["groom"], wave: ["scratch"], paw: ["groom", "scratch"], boop: ["look"], kiss: ["come"], come: ["boop"], stand: ["paw"], hold: ["stand"], talk: ["sing"], speak: ["sing"], flop: ["down"], roll: ["down"], hoop: ["zigzag"], step: [],
  };
  return all[kind].filter((a) => a !== trick && !(alike[trick] ?? []).includes(a));
}
