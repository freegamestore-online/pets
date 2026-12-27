/** The words every animal is described in, and small helpers for writing one. */

export type Kind = "dog" | "cat" | "rabbit" | "hamster" | "guinea" | "fish" | "tortoise" | "budgie" | "parrot" | "pony";
export const KINDS: Kind[] = ["dog", "cat", "rabbit", "hamster", "guinea", "fish", "tortoise", "budgie", "parrot", "pony"];

export interface Food {
  id: string;
  name: string;
  fill: number;
  joy: number;
  tint: string;
  bad?: string;
}
export interface Trick {
  id: string;
  name: string;
  cue: string; // "Click the moment she ..."
  bond: number;
  secs: number; // how long she shows it off
}
export type GameId = "ball" | "flight" | "cups" | "fetch" | "run" | "wand" | "pop" | "wheel" | "rings" | "trail" | "copy" | "out";
export interface Game {
  id: GameId;
  pic: string;
  name: string;
  text: string;
  how: string;
}
export interface Item {
  id: string;
  name: string;
  cost: number;
  wall?: boolean;
  toy?: boolean;
}
export type IllKind = "cold" | "tummy" | "weak" | "fumes" | "bite";
export interface Danger {
  id: string;
  call: string; // on the button that fixes it
  fixed: string;
  late: string;
  ill: IllKind;
  harm: number;
}
export interface Coat {
  id: string;
  name: string;
  dot: [string, string];
}

export interface Species {
  id: Kind;
  label: string;
  one: string;
  many: string;
  name: string;
  coats: Coat[];
  foods: Food[];
  treat: string; // her favourite, always welcome
  treatPic: string;
  tricks: Trick[];
  games: Game[];
  toys: Item[];
  dangers: [Danger, Danger];
  ills: Partial<Record<IllKind, { name?: string; why: string }>>;
  clean: { button: string; title: string; text: string; done: string; already: string; low: string; need: string };
  water: { title: string; text: string; low: string; good: string };
  bored: string;
  stroke: string;
}

export const f = (id: string, name: string, fill: number, joy: number, tint: string, bad?: string): Food => ({ id, name, fill, joy, tint, bad });
export const t = (id: string, name: string, cue: string, bond: number, secs: number): Trick => ({ id, name, cue, bond, secs });
export const toy = (id: string, name: string, cost: number): Item => ({ id, name, cost, toy: true });
export const cups = (what: string): Game => ({ id: "cups", pic: "cups", name: "Cups", text: "Find the treat.", how: `Which cup has the ${what}? Tap it.` });
export const pan = (who: string): Danger => ({ id: "pan", call: "Smoke! Turn the pan off", fixed: `Pan off. Smoke is dangerous for ${who}.`, late: "breathed in the smoke. She needs medicine.", ill: "fumes", harm: 24 });
