import { GameShell, GameTopbar, useSound } from "@freegamestore/games";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { atHome, dressPage, watch } from "./game/copy";
import type { Topic } from "./game/guides";
import * as S from "./game/sim";
import { type Kind, KINDS, SPECIES } from "./game/species";
import { type Snap, Stage } from "./game/stage";
import { Bar, Btn, Icon, type IconName } from "./ui/bits";
import { GuideSheet } from "./ui/guide";
import { CheckSheet, FoodSheet, More, MoreSheet, PlaySheet, ShopSheet, TrainSheet } from "./ui/sheets";

type Open = "food" | "play" | "train" | "check" | "shop" | "more" | null;
const SHEETS = { food: FoodSheet, play: PlaySheet, train: TrainSheet, check: CheckSheet, shop: ShopSheet, more: MoreSheet };

const Rules = ({ pet }: { pet: S.Pet }) => (
  <div className="grid gap-3 text-[16px] leading-snug">
    <p>Choose one pet. She's yours for good, she lives in your kitchen, and she needs you every day. A pony lives in her stable.</p>
    <p><b>Care guide:</b> tap the book to learn how to look after a real one.</p>
    <p><b>Food and water:</b> feed her different foods and change her water. Hold to fill, and let go in the green band.</p>
    <p><b>Clean:</b> rub the mess away with your finger.</p>
    <p><b>Play:</b> every animal has three games of her own. You can also just stroke her.</p>
    <p><b>Train:</b> press Click at the exact moment she does the trick.</p>
    <p><b>Dangers:</b> when a warning shows, tap it straight away.</p>
    <p><b>If she's ill:</b> open Check-up and give her medicine. Without care she can die.</p>
    <p>One of her days takes ten minutes while you play. When the game is closed she lives in real time, so look in every day.</p>
    <p className="font-bold">More pets</p>
    <More name={pet.adopted ? pet.name : ""} />
    <p>More free games at <a className="font-bold text-accent underline" href="https://freegamestore.online">freegamestore.online</a>.</p>
  </div>
);

/** `pick` is the animal this home screen copy was added for, `moved` says that the last one just moved to hers. */
export default function App({ pick = null, moved = false }: { pick?: Kind | null; moved?: boolean }) {
  const [stage] = useState(() => {
    const st = new Stage();
    if (pick && pick in SPECIES && pick !== st.read().pet.kind) st.dress(pick, SPECIES[pick].coats[0]!.id);
    if (moved) st.say("She's on your home screen now. This page is free for a new pet.", 8);
    return st;
  });
  const s = useSyncExternalStore(stage.subscribe, stage.read);
  const { kind, adopted, name, coins, age } = s.pet;

  useEffect(() => dressPage(kind, adopted ? name : `My ${SPECIES[kind].label}`), [kind, adopted, name]);
  useEffect(() => watch(() => location.replace("/?moved=1"), () => stage.reload()), [stage]);
  return (
    <GameShell
      topbar={
        <GameTopbar
          title={adopted ? name : "Pets"}
          stats={[{ label: "Coins", value: coins, accent: true }, { label: "Day", value: adopted ? Math.floor(age) + 1 : 1 }]}
          rules={<Rules pet={s.pet} />}
        />
      }
    >
      <Kitchen stage={stage} s={s} />
    </GameShell>
  );
}

