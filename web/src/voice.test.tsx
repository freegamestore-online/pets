import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Audio } from "./game/audio";
import { allLines, clipId, clipUrl, linesFor, SHARED } from "./game/lines";
import { KINDS } from "./game/species";
import { voice } from "./game/voice";
import { Listen } from "./ui/listen";

let root: Root | null = null;
let box: HTMLElement;
const show = async (lines: string[]) => {
  box = document.body.appendChild(document.createElement("div"));
  await act(async () => (root = createRoot(box)).render(<Listen lines={lines} />));
};
const press = (name: string) => act(async () => [...box.querySelectorAll("button")].find((b) => b.textContent === name)!.click());
const waitFor = (check: () => void) => act(async () => vi.waitFor(check));

const said: string[] = [];
let ends: (() => void)[] = [];
let stops = 0;
const out = {
  running: true,
  setMuted: () => undefined,
  decode: async (b: ArrayBuffer) => new TextDecoder().decode(b),
  speak: (clip: string, done: () => void) => {
    said.push(clip);
    ends.push(done);
    return () => void stops++;
  },
};

beforeEach(() => {
  said.length = 0;
  ends = [];
  stops = 0;
  out.running = true;
  vi.stubGlobal("fetch", async (u: string) => new Response(u, { headers: { "content-type": "audio/mpeg" } }));
  voice.use(out as unknown as Audio);
});
afterEach(async () => {
  voice.stop();
  await act(async () => root?.unmount());
  root = null;
  vi.unstubAllGlobals();
});

it("gives every line a recording of its own", () => {
  const lines = allLines();
  expect(lines.length).toBeGreaterThan(300);
  expect(new Set(lines.map(clipId)).size).toBe(lines.length);
});

it("keeps every spoken line short, and right for a boy or a girl", () => {
  for (const l of allLines()) {
    expect(l, l).not.toMatch(/\b(she|her|hers|he|him|his)\b/i);
    for (const s of l.split(/[.!?:] /)) expect(s.split(" ").length, s).toBeLessThanOrEqual(16);
  }
  for (const k of KINDS) expect(linesFor(k).length + SHARED.length).toBeLessThan(110);
});

it("reads one line after the other, and never two voices at once", async () => {
  void voice.play(["One.", "Two."]);
  await waitFor(() => expect(said).toEqual([clipUrl("One.")]));
  voice.say("Tip.");
  expect(stops).toBe(1);
  await waitFor(() => expect(said).toEqual([clipUrl("One."), clipUrl("Tip.")]));
  ends[1]!();
  await waitFor(() => expect(voice.read().line).toBe(null));
  await new Promise((r) => setTimeout(r, 400));
  expect(said.length).toBe(2);
});

it("does not speak a tip by itself while the sound is off", () => {
  out.running = false;
  voice.say("Tip.");
  expect(voice.read().line).toBe(null);
});

it("has a button that reads and a button that stops, and stops when the page closes", async () => {
  await show(["One.", "Two."]);
  await press("Read it to me");
  await waitFor(() => expect(said.length).toBe(1));
  await press("Stop");
  expect(stops).toBe(1);
  expect(voice.read().line).toBe(null);
  await press("Read it to me");
  await waitFor(() => expect(said.length).toBe(2));
  await act(async () => root!.unmount());
  root = null;
  expect(voice.read().line).toBe(null);
});

it("says so when the voice can't be reached", async () => {
  vi.stubGlobal("fetch", async () => new Response("<html>", { headers: { "content-type": "text/html" } }));
  await show(["Never heard."]);
  await press("Read it to me");
  await waitFor(() => expect(box.textContent).toMatch(/needs internet/));
});
