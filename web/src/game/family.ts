import type { Kind } from "./kinds";
import type { Own, Pet } from "./sim";

/**
 * Boys and girls, quarrels and babies. Who fights whom, and who can have babies, follows what vets
 * and animal charities say about the real animals. Babies come much faster than in real life.
 */

export type Sex = "f" | "m";

export interface Litter {
  mum: number; // the id of the mother
  coats: string[];
  age: number;
  size: number; // how many there were to begin with
}

interface Facts {
  /** Days of her time until they come, and then until they can leave. */
  wait: number;
  grow: number;
  few: number;
  many: number;
  eggs?: boolean;
  baby: string;
  babies: string;
  /** Who can have the operation that stops babies. The others are kept apart instead. */
  op?: "both" | "m";
}

export const YOUNG: Record<Kind, Facts> = {
  dog: { wait: 2.5, grow: 3, few: 3, many: 5, baby: "puppy", babies: "puppies", op: "both" },
  cat: { wait: 2.5, grow: 3, few: 2, many: 5, baby: "kitten", babies: "kittens", op: "both" },
  rabbit: { wait: 1.5, grow: 2.5, few: 4, many: 6, baby: "baby rabbit", babies: "baby rabbits", op: "both" },
  hamster: { wait: 1, grow: 2, few: 5, many: 6, baby: "baby hamster", babies: "baby hamsters" },
  guinea: { wait: 2.5, grow: 2, few: 2, many: 4, baby: "baby guinea pig", babies: "baby guinea pigs", op: "m" },
  fish: { wait: 0.5, grow: 2, few: 3, many: 6, eggs: true, baby: "baby goldfish", babies: "baby goldfish" },
  tortoise: { wait: 2.5, grow: 2.5, few: 1, many: 4, eggs: true, baby: "baby tortoise", babies: "baby tortoises" },
  budgie: { wait: 1.2, grow: 2.5, few: 3, many: 5, eggs: true, baby: "chick", babies: "chicks" },
  parrot: { wait: 1.8, grow: 3.5, few: 2, many: 3, eggs: true, baby: "chick", babies: "chicks" },
  pony: { wait: 4, grow: 4, few: 1, many: 1, baby: "foal", babies: "foals", op: "m" },
};
export const OP_COST = 12;

/** Tiny kinds that can share a home if they grew up together. All other hamsters live alone. */
const TINY = ["roborovski", "winterwhite"];

/** How cross these two make each other, in points a day. At 100 there is a fight. */
export function heat(k: Kind, breed: string, a: Own, b: Own, n: number): number {
  const same = a.sex === b.sex;
  const boys = same && a.sex === "m";
  const whole = !a.fixed || !b.fixed;
  const fresh = Math.min(a.home ?? 99, b.home ?? 99) < 2; // one of them has only just moved in
  switch (k) {
    case "dog": return (same && whole ? 22 : 10) + (fresh ? 12 : 0);
    case "cat": return (boys && whole ? 90 : 14) + (fresh ? 60 : 0);
    case "rabbit": return whole ? (same ? 170 : 60) : fresh ? 60 : 6;
    case "hamster": return TINY.includes(breed) ? 90 : 330;
    case "guinea": return boys ? (n > 2 ? 150 : 26) : 8;
    case "fish": return 0;
    case "tortoise": return boys ? 170 : same ? 24 : 110;
    case "budgie": return (n > 2 ? 16 : 8) + (same && a.sex === "f" ? 12 : 0);
    case "parrot": return same ? 130 : 60;
    case "pony": return (boys && whole ? 90 : 8) + (fresh ? 45 : 0);
  }
}

