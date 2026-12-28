/** Everything about the pet that isn't drawing: needs, illness, bond, tricks and time. */
import { BREEDS, breedFor, breedOf, PLAIN, type Style } from "./breeds";
import { saveKey } from "./copy";
import { brood, type Litter, quarrel, type Sex, tense } from "./family";
import { type Food, type IllKind, type Item, type Kind, SPECIES, illness } from "./species";

export type { Sex } from "./family";
export const DAY = 600; // seconds in one of her days while you play
export const AWAY_DAY = 86400; // away from the game she lives in real time
const NIGHT = 0.83;
const MORNING = 0.27;

export type Need = "food" | "water" | "fun" | "clean" | "rest";
export const NEEDS: Need[] = ["food", "water", "fun", "clean", "rest"];

export const TRICK_MAX = 5;

export interface Ill {
  kind: IllKind;
  doses: number;
  wait: number; // days until the next dose may be given
}

/** What belongs to one pet alone. The bowls, the home, bedtime and the coins are shared by all who live together. */
export interface Own {
  id: number; // stays hers for life, so she keeps her place in the home
  name: string;
  colour: string;
  style: Style;
  cared: number;
  age: number;
  fun: number;
  health: number;
  ill: Ill | null;
  bond: number;
  tricks: Record<string, number>;
  word: string;
  sex: Sex;
  fixed?: boolean; // has had the operation that stops babies
  due?: number; // days until her babies come
  home?: number; // days since she moved in with others
  trial?: boolean; // she's only being looked at, and doesn't live here yet
}
const OWN = ["trial", "id", "name", "colour", "style", "cared", "age", "fun", "health", "ill", "bond", "tricks", "word", "sex", "fixed", "due", "home"] as const;
/** As many of one kind and breed as can live in one copy of the game. */
export const MOST = 3;

export interface Past {
  name: string;
  kind: Kind;
  breed?: string;
  colour: string;
  days: number;
  tricks: number;
}

export interface Pet extends Own {
  v: 1;
  kind: Kind;
  adopted: boolean; // once true, her kind never changes
  breed: string; // "" is a plain one, as every pet was before breeds came
  clock: number;
  food: number;
  water: number;
  clean: number;
  rest: number;
  asleep: boolean;
  lights: boolean;
  alive: boolean;
  cause: string;
  coins: number;
  owned: string[];
  wall: string;
  lastFood: string;
  same: number;
  seen: number;
  best: Record<string, number>; // per game
  past: Past[];
  split: boolean; // the wall is up, and each has a place of her own
  strife: number; // 0 to 100, and then they fight
  fights: number;
  lost: number;
  won: number;
  litter?: Litter;
  sire?: string; // the coat of the father
  homed: number; // babies who found a good home
  mates: Own[]; // the others who live with her; the pet's own fields are those of the one being looked after now
}

/** A new pet. After a loss it's always the same kind of animal, because this copy is hers for good. */
export function fresh(old?: Pet, kind: Kind = old?.kind ?? "dog"): Pet {
  const sp = SPECIES[kind];
  const breed = old?.kind === kind ? old.breed : BREEDS[kind][0]!.id;
  return {
    v: 1,
    kind,
    adopted: false,
    name: sp.name,
    breed,
    style: { ...PLAIN },
    colour: breedOf(kind, breed).coats[0]!.id,
    cared: -1,
    age: 0,
    clock: 0.36,
    food: 26,
    water: 20,
    fun: 60,
    clean: 90,
    rest: 95,
    health: 100,
    ill: null,
    asleep: false,
    lights: true,
    alive: true,
    cause: "",
    coins: old?.coins ?? 10,
    bond: 0,
    tricks: {},
    owned: old?.owned ?? [],
    wall: old?.wall ?? "cream",
    lastFood: "",
    same: 0,
    word: "hello",
    seen: Date.now(),
    best: old?.best ?? {},
    past: old?.past ?? [],
    id: 0,
    sex: "f",
    split: false,
    strife: 0,
    fights: 0,
    lost: -1,
    won: -1,
    homed: old?.homed ?? 0,
    mates: [],
  };
}