function Kitchen({ stage, s }: { stage: Stage; s: Snap }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { muted } = useSound();
  const [open, setOpen] = useState<Open>(null);
  const [page, setPage] = useState<Topic | null>(null);
  const p = s.pet;

  useEffect(() => stage.attach(canvas.current!), [stage]);
  useEffect(() => stage.audio.setMuted(muted), [stage, muted]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (e.key === "Escape" && e.type === "keydown") {
        setOpen(null);
        setPage(null);
      }
      if (e.key !== " " || e.repeat || /INPUT|BUTTON|A/.test(at.tagName)) return;
      e.preventDefault();
      stage.space(e.type === "keydown");
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [stage]);

  const free = p.adopted && p.alive && s.mode === "home";
  const Panel = open && (free || open === "more") ? SHEETS[open] : null;
  const guide = (topic: Topic) => {
    stage.hideTip();
    setOpen(null);
    setPage(topic);
  };
  const words = s.toast || (free && !open && !page && !s.tip ? s.plea : "");
  const sp = SPECIES[p.kind];
  const where = p.kind === "pony" ? "in her stable" : "in the kitchen";
  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-paper text-ink landscape:flex-row">
      <div className="relative min-h-0 min-w-0 flex-1">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={p.adopted ? `${p.name}, your ${sp.one}, ${where}` : `A ${sp.one} ${where}`} />
        <div className="pointer-events-none absolute inset-x-2 top-2 flex justify-center" aria-live="polite">
          {s.hazard ? (
            <Btn look="main" className="pointer-events-auto !bg-danger shadow-lg" onClick={() => stage.fixHazard()}>
              {s.hazard}
            </Btn>
          ) : words ? (
            <p className="max-w-[340px] rounded-2xl border border-line bg-paper px-4 py-2 text-center text-[15px] font-semibold leading-tight shadow-lg">{words}</p>
          ) : s.tip && !open && !page ? (
            <button type="button" onClick={() => guide(s.tip!.topic)} className="pointer-events-auto flex min-h-[44px] max-w-[340px] items-center gap-2.5 rounded-2xl border-2 border-accent bg-paper px-3 py-2 text-left text-[15px] font-semibold leading-tight shadow-lg">
              <span className="shrink-0 text-accent"><Icon name="book" /></span>
              <span><span className="block text-[13px] font-bold text-accent">Caring for a real {sp.one}</span>{s.tip.text}</span>
            </button>
          ) : null}
        </div>
        {(free || !p.adopted) && !open && !page && !s.hazard && (
          <button type="button" onClick={() => guide("food")} className="absolute bottom-2 right-2 flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-[14px] font-bold shadow-md">
            <Icon name="book" size={20} />
            Guide
          </button>
        )}
      </div>
      <div className={`flex shrink-0 flex-col justify-center border-t border-line bg-paper p-2 ${p.adopted ? "h-[156px]" : p.past.length ? "h-[176px]" : "h-[216px]"} landscape:h-auto landscape:w-[236px] landscape:border-l landscape:border-t-0`}>
        {!p.adopted ? <Adopt key={p.past.length} stage={stage} pet={p} more={() => setOpen("more")} /> : !p.alive ? <Farewell stage={stage} pet={p} more={() => setOpen("more")} /> : s.mode === "home" ? <Care stage={stage} pet={p} open={setOpen} /> : <Task stage={stage} s={s} />}
      </div>
      {page && <GuideSheet kind={p.kind} start={page} onClose={() => setPage(null)} />}
      {Panel && <Panel stage={stage} pet={p} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Care({ stage, pet, open }: { stage: Stage; pet: S.Pet; open: (o: Open) => void }) {
  const dark = pet.asleep && !pet.lights;
  const list: [IconName, string, number, () => void][] = [
    ["food", "Food", pet.food, () => open("food")],
    ["water", "Water", pet.water, () => stage.startWater()],
    ["clean", SPECIES[pet.kind].clean.button, pet.clean, () => stage.startClean()],
    ["play", "Play", pet.fun, () => open("play")],
    ["train", "Train", S.bondPart(pet), () => open("train")],
    ["light", dark ? "Light on" : "Light off", pet.rest, () => stage.lights()],
    ["check", "Check-up", pet.health, () => open("check")],
    ["shop", "Shop", -1, () => open("shop")],
  ];
  return (
    <div className="grid h-full grid-cols-4 grid-rows-2 gap-1.5 landscape:max-h-[340px] landscape:grid-cols-2 landscape:grid-rows-4">
      {list.map(([icon, label, value, go]) => (
        <button key={icon} type="button" aria-label={label} onClick={go} className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border bg-panel px-2 transition-transform active:scale-[.97] ${icon !== "train" && value >= 0 && value < 25 ? "border-danger text-danger" : "border-line"}`}>
          <Icon name={icon} size={22} />
          <span className="whitespace-nowrap text-[13px] font-bold leading-tight">{label}</span>
          {icon === "train" ? <span className="text-[12px] font-semibold leading-none text-muted">Trust {S.bondLevel(pet)}</span> : value >= 0 ? <Bar value={value} label={label} /> : <span className="text-[12px] font-semibold leading-none text-muted">{pet.coins} coins</span>}
        </button>
      ))}
    </div>
  );
}

function Adopt({ stage, pet, more }: { stage: Stage; pet: S.Pet; more: () => void }) {
  // After a loss the animal is settled already.
  const again = pet.past.length > 0;
  const [step, setStep] = useState(again ? 1 : 0);
  const sp = SPECIES[pet.kind];
  const [name, setName] = useState<string | null>(null);
  if (step === 0)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <div className="grid grid-cols-5 gap-1 landscape:grid-cols-3" role="group" aria-label="Choose your pet">
          {KINDS.map((k: Kind) => (
            <button key={k} type="button" aria-label={SPECIES[k].label} aria-pressed={pet.kind === k} onClick={() => stage.dress(k, SPECIES[k].coats[0]!.id)} className={`flex min-h-[54px] min-w-0 flex-col items-center justify-center rounded-xl border-2 bg-panel text-[12px] font-bold leading-tight landscape:min-h-[44px] ${pet.kind === k ? "border-accent" : "border-line"}`}>
              <img src={`/${k}.svg`} alt="" width="32" height="32" className="rounded-lg" />
              <span className="landscape:sr-only">{k === "guinea" ? "Guinea" : SPECIES[k].label}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-[13px] font-medium leading-tight text-muted">One pet, for good. You can't swap her later.</p>
        <div className="flex gap-1.5">
          {!atHome() && <Btn className="grid place-items-center" aria-label="Add her to your home screen" onClick={more}><Icon name="home" /></Btn>}
          <Btn look="main" className="flex-1 text-[16px]" onClick={() => setStep(1)}>Choose the {sp.one}</Btn>
        </div>
      </div>
    );
  return (
    <form className="mx-auto grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] gap-2" onSubmit={(e) => { e.preventDefault(); stage.audio.wake(); stage.adopt(name ?? sp.name); }}>
      <div className="flex justify-between gap-1" role="group" aria-label="Her colour">
        {sp.coats.map((c) => (
          <button key={c.id} type="button" aria-label={c.name} aria-pressed={pet.colour === c.id} onClick={() => stage.dress(pet.kind, c.id)} className={`grid h-[44px] min-w-0 flex-1 place-items-center rounded-xl border-2 ${pet.colour === c.id ? "border-accent" : "border-line"}`}>
            {/* dynamic: her colours */}
            <span className="h-6 w-6 rounded-full border border-line" style={{ background: `linear-gradient(${c.dot[0]} 46%, ${c.dot[1]} 50%)` }} />
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[15px] font-semibold">
        Name
        <input value={name ?? sp.name} maxLength={12} onChange={(e) => setName(e.target.value)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
      </label>
      <div className="flex gap-2">
        {!again && <Btn onClick={() => setStep(0)}>Back</Btn>}
        <button type="submit" className="min-h-[44px] flex-1 rounded-xl bg-accent text-[16px] font-bold text-paper">Bring her home</button>
      </div>
    </form>
  );
}

function Farewell({ stage, pet, more }: { stage: Stage; pet: S.Pet; more: () => void }) {
  const days = Math.max(1, Math.floor(pet.age) + 1);
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[20px] font-bold leading-tight">{pet.name} has died</h2>
      <p className="text-[14px] leading-tight">{pet.cause} She had {days} {days === 1 ? "day" : "days"} with you, and you'll find her in the album.</p>
      <div className="flex gap-2 landscape:flex-col">
        <Btn look="main" className="flex-1" onClick={() => stage.another()}>Welcome a new {SPECIES[pet.kind].one}</Btn>
        <Btn onClick={more}>Other pets</Btn>
      </div>
    </div>
  );
}

function Task({ stage, s }: { stage: Stage; s: Snap }) {
  const { lesson: l, cups: c, game: g } = s;
  const sp = SPECIES[s.pet.kind];
  const def = sp.games.find((x) => x.id === (g?.id ?? s.mode));
  let title = def?.name ?? "";
  let text = def?.how ?? "";
  if (s.mode === "water") ({ title, text } = sp.water);
  else if (s.mode === "clean") ({ title, text } = sp.clean);
  else if (s.mode === "ball") title += `: ${s.score} ${s.score === 1 ? "push" : "pushes"}`;
  else if (g) {
    title = g.over && g.record ? `New best: ${g.got}!` : `${title}: ${g.got}`;
    if (g.over) text = `Your best is ${g.best}. ${g.got ? "You both had fun and won coins." : "Have another go."}`;
  } else if (l) {
    title = l.done ? (l.gained ? "She's learning!" : "Not quite yet") : l.trick.name;
    text = l.done ? `You caught ${l.hits} of 5.${l.gained ? "" : " Try to click just as she does it."}` : `Click the moment she ${l.trick.cue}. ${l.hits} right, ${l.left} to go.`;
  } else if (c) {
    title = c.state === "over" ? `You found it ${c.won === 1 ? "once" : c.won === 2 ? "twice" : `${c.won} times`}` : `Cups, round ${c.round}`;
    if (c.state === "over") text = "Each one was worth 2 coins.";
    else if (c.state === "watch") text = "Watch the cup with the treat.";
  }
  const over = g?.over || l?.done || c?.state === "over";
  const again = () => (l ? stage.teach(l.trick.id) : stage.start(g?.id ?? "cups"));
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[19px] font-bold leading-tight">{title}</h2>
      <p className="min-h-[38px] text-[15px] leading-tight">{text}</p>
      <div className="flex gap-2 landscape:flex-col">
        {l && !l.done && <Btn look="main" className="flex-[2] !min-h-[56px] text-[19px]" onPointerDown={() => stage.click()} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && stage.click()}>Click!</Btn>}
        {c?.state === "pick" && ["Left", "Middle", "Right"].map((n, i) => <Btn key={n} className="flex-1" onClick={() => stage.chooseCup(i)}>{n}</Btn>)}
        {over && <Btn look="main" className="flex-1" onClick={again}>Again</Btn>}
        {c?.state !== "pick" && <Btn className="flex-1" onClick={() => stage.home()}>{over || s.mode === "ball" ? "Done" : "Stop"}</Btn>}
      </div>
    </div>
  );
}
