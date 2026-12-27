import { beforeEach, expect, test, vi } from "vitest";

const worker = (controller: unknown) => {
  const s = Object.assign(new EventTarget(), {
    controller,
    ready: Promise.resolve({}),
    getRegistration: vi.fn(async () => ({ update: vi.fn() })),
  });
  Object.defineProperty(navigator, "serviceWorker", { value: s, configurable: true });
  return s;
};
const start = async (reload: () => void) => {
  vi.resetModules();
  const m = await import("./game/offline");
  m.goOffline(false, reload);
  await Promise.resolve();
  return m;
};
const change = (s: EventTarget) => s.dispatchEvent(new Event("controllerchange"));

beforeEach(() => vi.restoreAllMocks());

test("says when the whole game is on the device", async () => {
  worker(null);
  const m = await start(() => undefined);
  await vi.waitFor(() => expect(m.offlineReady()).toBe(true));
});

test("a first visit never reloads by itself", async () => {
  const s = worker(null);
  const reload = vi.fn();
  await start(reload);
  change(s);
  expect(reload).not.toHaveBeenCalled();
});

test("a new version swaps in at once if nobody has started", async () => {
  const s = worker({});
  const reload = vi.fn();
  await start(reload);
  change(s);
  expect(reload).toHaveBeenCalledTimes(1);
});

test("a new version waits until she's put down once play has begun", async () => {
  const s = worker({});
  const reload = vi.fn();
  await start(reload);
  dispatchEvent(new Event("pointerdown"));
  change(s);
  expect(reload).not.toHaveBeenCalled();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(reload).toHaveBeenCalled();
});

test("without a service worker the game still starts", async () => {
  Reflect.deleteProperty(navigator, "serviceWorker");
  const m = await start(() => undefined);
  expect(m.offlineReady()).toBe(false);
});
