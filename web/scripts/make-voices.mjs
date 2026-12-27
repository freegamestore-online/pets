// Makes the spoken lines during the build: public/voice/<id>.mp3 for every line in src/game/lines.ts.
// 1. A line somebody read themselves, saved as voice/own/<id>.b64 (an mp3 in base64), always wins.
// 2. A line the live game already has is fetched from there, so only new or changed lines are recorded.
// 3. The rest are read by Kokoro-82M (Apache 2.0), an open computer voice.
// Trouble here never stops a build: a missing line just stays silent, and its words are on the screen.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const SITE = "https://pets.freegamestore.online/voice/";
const MODEL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2";
const OUT = "public/voice";
const OWN = "voice/own";
const LIMIT = 13 * 60_000;

const started = Date.now();
const left = () => LIMIT - (Date.now() - started);
const file = (id) => join(OUT, `${id}.mp3`);
const isMp3 = (b) => b.length > 800 && (b.subarray(0, 3).toString("latin1") === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));

const vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true } });
const { allLines, clipId } = await vite.ssrLoadModule("/src/game/lines.ts");
const lines = allLines().map((text) => ({ id: clipId(text), text }));
await vite.close();

mkdirSync(OUT, { recursive: true });

if (existsSync(OWN)) {
  for (const name of readdirSync(OWN).filter((n) => n.endsWith(".b64"))) {
    const clip = Buffer.from(readFileSync(join(OWN, name), "utf8"), "base64");
    if (isMp3(clip)) writeFileSync(file(name.slice(0, -4)), clip);
  }
}

const missing = () => lines.filter((l) => !existsSync(file(l.id)));

async function fetchLive() {
  const queue = missing();
  const one = async () => {
    for (let l = queue.shift(); l; l = queue.shift()) {
      try {
        const r = await fetch(`${SITE}${l.id}.mp3`, { signal: AbortSignal.timeout(15_000) });
        const clip = r.ok ? Buffer.from(await r.arrayBuffer()) : Buffer.alloc(0);
        if (isMp3(clip)) writeFileSync(file(l.id), clip);
      } catch {
        // It will be recorded below.
      }
    }
  };
  await Promise.all(Array.from({ length: 12 }, one));
}

async function record(todo) {
  const dir = join(tmpdir(), "pets-voice");
  const model = join(dir, "kokoro-multi-lang-v1_0");
  const py = join(dir, "py", "bin", "python");
  const clips = join(dir, "clips");
  mkdirSync(clips, { recursive: true });
  const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit", timeout: Math.max(1000, left()) });
  if (!existsSync(join(model, "model.onnx"))) {
    run("curl", ["-fsSL", "--retry", "3", "-o", join(dir, "model.tar.bz2"), MODEL]);
    run("tar", ["-xjf", join(dir, "model.tar.bz2"), "-C", dir]);
  }
  if (!existsSync(py)) {
    run("python3", ["-m", "venv", join(dir, "py")]);
    run(py, ["-m", "pip", "install", "-q", "numpy", "onnxruntime", "soundfile"]);
  }
  const texts = join(dir, "texts.json");
  const jobs = join(dir, "jobs.json");
  writeFileSync(texts, JSON.stringify(todo.map((l) => [l.id, l.text])));
  run("python3", ["-I", "scripts/say-it.py", texts, join(model, "lexicon-us-en.txt"), jobs]);
  const parts = Math.min(4, todo.length);
  await Promise.all(
    Array.from({ length: parts }, (_, i) =>
      new Promise((done) => {
        const p = spawn(py, ["-I", "scripts/voices.py", jobs, model, clips, String(i), String(parts)], { stdio: "inherit", env: { ...process.env, OMP_NUM_THREADS: "1" } });
        const timer = setTimeout(() => p.kill(), Math.max(1000, left()));
        p.on("error", () => done());
        p.on("exit", () => {
          clearTimeout(timer);
          done();
        });
      }),
    ),
  );
  for (const l of todo) {
    const from = join(clips, `${l.id}.mp3`);
    if (existsSync(from) && isMp3(readFileSync(from))) writeFileSync(file(l.id), readFileSync(from));
  }
}

try {
  await fetchLive();
  const todo = missing();
  console.log(`voices: ${lines.length - todo.length} ready, ${todo.length} to record`);
  if (todo.length) await record(todo);
} catch (e) {
  console.warn("voices: could not record everything:", e instanceof Error ? e.message : e);
}

// Lines that are no longer in the game don't ship.
const wanted = new Set(lines.map((l) => `${l.id}.mp3`));
for (const name of readdirSync(OUT)) if (!wanted.has(name)) rmSync(join(OUT, name));
const have = lines.filter((l) => existsSync(file(l.id)));
const size = have.reduce((n, l) => n + statSync(file(l.id)).size, 0);
console.log(`voices: ${have.length} of ${lines.length} lines, ${(size / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - started) / 1000)} s`);
