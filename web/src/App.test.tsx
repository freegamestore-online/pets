import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BREEDS, breedOf, choices, PLAIN } from "./game/breeds";
import { PLUMAGE } from "./game/art";
import { FISH } from "./game/fish";
import { COATS } from "./game/looks";
import { PARROT } from "./game/parrot";
import { fresh, live, load, type Pet } from "./game/sim";
import { KINDS, SPECIES } from "./game/species";
import { TORTOISE } from "./game/tortoise";

let frame: FrameRequestCallback = () => {};
let now = 0;
let root: Root;
let box: HTMLElement;

/** Enough of a canvas for the drawing code to run without a browser. */
const pen: unknown = new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) =>
    t[k] ??
    (k === "getImageData" || k === "createImageData"
      ? (...a: number[]) => ({ data: new Uint8ClampedArray(a.at(-1)! * a.at(-2)! * 4) })
      : k === "measureText"
        ? () => ({ width: 40 })
        : /^create/.test(k)
          ? () => ({ addColorStop() {}, setTransform() {} })
          : () => undefined),
  set: (t, k: string, v) => {
    t[k] = v;
    return true;
  },
});

const run = (seconds: number) =>
  act(async () => {
    for (let i = 0; i < seconds * 20; i++) frame((now += 50));
  });
const button = (name: string) => {
  const all = [...box.querySelectorAll("button")];
  const hit = all.find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").startsWith(name));
  if (!hit) throw new Error(`No button ${name}: ${all.map((b) => b.getAttribute("aria-label") ?? b.textContent).join(" | ")}`);
  return hit;
};
const press = (name: string) => act(async () => button(name).click());
const pet = (key = "pets-tab") => JSON.parse(localStorage.getItem(key)!) as Pet;

/** Opens the game as a phone would: at an address, in a tab or from the home screen. */
const show = async (path = "/", home = false) => {
  vi.resetModules();
  history.replaceState(null, "", path);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: home && q.includes("standalone"), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  const { settle } = await import("./game/copy");
  const { pick } = settle();
  const { default: App } = await import("./App");
  box = document.createElement("div");
  document.body.append(box);
  root = createRoot(box);
  await act(async () => root.render(<App pick={pick} />));
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
    frame = f;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("Path2D", class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} ellipse() {} arc() {} addPath() {} rect() {} roundRect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("DOMMatrix", class { translate() { return this; } scale() { return this; } rotate() { return this; } translateSelf() { return this; } scaleSelf() { return this; } rotateSelf() { return this; } });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
});

const close = async () => {
  await act(async () => root.unmount());
  box.remove();
};

