/**
 * The voice that reads the guides, tips and warnings aloud. One recording for each line, one line at a time.
 * The recordings are made by scripts/make-voices.mjs when the game is built.
 */
import type { Audio } from "./audio";
import type { Kind } from "./kinds";
import { allLines, clipUrl, linesFor, SHARED } from "./lines";

const STORE = "pets-voice";
const store = () => (typeof caches === "undefined" ? Promise.reject(new Error("no cache")) : caches.open(STORE));

/** A recording from the device, or else from the site, and then it stays on the device. */
async function fetchClip(url: string): Promise<ArrayBuffer> {
  const kept = await store().then((c) => c.match(url)).catch(() => undefined);
  if (kept) return kept.arrayBuffer();
  const got = await fetch(url);
  // The site answers unknown addresses with the game's own page.
  if (!got.ok || !/audio|octet/.test(got.headers.get("content-type") ?? "")) throw new Error("no recording");
  const copy = got.clone();
  void store().then((c) => c.put(url, copy)).catch(() => undefined);
  return got.arrayBuffer();
}

export interface Talk {
  line: string | null; // what is being read
  list: readonly string[] | null; // the page it belongs to
  lost: boolean; // the recordings couldn't be reached
}
const QUIET: Talk = { line: null, list: null, lost: false };

class Voice {
  private out: Audio | null = null;
  private turn = 0;
  private hush: (() => void) | null = null;
  private now: Talk = QUIET;
  private hear = new Set<() => void>();

  read = () => this.now;
  subscribe = (f: () => void) => {
    this.hear.add(f);
    return () => void this.hear.delete(f);
  };
  private set(t: Talk) {
    this.now = t;
    for (const f of this.hear) f();
  }

  use(out: Audio) {
    this.out = out;
  }

  /** Call from a press, so that the browser lets the sound start. */
  wake() {
    this.out?.setMuted(false);
  }

  stop() {
    this.turn++;
    this.hush?.();
    this.hush = null;
    if (this.now !== QUIET) this.set(QUIET);
  }

  /** Reads the lines one after the other. Whatever was being read stops first. */
  async play(list: readonly string[]) {
    this.stop();
    const mine = this.turn;
    const out = this.out;
    if (!out || !list.length) return;
    const load = (i: number) => (i < list.length ? fetchClip(clipUrl(list[i]!)).then((b) => out.decode(b)).catch(() => null) : null);
    this.set({ line: list[0]!, list, lost: false });
    let heard = 0;
    let next = load(0);
    for (let i = 0; i < list.length; i++) {
      const clip = await next;
      if (mine !== this.turn) return;
      next = load(i + 1);
      if (!clip) continue;
      heard++;
      this.set({ line: list[i]!, list, lost: false });
      await new Promise<void>((done) => {
        const end = out.speak(clip, done);
        this.hush = () => {
          end();
          done();
        };
      });
      this.hush = null;
      if (mine !== this.turn) return;
      if (i < list.length - 1) await new Promise((r) => setTimeout(r, 320));
      if (mine !== this.turn) return;
    }
    this.set(heard ? QUIET : { ...QUIET, lost: true });
  }

  /** A tip or a warning that speaks by itself: only with the sound on and running. */
  say(text: string) {
    if (this.out?.running) void this.play([text]);
  }
}
export const voice = new Voice();

/** Keeps every line for this kind of animal on the device, a few at a time, so she can be read to offline. */
export async function keepVoice(kind: Kind, stopped: () => boolean) {
  const c = await store().catch(() => null);
  if (!c) return;
  const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
  const known = new Set(allLines().map(clipUrl));
  for (const p of have) if (!known.has(p)) await c.delete(p);
  const want = [...linesFor(kind), ...SHARED].map(clipUrl).filter((u) => !have.has(u));
  let misses = 0;
  const work = async () => {
    for (let u = want.shift(); u && !stopped() && misses < 4; u = want.shift()) await fetchClip(u).catch(() => misses++);
  };
  await Promise.all([work(), work(), work()]);
}