/** Puts one of her mates in the lead, and her in the mate's place. Doing it again puts them back. */
export function swap(p: Pet, i: number) {
  const m = p.mates[i];
  if (!m) return;
  for (const k of OWN) {
    const mine = p[k];
    (p as unknown as Record<string, unknown>)[k] = m[k];
    (m as unknown as Record<string, unknown>)[k] = mine;
  }
}
/** Does something for each pet that lives here, each in the lead in turn. */
export function each(p: Pet, f: (i: number) => void) {
  f(-1);
  for (let i = 0; i < p.mates.length; i++) {
    swap(p, i);
    f(i);
    swap(p, i);
  }
}
export const count = (p: Pet) => 1 + p.mates.length;
/** Everyone's names: "Kiwi", "Kiwi and Pip", "Kiwi, Pip and Bo". Always in the order they moved in. */
export const everyone = (p: Pet) => [p as Own, ...p.mates].filter((m) => !m.trial).sort((a, b) => a.id - b.id);
export const newcomer = (p: Pet) => p.mates.find((m) => m.trial);
export const names = (p: Pet) => {
  const all = everyone(p).map((m) => m.name);
  return all.length < 2 ? all[0]! : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`;
};

/** Another of the same kind and breed moves in. */
export function befriend(p: Pet, o: { name: string; colour: string; style: Style; sex?: Sex }): boolean {
  if (!p.adopted || !p.alive || count(p) >= MOST) return false;
  const id = Math.max(...everyone(p).map((m) => m.id)) + 1;
  p.mates.push({ id, sex: o.sex ?? "f", home: 0, name: o.name, colour: o.colour, style: { ...o.style }, cared: -1, age: 0, fun: 70, health: 100, ill: null, bond: 0, tricks: {}, word: "hello" });
  p.food = Math.min(p.food, 70);
  p.water = Math.min(p.water, 70);
  return true;
}
/** After a loss, the one who has lived here longest among those who are left. */
export function nextMate(p: Pet): boolean {
  if (!p.mates.length) return false;
  p.mates.sort((a, b) => a.id - b.id);
  const m = p.mates.shift()!;
  p.strife = 0;
  if (!p.mates.length) p.split = false;
  for (const k of OWN) (p as unknown as Record<string, unknown>)[k] = m[k];
  p.alive = true;
  p.cause = "";
  p.asleep = isNight(p);
  p.lights = !p.asleep;
  return true;
}

/** How much living with others of their kind cheers them. Dogs, birds, rabbits and the like are never bored so fast. */
const COMPANY: Record<Kind, number> = { dog: 0.75, cat: 1, rabbit: 0.65, hamster: 1.15, guinea: 0.6, fish: 0.75, tortoise: 1.1, budgie: 0.65, parrot: 0.7, pony: 0.65 };

const clamp = (v: number) => Math.max(0, Math.min(100, v));
export const isNight = (p: Pet) => p.clock > NIGHT || p.clock < MORNING;
export const isYoung = (p: Pet) => p.age < 8;
export const bondLevel = (p: Pet) => Math.min(10, 1 + Math.floor((Math.sqrt(1 + p.bond / 5) - 1) * 1.25));
export const bondPart = (p: Pet) => {
  const l = bondLevel(p);
  if (l >= 10) return 100;
  const at = (n: number) => (((n - 1) / 1.25 + 1) ** 2 - 1) * 5;
  return ((p.bond - at(l)) / (at(l + 1) - at(l))) * 100;
};
export const learned = (p: Pet) => Object.values(p.tricks).filter((n) => (n ?? 0) > 0).length;

/** Points of health lost per day when a need is completely empty. */
const HARM: Record<Need, number> = { food: 22, water: 26, clean: 8, fun: 5, rest: 5 };
const DROP: Record<Need, number> = { food: 85, water: 95, fun: 125, clean: 38, rest: 130 };

export function catchIll(p: Pet, kind: IllKind) {
  if (!p.ill && p.alive) p.ill = { kind, doses: 0, wait: 0 };
}

/** Move their lives on by `days`. `away` is when the game is closed: they put themselves to bed. */
export function live(p: Pet, days: number, away = false, rnd: () => number = Math.random) {
  if (!p.adopted || !p.alive) return;
  let left = days;
  while (left > 0 && p.alive) {
    const d = Math.min(left, 0.01);
    left -= d;
    home(p, d, away);
    quarrel(p, d, away, rnd);
    brood(p, d, rnd);
    self(p, d, rnd);
    for (let i = 0; i < p.mates.length && p.alive; i++) {
      swap(p, i);
      self(p, d, rnd);
      // One who dies stays in the lead, so that she is the one who is said goodbye to.
      if (p.alive) swap(p, i);
    }
  }
}

/** What they share: bowls, bedding, light and sleep. More mouths empty the bowls faster. */
function home(p: Pet, d: number, away: boolean) {
  p.clock = (p.clock + d) % 1;
  const night = isNight(p);
  if (away) {
    p.asleep = night;
    p.lights = !night;
  } else if (p.asleep && !night && p.rest > 60) {
    p.asleep = false;
    p.lights = true;
  } else if (!p.asleep && p.rest <= 4) p.asleep = true;
  const slow = p.asleep ? 0.45 : 1;
  const more = breedOf(p.kind, p.breed).need ?? {};
  const n = p.mates.length;
  // A mother with babies eats and drinks for all of them.
  const young = p.litter ? 1.1 + p.litter.coats.length * 0.06 : [p, ...p.mates].some((m) => m.due !== undefined) ? 1.15 : 1;
  p.food = clamp(p.food - DROP.food * (more.food ?? 1) * (1 + n * 0.35) * young * d * slow);
  p.water = clamp(p.water - DROP.water * (more.water ?? 1) * (1 + n * 0.35) * young * d * slow);
  // A coat gets dirty slowly by itself: it's walks that bring the mud. A cage, a pen or a tank gets dirty all day long.
  p.clean = clamp(p.clean - (coated(p.kind) ? 20 : DROP.clean) * (more.clean ?? 1) * (coated(p.kind) ? 1 : 1 + n * 0.5) * d * slow);
  // Sleeping with the light on is poor sleep.
  p.rest = clamp(p.rest + (p.asleep ? (p.lights ? 150 : 260) : -DROP.rest * (more.rest ?? 1)) * d);
}

/** What each has for herself: age, fun, health and illness. */
function self(p: Pet, d: number, rnd: () => number) {
  p.age += d;
  const more = breedOf(p.kind, p.breed).need ?? {};
  const toys = 1 - 0.09 * SPECIES[p.kind].toys.filter((o) => p.owned.includes(o.id)).length;
  const company = p.mates.length && !p.split ? COMPANY[p.kind] : 1;
  p.fun = clamp(p.fun - DROP.fun * (more.fun ?? 1) * d * toys * company * (p.asleep ? 0.15 : 1));

  let harm = 0;
  for (const n of NEEDS) harm += HARM[n] * Math.max(0, (30 - p[n]) / 30);
  if (p.ill) {
    p.ill.wait = Math.max(0, p.ill.wait - d);
    if (p.ill.doses === 0 || p.ill.wait <= 0) harm += 18;
  }
  if (harm > 0.5) p.health = clamp(p.health - harm * d);
  else p.health = clamp(p.health + 42 * d);

  if (!p.ill) {
    const r = rnd();
    if (p.health < 50) {
      if (r < 9 * d) catchIll(p, "weak");
    } else if (p.clean < 22) {
      if (r < 1.6 * d) catchIll(p, "cold");
    } else if (p.water < 12) {
      if (r < 1.4 * d) catchIll(p, "tummy");
    }
  }
  if (p.health <= 0) die(p);
}

function die(p: Pet) {
  p.alive = false;
  p.asleep = true;
  p.cause = p.water < 12
    ? "She had no fresh water."
    : p.food < 12
      ? "She went without food for too long."
      : p.ill
        ? `She had ${illness(p.kind, p.ill.kind).name} and it wasn't treated in time.`
        : "She was too weak to go on.";
  p.past = [{ kind: p.kind, name: p.name, breed: p.breed, colour: p.colour, days: Math.max(1, Math.floor(p.age) + 1), tricks: learned(p) }, ...p.past].slice(0, 5);
}