/** The quarrels at home over a while. True when it came to a fight. */
export function quarrel(p: Pet, d: number, away: boolean, rnd: () => number): boolean {
  const all: Own[] = [p, ...p.mates].filter((m) => !m.trial);
  if (all.length < 2 || p.split) {
    p.strife = Math.max(0, p.strife - 170 * d);
    return false;
  }
  let sum = 0;
  let worst: [Own, Own] = [all[0]!, all[1]!];
  let top = -1;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const h = heat(p.kind, p.breed, all[i]!, all[j]!, all.length);
      if (h > top) [top, worst] = [h, [all[i]!, all[j]!]];
    }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) sum += heat(p.kind, p.breed, all[i]!, all[j]!, all.length) * 0.3;
  sum += top * 0.7; // the two who like each other least matter most
  // Hungry or bored pets fall out sooner. Goldfish never really fight.
  if (sum > 0) sum *= (p.food < 20 || p.water < 20 ? 3 : 1) * (p.asleep ? 0.3 : 1);
  if (sum > 0 && p.food < 20) sum += 40;
  const calm = 30;
  // Nobody is hurt while the game is closed.
  p.strife = Math.max(0, Math.min(away ? Math.max(70, p.strife) : 100, p.strife + (sum - calm) * d));
  if (p.strife < 100 || p.asleep) return false;
  const lost = worst[rnd() < 0.5 ? 0 : 1];
  const won = worst[0] === lost ? worst[1] : worst[0];
  p.strife = 60;
  p.fights += 1;
  p.lost = lost.id;
  p.won = won.id;
  lost.health = Math.max(25, lost.health - 22);
  lost.fun = Math.max(0, lost.fun - 25);
  won.fun = Math.max(0, won.fun - 12);
  if (!lost.ill) lost.ill = { kind: "bite", doses: 0, wait: 0 };
  return true;
}
/** Do they show that a fight is coming? */
export const tense = (p: Pet) => p.mates.length > 0 && !p.split && p.strife > 45;

/** Babies on the way, born, and growing. */
export function brood(p: Pet, d: number, rnd: () => number) {
  const f = YOUNG[p.kind];
  const all: Own[] = [p, ...p.mates].filter((m) => !m.trial);
  for (const m of all) m.home = (m.home ?? 99) + d;
  if (p.litter) {
    // They only grow while their mother has what she needs.
    if (p.food > 8 && p.water > 8) p.litter.age += d;
    return;
  }
  const mum = all.find((m) => m.due !== undefined);
  if (mum) {
    mum.due! -= d;
    if (mum.due! > 0) return;
    mum.due = undefined;
    const size = f.few + Math.floor(Math.min(0.999, rnd()) * (f.many - f.few + 1));
    const looks = [mum.colour, p.sire ?? mum.colour];
    p.litter = { mum: mum.id, age: 0, size, coats: Array.from({ length: size }, (_, i) => looks[i % 2]!) };
    return;
  }
  if (p.split || p.asleep || p.food < 35 || p.water < 35 || tense(p)) return;
  const dad = all.find((m) => m.sex === "m" && !m.fixed && m.health > 60 && !m.ill);
  const she = all.find((m) => m.sex === "f" && !m.fixed && m.health > 60 && !m.ill && m.age > 0.5);
  if (dad && she && rnd() < 1.3 * d) {
    she.due = f.wait;
    p.sire = dad.colour;
  }
}
export const grown = (p: Pet) => !!p.litter && p.litter.age >= YOUNG[p.kind].grow;

/** One of them leaves for a good home. */
export function rehome(p: Pet): boolean {
  if (!p.litter || !grown(p)) return false;
  p.litter.coats.pop();
  p.homed += 1;
  p.coins += 3;
  if (!p.litter.coats.length) p.litter = undefined;
  return true;
}

/** The small operation at the vet that stops babies. */
export function canFix(p: Pet): string {
  const { op } = YOUNG[p.kind];
  if (!op || (op === "m" && p.sex === "f")) return "never";
  if (p.fixed) return "done";
  if (p.due !== undefined || p.litter?.mum === p.id) return "She has babies to look after first.";
  if (p.ill || p.health < 70) return "She must be well first.";
  return p.coins < OP_COST ? `You need ${OP_COST - p.coins} more coins.` : "";
}
export function fix(p: Pet) {
  if (canFix(p)) return false;
  p.coins -= OP_COST;
  p.fixed = true;
  p.health -= 12;
  p.strife *= 0.5;
  return true;
}

