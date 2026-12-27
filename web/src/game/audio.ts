import type { Kind } from "./species";

/** Every sound is made here, so there are no files to load. Only the voice comes from recordings (voice.ts). */
export class Audio {
  kind: Kind = "budgie";
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private muted = true;
  private noise: AudioBuffer | null = null;

  setMuted(m: boolean) {
    this.muted = m;
    if (!m) this.wake();
  }

  wake() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.ctx.destination);
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  get running() {
    return !this.muted && this.ctx?.state === "running";
  }
  decode(data: ArrayBuffer) {
    return this.ctx ? this.ctx.decodeAudioData(data) : Promise.reject(new Error("no sound"));
  }
  /** Plays a recording over softer game sounds. Gives back a way to stop it. */
  speak(clip: AudioBuffer, done: () => void) {
    const c = this.ctx;
    if (this.muted || !c || !this.out) {
      done();
      return () => undefined;
    }
    // Phones that know this setting then read aloud with the ringer switched off, too.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    this.out.gain.setTargetAtTime(0.12, c.currentTime, 0.05);
    const src = c.createBufferSource();
    src.buffer = clip;
    src.connect(c.destination);
    const over = () => {
      src.onended = null;
      this.out?.gain.setTargetAtTime(0.5, c.currentTime, 0.2);
      if (session) session.type = "auto";
      done();
    };
    src.onended = over;
    src.start();
    return () => {
      over();
      src.stop();
    };
  }

  private tone(from: number, to: number, at: number, len: number, vol: number, type: OscillatorType = "sine", trill = 0) {
    const c = this.ctx;
    if (this.muted || !c || !this.out) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    if (trill) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = trill;
      lg.gain.value = from * 0.12;
      l.connect(lg).connect(o.frequency);
      l.start(t);
      l.stop(t + len);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, len / 3));
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private hiss(freq: number, at: number, len: number, vol: number, q = 1) {
    const c = this.ctx;
    if (this.muted || !c || !this.out || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len + 0.02);
  }

  /** A short, happy sound in her own voice. */
  chirp() {
    const r = Math.random();
    switch (this.kind) {
      case "dog":
        return this.bark(0, 1);
      case "cat":
        return this.meow(0, 0.34, 1 + r * 0.15);
      case "rabbit":
        this.hiss(2600, 0, 0.05, 0.12, 3);
        return this.hiss(2900, 0.1, 0.05, 0.12, 3);
      case "hamster":
        this.tone(3000 + r * 500, 3900, 0, 0.05, 0.1);
        return this.tone(3300 + r * 400, 4200, 0.08, 0.06, 0.1);
      case "fish":
        this.tone(420 + r * 120, 900, 0, 0.08, 0.12);
        return this.tone(560 + r * 120, 1150, 0.09, 0.07, 0.1);
      case "guinea":
        return this.wheek(0, 1 + r * 0.12);
      case "tortoise": // hardly a sound: a puff of breath
        return this.hiss(700 + r * 200, 0, 0.22, 0.12, 0.9);
      case "parrot":
        this.tone(1150 + r * 250, 1750, 0, 0.09, 0.13, "triangle", 50);
        return this.tone(1650, 1050 + r * 200, 0.1, 0.13, 0.12, "triangle", 50);
      case "pony": // a soft snort
        for (let i = 0; i < 7; i++) this.hiss(420, i * 0.045, 0.05, 0.3 - i * 0.03, 0.9);
        return;
      default: {
        const f = 2700 + r * 900;
        this.tone(f, f * 1.35, 0, 0.07, 0.16);
        this.tone(f * 1.3, f * 0.9, 0.08, 0.09, 0.14);
      }
    }
  }

  private bark(at: number, k: number) {
    this.tone(520 * k, 210 * k, at, 0.13, 0.2, "sawtooth", 46);
    this.tone(260 * k, 130 * k, at, 0.15, 0.22, "triangle");
    this.hiss(900, at, 0.08, 0.2, 0.8);
  }

  private meow(at: number, len: number, k: number) {
    this.tone(520 * k, 860 * k, at, len * 0.45, 0.13, "triangle", 7);
    this.tone(860 * k, 470 * k, at + len * 0.4, len * 0.75, 0.13, "triangle", 7);
    this.tone(1720 * k, 940 * k, at + len * 0.4, len * 0.6, 0.03, "sawtooth");
  }

  private wheek(at: number, k: number) {
    this.tone(900 * k, 2300 * k, at, 0.22, 0.13, "triangle");
    this.tone(1800 * k, 4300 * k, at, 0.2, 0.04);
  }

  private neigh(k: number) {
    this.tone(760 * k, 1250 * k, 0, 0.16, 0.1, "sawtooth", 18);
    this.tone(1250 * k, 420 * k, 0.15, 0.75, 0.1, "sawtooth", 13);
    this.tone(640 * k, 230 * k, 0.15, 0.75, 0.12, "triangle", 13);
    for (let i = 0; i < 4; i++) this.hiss(420, 0.92 + i * 0.05, 0.05, 0.2, 0.9);
  }

  /** One note of her tune in the copying game. */
  note(i: number) {
    const f = [523, 659, 784, 1047][i] ?? 523;
    this.tone(f, f * 1.02, 0, 0.3, 0.16, "triangle", 24);
    this.tone(f * 2, f * 2.03, 0, 0.18, 0.05);
  }

  /** Budgies ramble; the others say good morning in their own way. */
  warble(n = 9) {
    if (this.kind === "dog") {
      this.bark(0, 1);
      return this.bark(0.24, 1.08);
    }
    if (this.kind === "cat") {
      // A purr.
      for (let i = 0; i < 16; i++) this.hiss(180, i * 0.065, 0.05, 0.3, 1.2);
      return;
    }
    if (this.kind === "guinea") {
      this.wheek(0, 1);
      this.wheek(0.3, 1.1);
      return this.wheek(0.58, 1.16);
    }
    if (this.kind === "pony") return this.neigh(1);
    if (this.kind === "parrot") {
      for (let i = 0; i < 5; i++) this.tone(900 + Math.random() * 900, 1000 + Math.random() * 900, i * 0.13, 0.11, 0.11, "triangle", Math.random() > 0.5 ? 45 : 0);
      return;
    }
    if (this.kind !== "budgie") {
      this.chirp();
      return;
    }
    let t = 0;
    for (let i = 0; i < n; i++) {
      const f = 1900 + Math.random() * 2100;
      const len = 0.05 + Math.random() * 0.12;
      this.tone(f, f * (0.75 + Math.random() * 0.6), t, len, 0.12, "sine", Math.random() > 0.5 ? 38 : 0);
      t += len + Math.random() * 0.06;
    }
  }

  talk(word: string) {
    [...word].forEach((c, i) => {
      if (c === " ") return;
      const f = 900 + ((c.charCodeAt(0) * 37) % 700);
      this.tone(f, f * 1.12, i * 0.085, 0.08, 0.13, "triangle", 60);
      this.tone(f * 2.4, f * 2.2, i * 0.085, 0.06, 0.05);
    });
  }

  /** Something is wrong. */
  squawk() {
    if (this.kind === "dog") {
      this.bark(0, 0.86);
      this.bark(0.2, 0.92);
      return this.bark(0.4, 0.86);
    }
    if (this.kind === "cat") return this.meow(0, 0.55, 0.86);
    if (this.kind === "rabbit") {
      // Rabbits thump.
      this.tone(120, 58, 0, 0.13, 0.5);
      return this.tone(120, 58, 0.3, 0.13, 0.5);
    }
    if (this.kind === "hamster") return this.tone(3600, 2500, 0, 0.22, 0.13, "triangle", 40);
    if (this.kind === "fish") return this.splash();
    if (this.kind === "guinea") return this.tone(2600, 1700, 0, 0.3, 0.13, "triangle", 30);
    if (this.kind === "tortoise") return this.hiss(900, 0, 0.5, 0.22, 0.8);
    if (this.kind === "pony") return this.neigh(1.18);
    if (this.kind === "parrot") {
      this.tone(1100, 620, 0, 0.24, 0.16, "sawtooth", 80);
      return this.tone(1180, 640, 0.3, 0.22, 0.14, "sawtooth", 80);
    }
    this.tone(1500, 900, 0, 0.16, 0.14, "sawtooth", 70);
    this.tone(1650, 950, 0.2, 0.14, 0.12, "sawtooth", 70);
  }

  sad() {
    if (this.kind === "dog") return this.tone(900, 560, 0, 0.5, 0.09, "triangle", 6);
    if (this.kind === "cat") return this.meow(0, 0.7, 0.72);
    if (this.kind === "fish") return this.tone(420, 190, 0, 0.3, 0.09);
    if (this.kind === "rabbit" || this.kind === "tortoise") return this.hiss(1500, 0, 0.3, 0.08, 1);
    if (this.kind === "pony") return this.tone(420, 210, 0, 0.6, 0.1, "triangle", 9);
    this.tone(1700, 1100, 0, 0.35, 0.1);
  }

  pop() {
    this.tone(480, 1250, 0, 0.06, 0.14);
  }

  crunch() {
    this.hiss(3200, 0, 0.045, 0.35, 2);
    this.hiss(2300, 0.06, 0.04, 0.25, 2);
  }

  sip() {
    this.tone(700, 1200, 0, 0.05, 0.08);
  }

  pour() {
    this.hiss(1300, 0, 0.14, 0.18, 0.8);
  }

  splash() {
    this.hiss(1800, 0, 0.35, 0.35, 0.6);
  }

  wipe() {
    this.hiss(4200, 0, 0.09, 0.12, 1.4);
  }

  flap() {
    this.hiss(500, 0, 0.09, 0.28, 0.8);
  }

  bell() {
    for (const [f, v] of [[2093, 0.16], [4186, 0.06], [5650, 0.04]] as const) this.tone(f, f * 0.998, 0, 0.9, v);
  }

  click() {
    this.hiss(5200, 0, 0.018, 0.6, 3);
    this.hiss(3000, 0.09, 0.018, 0.4, 3);
  }

  good() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, f, i * 0.09, 0.22, 0.12, "triangle"));
  }

  bad() {
    this.tone(300, 210, 0, 0.25, 0.14, "triangle");
  }

  tap() {
    this.tone(620, 820, 0, 0.05, 0.08, "triangle");
  }

  sizzle() {
    this.hiss(5600, 0, 0.5, 0.08, 0.7);
  }

  farewell() {
    [659, 587, 494, 392].forEach((f, i) => this.tone(f, f, i * 0.42, 0.9, 0.12, "triangle"));
  }
}