export function love(p: Pet, n: number) {
  p.bond += n;
}

export function feed(p: Pet, f: Food): string {
  if (f.bad) {
    p.health = clamp(Math.max(8, p.health - 30));
    if (p.ill) p.ill.doses = 0;
    else catchIll(p, "tummy");
    return `${f.bad} She needs medicine.`;
  }
  const treat = f.id === SPECIES[p.kind].treat;
  if (p.food > 92 && !treat) return "She's full.";
  p.same = p.lastFood === f.id ? p.same + 1 : 0;
  p.lastFood = f.id;
  const bored = p.same >= 2;
  p.food = clamp(p.food + f.fill * (bored ? 0.7 : 1));
  each(p, () => {
    p.fun = clamp(p.fun + (bored ? 0 : f.joy));
    love(p, bored ? 0.5 : 2);
  });
  if (!coated(p.kind)) p.clean = clamp(p.clean - 3);
  p.coins += 1;
  return bored ? `${f.name} again? She'd like a change.` : treat ? `${f.name}! Her favourite.` : p.kind === "fish" ? "Gulp, gulp." : "Yum, yum.";
}

export function pour(p: Pet, level: number) {
  const gain = p.water < 70;
  p.water = clamp(Math.min(1, level / 0.7) * 100);
  if (gain) {
    each(p, () => love(p, 2));
    p.coins += 1;
  }
}