/* ---------- words ---------- */

const LINES: Record<Kind, string[]> = {
  dog: ["A girl and a boy dog can have puppies. Puppies grow in their mother's belly for nine weeks.", "A small operation at the vet stops a dog having puppies.", "Every puppy needs a good home. Finding one takes time."],
  cat: ["A cat can have kittens when it's only four months old.", "Kittens grow in their mother's belly for nine weeks. Often there are four.", "A small operation at the vet stops kittens. Boy cats may fight less after it too."],
  rabbit: ["Two rabbits can soon become lots of rabbits. A vet can stop that with a small operation.", "Don't touch baby rabbits for the first ten days. Only look.", "Baby rabbits stay with their mother for eight weeks."],
  hamster: ["Keep boys and girls apart. One mother can have eight babies.", "Leave a mother and babies alone for a week. Scared mothers may hurt their babies.", "After a fight, hamsters must live apart for good."],
  guinea: ["A boy and some girls live well together, once the boy has had a small operation.", "Baby guinea pigs grow in their mother's belly for about nine weeks.", "Having a first baby late is very dangerous for a guinea pig. Ask a vet."],
  fish: ["Goldfish lay eggs on plants. The babies hatch in about three days.", "Big goldfish eat eggs and tiny fish. The babies need a tank of their own."],
  tortoise: ["A boy tortoise may chase and push a girl until the girl is ill. Keep them apart.", "Tortoise eggs need about two months in a warm box.", "A tortoise can live for fifty years. So a baby needs a home for a very long time."],
  budgie: ["Budgies lay eggs in a nest box. With no nest box, there are fewer eggs.", "Budgie eggs hatch after about eighteen days.", "Girls with a nest can fight badly. Keep only one pair in a cage."],
  parrot: ["Grey parrots lay two to four eggs, and sit on them for four weeks.", "Dark little corners make parrots want a nest. Then they can get cross.", "Boy cockatoos can badly hurt a girl. Keep them apart."],
  pony: ["A foal grows in its mother's belly for eleven months.", "Is a foal being born? Tell the vet, in case help is needed.", "A foal needs its mother for eight months or more. Never take it away all at once."],
};
export const familyLines = (k: Kind) => LINES[k];

export const FAST = "In this game babies grow up fast. Real ones take much longer.";
export const WARNING = "Look, they're getting cross! Put the wall up before they fight.";
export const FIGHT = "They had a fight! Put the wall up. Then open Check-up.";
export const HANDS = "Never put your hands between pets that fight. Call a grown-up.";
export const APART = "Good. Now everyone has a safe place.";

/** People who would like a baby. Each time there's a good home and one that isn't, with why not. */
export const GOOD_HOMES = [
  "We've read all about them, and everything is ready.",
  "Someone is at home most of the day, with time to play.",
  "We've saved money for food and for the vet.",
  "We all want one, and we'll look after it for its whole life.",
];
export const BAD_HOMES: [say: string, why: string][] = [
  ["It's a surprise present. Nobody knows about it yet.", "A pet should never be a surprise. Everyone at home must want it."],
  ["We're out all day, every day.", "A pet that's always alone gets sad and ill."],
  ["We only want it while it's small and cute.", "Babies grow up. A pet needs care for its whole life."],
  ["We don't have money for a vet.", "Every pet needs a vet some day. That costs money."],
];
export const HOMES_HELP = "Which home is better? Choose with care.";
export const FAMILY_SHARED = [FAST, WARNING, FIGHT, HANDS, APART, HOMES_HELP, ...GOOD_HOMES, ...BAD_HOMES.flat()];