afterEach(async () => {
  await close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const openRules = async () => {
  const b = [...box.querySelectorAll("button")].find((x) => /rules|how to play|help/i.test(`${x.getAttribute("aria-label")} ${x.textContent}`));
  await act(async () => b!.click());
};

const adopt = async (label: string, boy = false) => {
  await press(label);
  await press("Choose the");
  await press("Next");
  if (boy) await press("Boy");
  await press(boy ? "Bring him home" : "Bring her home");
  await run(1);
};

it.each(KINDS)("lets you choose, feed and train a %s", async (kind) => {
  const sp = SPECIES[kind];
  await show();
  await adopt(sp.label);
  await press("Food");
  await press(sp.foods[1]!.name);
  await run(5);
  expect(pet()).toMatchObject({ kind, adopted: true, name: sp.name, lastFood: sp.foods[1]!.id });
  await press("Train");
  await press("Teach");
  expect(box.textContent).toContain(sp.tricks[0]!.cue);
  await press("Stop");
});

it.each(KINDS.flatMap((k) => SPECIES[k].games.map((g) => [SPECIES[k].label, g.name, g.id] as const)))("%s can play %s", async (label, name, id) => {
  await show();
  await adopt(label);
  await press("Play");
  await press(name);
  await run(id === "cups" ? 8 : 4);
  if (id === "cups") {
    await press("Left");
    await run(1);
    expect(box.textContent).toMatch(/Cups|found/);
    return;
  }
  expect(box.textContent).toContain(name);
  await press(id === "ball" ? "Done" : "Stop");
  expect(button("Food")).toBeTruthy();
});

it.each(KINDS.filter((k) => k !== "fish"))("a %s can be let out and comes home", async (kind) => {
  localStorage.setItem("pets-tab", JSON.stringify({ ...fresh(), kind, adopted: true, name: "Pip", food: 95, water: 95, clean: 95, clock: 0.4, guided: true }));
  await show();
  await press("Play");
  await act(async () => box.querySelector<HTMLButtonElement>("[role=dialog] button.w-full")!.click());
  await run(1);
  expect(box.textContent).toContain("Is it safe?");
  // The stage is reached the way a finger would: every spot on the canvas is tapped once.
  const canvas = box.querySelector("canvas")!;
  await act(async () => {
    for (let y = 0; y <= 460; y += 20)
      for (let x = 0; x <= 360; x += 20)
        for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
  });
  await run(2);
  expect(box.textContent).toContain("All safe now");
  await press(kind === "dog" || kind === "cat" ? "Let's play" : kind === "tortoise" || kind === "pony" ? "Open the door" : "Let her out");
  await run(16);
  await press("Go home");
  await run(75);
  expect(box.textContent).toContain("Pip is home again");
  await press("Done");
  expect(button("Food")).toBeTruthy();
});

it("keeps the pet you chose for good", async () => {
  await show();
  await adopt("Rabbit");
  await close();
  await show("/?pet=cat");
  expect(pet()).toMatchObject({ kind: "rabbit", adopted: true });
  expect(box.textContent).not.toContain("Choose the");
  await press("Check-up");
  expect([...box.querySelectorAll("button")].some((b) => /restart|choose/i.test(b.textContent ?? ""))).toBe(false);
});

it("gives every home screen copy its own pet", async () => {
  await show("/pet/1/", true);
  await adopt("Dog");
  await close();
  await show("/pet/2/?pet=fish", true);
  expect(button("Goldfish").getAttribute("aria-pressed")).toBe("true");
  await adopt("Goldfish");
  await close();
  await show("/pet/1/", true);
  expect(pet("pets-copy-1")).toMatchObject({ kind: "dog", adopted: true });
  expect(pet("pets-copy-2")).toMatchObject({ kind: "fish", adopted: true });
  expect(document.querySelector('link[rel="manifest"]')!.getAttribute("href")).toBe("/copies/1-dog.webmanifest");
});

it("starts over on one icon only, after asking twice", async () => {
  await show("/pet/1/", true);
  await adopt("Dog");
  await close();
  const dog = localStorage.getItem("pets-copy-1");
  await show("/pet/2/", true);
  await adopt("Cat");
  await openRules();
  await press("Start over");
  await press("Keep");
  await press("Start over");
  await press("Yes, start over");
  expect(pet("pets-copy-2")).toMatchObject({ kind: "cat", adopted: true });
  await press("Yes, delete");
  await run(1);
  expect(pet("pets-copy-2")).toMatchObject({ adopted: false, coins: fresh().coins, owned: [], past: [], tricks: {}, bond: fresh().bond });
  expect(location.pathname).toBe("/pet/2/");
  expect(localStorage.getItem("pets-copy-1")).toBe(dog);
  await adopt("Hamster");
  await close();
  await show("/pet/2/", true);
  expect(pet("pets-copy-2")).toMatchObject({ kind: "hamster", adopted: true, age: expect.any(Number) });
  await close();
  await show("/pet/1/", true);
  expect(pet("pets-copy-1")).toMatchObject({ kind: "dog", adopted: true });
});

it("says goodbye after she was forgotten, then welcomes one of the same kind", async () => {
  localStorage.setItem("pets-tab", JSON.stringify({ ...fresh(undefined, "cat"), adopted: true, name: "Pip", seen: Date.now() - 9 * 864e5 }));
  await show();
  expect(box.textContent).toContain("Pip has died");
  await press("Welcome a new cat");
  await press("Bring her home");
  await run(1);
  expect(pet()).toMatchObject({ kind: "cat", adopted: true, alive: true, past: [{ name: "Pip" }] });
});

it("opens the care guide before and after you choose", async () => {
  await show();
  await press("Tortoise");
  await press("Guide");
  expect(box.textContent).toContain("Tortoise care guide");
  await press("Health");
  expect(box.textContent).toContain("call a vet");
  await press("Close");
  await adopt("Tortoise");
  await press("Guide");
  expect(box.textContent).toContain("Never give a tortoise");
});

it("follows care with a fact about the real animal", async () => {
  await show();
  await adopt("Guinea pig");
  await press("Food");
  await press(SPECIES.guinea.foods[1]!.name);
  await run(8);
  expect(box.textContent).toContain("Caring for a real guinea pig");
  await press("Caring for a real");
  expect(box.textContent).toContain("Guinea pig care guide");
});

it("carries on with a pet from the six-pet version", async () => {
  const old = { ...fresh(), adopted: true, kind: "cat", name: "Luna", colour: "ginger", coins: 7, seen: Date.now() } as Pet;
  // She was saved before breeds, collars and daily jobs.
  for (const k of ["breed", "style", "cared"] as const) delete (old as Partial<Pet>)[k];
  localStorage.setItem("pets-copy-1", JSON.stringify(old));
  localStorage.setItem("pets-taken", "1");
  await show("/pet/1/", true);
  await run(20);
  expect(pet("pets-copy-1")).toMatchObject({ kind: "cat", name: "Luna", colour: "ginger", coins: 7, adopted: true, breed: "", style: PLAIN });
  expect(box.textContent).not.toContain("Choose the");
});

it("lets you choose a breed and dress her, for good", async () => {
  await show();
  await press("Dog");
  await press("Choose the dog");
  await press("Poodle");
  await press("Next");
  await press("Black");
  await press("Markings");
  await press("Socks");
  await press("Size");
  await press("Small");
  await press("Collar");
  await press("Red");
  await press("Bring her home");
  await run(1);
  expect(pet()).toMatchObject({ kind: "dog", breed: "poodle", style: { mark: "socks", size: "small", wear: "red" } });
  await press("Guide");
  await act(async () => box.querySelectorAll<HTMLElement>('[aria-label="Pages"] button')[3]!.click());
  expect(box.textContent).toContain("Poodle:");
  await press("Close");
  // The care her breed needs is offered once a day.
  const { job } = breedOf("dog", "poodle");
  await press("Check-up");
  await press(job!.button);
  await run(1);
  expect(pet().cared).toBe(0);
  await press("Check-up");
  expect(button("Done for today").disabled).toBe(true);
  await press("Album");
  await press("Blue");
  expect(pet().style.wear).toBe("blue");
});

it("keeps the breed when a new one moves in after a loss", async () => {
  localStorage.setItem("pets-tab", JSON.stringify({ ...fresh(undefined, "cat"), breed: "siamese", colour: "seal", adopted: true, name: "Pip", seen: Date.now() - 9 * 864e5 }));
  await show();
  await press("Welcome a new cat");
  await press("Bring her home");
  await run(1);
  expect(pet()).toMatchObject({ breed: "siamese", past: [{ breed: "siamese" }] });
});

it("draws every breed in every colour and choice", async () => {
  for (const kind of KINDS)
    for (const b of BREEDS[kind]) {
      expect(b.coats.length, `${kind} ${b.id}`).toBeGreaterThan(0);
      expect(b.coats.length).toBeLessThan(7);
      if (["dog", "cat", "rabbit", "hamster", "guinea", "pony"].includes(kind)) for (const c of b.coats) expect((COATS[`${kind}/${b.id}`] ?? COATS[kind])?.[c.id], `${kind}/${b.id}/${c.id}`).toBeTruthy();
      const tints: Record<string, object> = { fish: FISH, tortoise: TORTOISE, budgie: PLUMAGE, parrot: PARROT };
      if (tints[kind]) for (const c of b.coats) expect(Object.keys(tints[kind]!), `${kind}/${b.id}`).toContain(c.id);
      expect(choices(kind, b.id, b.coats[0]!.id).length).toBeGreaterThan(0);
      if (b.job) expect(b.job.why).toMatch(/\.$/);
    }
});

it("finds the breed of a parrot saved before breeds", () => {
  const { breed: _, ...old } = { ...fresh(undefined, "parrot"), adopted: true, colour: "pink", seen: Date.now() };
  localStorage.setItem("pets-tab", JSON.stringify(old));
  expect(load()).toMatchObject({ kind: "parrot", colour: "pink", breed: "cockatoo" });
});

it("gives breeds that need more a need that drops faster", () => {
  const day = (breed: string) => {
    const p = { ...fresh(undefined, "cat"), breed, adopted: true, clean: 100, food: 100, water: 100 };
    live(p, 0.3, false, () => 1);
    return p.clean;
  };
  expect(day("persian")).toBeLessThan(day(""));
});

const befriend = async (name: string, boy = false) => {
  if (![...box.querySelectorAll("button")].some((b) => b.getAttribute("aria-label")?.startsWith("Add another"))) await press("Living together");
  await press("Add another");
  await press("Meet a new");
  await run(0.5);
  if (boy) await press("Boy");
  const input = box.querySelector("input")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, name);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press(boy ? "Bring him home" : "Bring her home");
  await run(1);
};

it.each(KINDS)("lets three of a %s live together, eat together and be chosen one by one", async (kind) => {
  const sp = SPECIES[kind];
  await show();
  await adopt(sp.label);
  const { breed } = pet();
  await befriend("Bea");
  await befriend("Cam");
  expect(pet().mates).toHaveLength(2);
  expect(pet().breed).toBe(breed);
  await press("Living together");
  expect(() => button("Add another")).toThrow();
  await press("Close");
  const { food } = pet();
  await press("Food");
  await press(sp.foods[0]!.name);
  await run(8);
  await press("Cam");
  await run(12);
  expect(pet().food).toBeGreaterThan(food - 5);
  await press("Check-up");
  expect(button("Cam").getAttribute("aria-pressed")).toBe("true");
  await press("Bea");
  expect(button("Bea").getAttribute("aria-pressed")).toBe("true");
  await press("Close");
  for (const g of sp.games) {
    await press("Play");
    await press(g.name);
    await run(4);
    const stop = () => [...box.querySelectorAll("button")].find((b) => /^(Stop|Done)$/.test(b.textContent!));
    for (let i = 0; i < 20 && !stop() && !box.textContent!.includes("Check-up"); i++) {
      const cup = [...box.querySelectorAll("button")].find((b) => b.textContent === "Left");
      if (cup) await press("Left");
      await run(1);
    }
    // The cups put themselves away after the last round.
    if (stop()) await act(async () => stop()!.click());
    await run(1);
  }
  await press("Light off");
  await run(3);
  await close();
  await show();
  expect([...box.querySelectorAll('[aria-label="Your pets"] button[aria-pressed]')].map((b) => b.textContent)).toEqual([sp.name, "Bea", "Cam"]);
});

it("sends a newcomer back without a trace, and never saves one", async () => {
  await show();
  await adopt("Cat");
  await press("Add another");
  await press("Meet a new");
  await run(12);
  expect(pet().mates).toHaveLength(0);
  await press("Not now");
  await run(1);
  expect(pet().mates).toHaveLength(0);
  expect(box.textContent).toContain("Add a friend");
});

it("goes back to the friends who are left after a loss", async () => {
  await show();
  await adopt("Dog");
  await befriend("Bea");
  await close();
  const p = pet();
  Object.assign(p, { health: 1, food: 0, water: 0, seen: Date.now() });
  p.mates[0]!.health = 100;
  localStorage.setItem("pets-tab", JSON.stringify(p));
  await show();
  await run(40);
  expect(box.textContent).toContain(`${p.name} has died`);
  const left = p.mates[0]!.name;
  await press(`Look after ${left}`);
  await run(1);
  expect(pet()).toMatchObject({ name: left, alive: true, mates: [] });
  expect(pet().past).toHaveLength(1);
});

const GIRL = /\b(she|her|hers|herself)\b/i;
it.each(KINDS)("speaks of a boy %s as a boy on every page", async (kind) => {
  await show();
  await adopt(SPECIES[kind].label, true);
  expect(pet().sex).toBe("m");
  const clean = (at: string) => {
    const words = `${box.textContent} ${[...box.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).join(" ")}`;
    expect(words.match(GIRL)?.input?.match(/.{0,40}\b(she|her|hers|herself)\b.{0,20}/i)?.[0], at).toBeUndefined();
    expect(words, at).not.toMatch(/\b(let|stroke|give|teach|train|with|after) his\b(?! (water|toys|bowl|coat|paw|tune|shell))/i);
  };
  clean("home");
  for (const sheet of ["Food", "Play", "Train", "Shop", "Check-up"]) {
    await press(sheet);
    clean(sheet);
    if (sheet === "Check-up") for (const tab of ["Tips", "Album", "New pet"]) { await press(tab); clean(tab); }
    await press("Close");
  }
  for (const [what, stop] of [["Water", "Stop"], [SPECIES[kind].clean.button, "Stop"]] as const) {
    await press(what);
    await run(1);
    clean(what);
    if ([...box.querySelectorAll("button")].some((b) => b.textContent === stop)) await press(stop);
    await run(4);
  }
  for (const g of SPECIES[kind].games) {
    await press("Play");
    await press(g.name);
    await run(1);
    clean(g.name);
    if ([...box.querySelectorAll("button")].some((b) => b.textContent === "Stop")) await press("Stop");
    else await run(25);
    if ([...box.querySelectorAll("button")].some((b) => b.textContent === "Done")) await press("Done");
    await run(3);
  }
});

const wake = async (change: (p: Pet) => void) => {
  await close();
  const p = pet();
  change(p);
  localStorage.setItem("pets-tab", JSON.stringify({ ...p, seen: Date.now() }));
  await show();
  await run(0.3);
};

it.each(KINDS.filter((k) => k !== "fish"))("puts a wall between two cross %ss, and takes it down again", async (kind) => {
  await show();
  await adopt(SPECIES[kind].label);
  await befriend("Bea");
  await wake((p) => { p.strife = 80; });
  await run(1);
  await press("Put the wall up");
  expect(pet().split).toBe(true);
  await run(20);
  await press("Food");
  await press(SPECIES[kind].foods[0]!.name);
  await run(9);
  await press("Living together");
  expect(box.textContent).toContain("The wall is up");
  await press("Take the wall down");
  expect(pet().split).toBe(false);
  await run(3);
});

it.each(KINDS)("finds a good home for every baby of a %s", async (kind) => {
  await show();
  await adopt(SPECIES[kind].label);
  await befriend("Bob", true);
  await wake((p) => {
    p.split = true;
    p.litter = { mum: p.id, coats: [p.colour, p.colour], age: 99, size: 2 };
  });
  await run(3);
  await press("Find good homes");
  const { coins } = pet();
  let turned = 0;
  for (let i = 0; i < 12 && pet().litter; i++) {
    const [one, two] = [...box.querySelectorAll('[role="dialog"] button')].filter((b) => /Family \d/.test(b.textContent!)) as HTMLButtonElement[];
    const before = pet().homed;
    await act(async () => one!.click());
    if (pet().homed === before) {
      turned++;
      await act(async () => two!.click());
    }
  }
  expect(pet().litter).toBeUndefined();
  expect(pet().homed).toBe(2);
  expect(pet().coins).toBe(coins + 6);
  expect(turned).toBeGreaterThanOrEqual(0);
  expect(box.textContent).toContain("All have a home");
  await press("Done");
});

it("can have the vet stop babies, after asking twice", async () => {
  await show();
  await adopt("Cat", true);
  await wake((p) => { p.coins = 40; });
  await press("Check-up");
  await press("Operation to stop kittens");
  expect(box.textContent).toContain("while he sleeps");
  await press("Yes, go to the vet");
  expect(pet()).toMatchObject({ fixed: true, coins: 28 });
  await press("Check-up");
  expect(box.textContent).toContain("he can't have kittens");
});