/** These get dirty themselves, and are washed or brushed. For the others it's their home that needs cleaning. */
export const coated = (k: Kind) => k === "dog" || k === "cat" || k === "pony" || k === "tortoise";

/** `n` of dirt from a walk. */
export const muddy = (p: Pet, n: number) => void (p.clean = clamp(p.clean - n));

/** How many of the twelve dirty places there are at this score, as a number that moves smoothly, and back again. */
export const dirtOf = (clean: number) => 12 * (Math.max(0, 100 - clean) / 100) ** 1.3;
export const cleanOf = (dirt: number) => 100 - 100 * (Math.min(12, Math.max(0, dirt)) / 12) ** (1 / 1.3);

/** All clean. `was` is how clean she was before the washing began. */
export function scrub(p: Pet, was = p.clean) {
  if (was < 85.5) {
    each(p, () => love(p, 2));
    p.coins += 2;
  }
  p.clean = 100;
}

export function amuse(p: Pet, n: number, coins = 0) {
  p.fun = clamp(p.fun + n);
  p.coins += coins;
  love(p, n / 10);
}

/** Whether the extra care her breed needs is still to do today. */
export const jobDue = (p: Pet) => !!breedOf(p.kind, p.breed).job && p.alive && Math.floor(p.age) !== p.cared;
export function doJob(p: Pet): string {
  const { job } = breedOf(p.kind, p.breed);
  if (!job) return "";
  if (!jobDue(p)) return "That's done for today.";
  p.cared = Math.floor(p.age);
  p.health = clamp(p.health + 6);
  p.clean = clamp(p.clean + 10);
  love(p, 3);
  p.coins += 2;
  return job.done;
}

export function dose(p: Pet): string {
  if (!p.ill) return "She isn't ill.";
  if (p.ill.wait > 0) return "It's too soon for more medicine.";
  p.ill.doses += 1;
  if (p.ill.doses >= 2) {
    p.ill = null;
    p.health = clamp(p.health + 25);
    love(p, 6);
    return `${p.name} is better!`;
  }
  p.ill.wait = 0.2;
  p.health = clamp(p.health + 12);
  return "Good. One more dose in a little while.";
}

/** Why she won't play or learn right now, or an empty string if she will. */
export function refuses(p: Pet, effort: boolean): string {
  if (p.asleep) return "Shh, she's asleep.";
  if (p.ill) return "She's too ill. Open Check-up.";
  if (p.food < 12) return "She's too hungry.";
  if (p.water < 12) return "She's too thirsty.";
  if (effort && p.rest < 14) return "She's too tired.";
  if (effort && p.fun < 8) return "She's too unhappy. Stroke her first.";
  return "";
}

export function lesson(p: Pet, id: string, hits: number): number {
  const was = p.tricks[id] ?? 0;
  const now = Math.min(TRICK_MAX, was + (hits >= 4 ? 1 : hits >= 2 ? 0.5 : 0));
  p.tricks[id] = now;
  p.food = clamp(p.food - 3);
  p.rest = clamp(p.rest - 5);
  p.fun = clamp(p.fun + hits * 3);
  p.coins += hits;
  love(p, 1 + hits);
  return now;
}

export function willDo(p: Pet, id: string, rnd: () => number = Math.random): boolean {
  const skill = p.tricks[id] ?? 0;
  return rnd() < 0.35 + skill * 0.13 + (p.fun > 50 ? 0.1 : 0);
}

export function buy(p: Pet, it: Item): boolean {
  if (p.owned.includes(it.id)) {
    if (it.wall) p.wall = p.wall === it.id ? "cream" : it.id;
    return true;
  }
  if (p.coins < it.cost) return false;
  p.coins -= it.cost;
  p.owned.push(it.id);
  if (it.wall) p.wall = it.id;
  return true;
}

export function save(p: Pet) {
  if (p.trial) return;
  p.seen = Date.now();
  try {
    localStorage.setItem(saveKey(), JSON.stringify({ ...p, mates: p.mates.filter((m) => !m.trial) }));
  } catch {
    // Private windows can refuse storage; the game still works until it's closed.
  }
}

export function load(): Pet {
  try {
    const p = JSON.parse(localStorage.getItem(saveKey()) ?? "null") as Pet | null;
    if (p?.v === 1 && p.kind in SPECIES) return { ...fresh(undefined, p.kind), ...p, breed: p.breed ?? breedFor(p.kind, p.colour), style: { ...PLAIN, ...p.style }, mates: Array.isArray(p.mates) ? p.mates.slice(0, MOST - 1).map((m) => ({ ...m, sex: m.sex ?? "f" })) : [] };
  } catch {
    // Fall through to choosing a pet.
  }
  return fresh();
}

/** The most pressing thing to tell the player, if anything. With several, the one in most trouble is named. */
export function plea(p: Pet): string {
  if (!p.alive) return "";
  const sp = SPECIES[p.kind];
  let say = "";
  each(p, () => {
    if (!say && p.ill && p.ill.wait <= 0) say = `${p.name} is ill and needs medicine.`;
  });
  each(p, () => {
    if (!say && p.health < 30) say = `${p.name} is very weak.`;
  });
  if (say) return say;
  if (tense(p)) return `${names(p)} are cross with each other.`;
  const some = p.mates.length > 0;
  const are = `${names(p)} ${some ? "are" : "is"}`;
  if (p.water < 25) return some ? `${are} thirsty.` : sp.water.low;
  if (p.food < 25) return `${are} hungry.`;
  if (p.clean < 25) return sp.clean.low;
  if (!p.asleep && isNight(p)) return `It's late. Turn the light off so ${some ? "they" : "she"} can sleep.`;
  if (!p.asleep && p.rest < 18) return `${are} tired.`;
  each(p, () => {
    if (!say && !p.asleep && p.fun < 25) say = `${p.name} ${sp.bored}.`;
  });
  return say;
}
