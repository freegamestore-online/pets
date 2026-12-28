import { OutTask } from "./ui/outing";
import { GameShell, GameTopbar, useSound } from "@freegamestore/games";
import * as F from "./game/family";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dressPage, watch } from "./game/copy";
import { RULES, type Topic, VOICE } from "./game/guides";
import { allLines, ruleLines } from "./game/lines";
import * as S from "./game/sim";
import { type Kind, SPECIES } from "./game/species";
import { type Snap, Stage } from "./game/stage";
import { keepVoice, voice } from "./game/voice";
import { he } from "./game/words";
import { Adopt } from "./ui/adopt";
import { Bar, Btn, Icon, type IconName } from "./ui/bits";
import { GuideSheet } from "./ui/guide";
import { FriendSheet, Newcomer, Who } from "./ui/friends";
import { FamilySheet, HomesSheet, Urgent } from "./ui/family";
import { Listen, SoundOn } from "./ui/listen";
import { CheckSheet, FoodSheet, More, MoreSheet, PlaySheet, ShopSheet, StartOver, TrainSheet } from "./ui/sheets";

/** Short words over the scene that are read aloud too, such as what a danger was. */
const SPOKEN = new Set(allLines());

type Open = "food" | "play" | "train" | "check" | "shop" | "more" | "friend" | "family" | "homes" | null;
const SHEETS = { food: FoodSheet, play: PlaySheet, train: TrainSheet, check: CheckSheet, shop: ShopSheet, more: MoreSheet, friend: FriendSheet, family: FamilySheet, homes: HomesSheet };

const Rules = ({ pet, startOver }: { pet: S.Pet; startOver: () => void }) => (
  <div className="grid gap-3 text-[16px] leading-snug">
    <Listen lines={ruleLines()} />
    {RULES.map(([head, text]) => <p key={head}><b>{head}:</b> {text}</p>)}
    <p className="font-bold">More pets</p>
    <More name={pet.adopted ? S.names(pet) : ""} />
    {pet.adopted && <p className="font-bold">Start over</p>}
    <StartOver pet={pet} startOver={startOver} />
    <p className="text-[13px] text-muted">{VOICE}</p>
    <p>More free games at <a className="font-bold text-accent underline" href="https://freegamestore.online">freegamestore.online</a>.</p>
  </div>
);

/** `pick` is the animal this home screen copy was added for, `moved` says that the last one just moved to hers. */
export default function App({ pick = null, moved = false }: { pick?: Kind | null; moved?: boolean }) {
  const [stage] = useState(() => {
    const st = new Stage();
    if (pick && pick in SPECIES && pick !== st.read().pet.kind) st.dress(pick);
    if (moved) st.say("Your pet is on the home screen now. This page is free for a new one.", 8);
    return st;
  });
  const s = useSyncExternalStore(stage.subscribe, stage.read);
  const { kind, adopted, coins, age } = s.pet;
  const name = S.names(s.pet);
  const [begun, setBegun] = useState(0);
  /** Back to choosing. Only this copy's save is replaced; every other icon has a save of its own. */
  const startOver = () => {
    S.save(S.fresh(undefined, kind));
    stage.reload();
    stage.hideTip();
    stage.say("Choose your new pet.");
    setBegun(begun + 1);
  };

  useEffect(() => dressPage(kind, adopted ? name : `My ${SPECIES[kind].label}`), [kind, adopted, name]);
  useEffect(() => watch(() => location.replace("/?moved=1"), () => stage.reload()), [stage]);
  return (
    <GameShell
      topbar={
        <GameTopbar
          key={begun}
          title={adopted ? name : "Pets"}
          stats={[{ label: "Coins", value: coins, accent: true }, { label: "Day", value: adopted ? Math.floor(age) + 1 : 1 }]}
          rules={<Rules pet={s.pet} startOver={startOver} />}
        />
      }
    >
      <Kitchen key={begun} stage={stage} s={s} startOver={startOver} />
    </GameShell>
  );
}

function Kitchen({ stage, s, startOver }: { stage: Stage; s: Snap; startOver: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { muted } = useSound();
  const [open, setOpen] = useState<Open>(null);
  const [page, setPage] = useState<Topic | null>(null);
  const p = s.pet;

  useEffect(() => stage.attach(canvas.current!), [stage]);
  useEffect(() => {
    voice.use(stage.audio);
    stage.audio.setMuted(muted);
    if (muted) voice.stop();
  }, [stage, muted]);
  // Tips and warnings speak by themselves, one at a time, while the sound is on.
  const aloud = s.hazard ?? (SPOKEN.has(s.toast) ? s.toast : s.tip?.text);
  useEffect(() => {
    if (aloud) voice.say(aloud);
  }, [aloud]);
  // Her guide's recordings come on to the device once she has moved in, for when there's no internet.
  useEffect(() => {
    if (!s.pet.adopted) return;
    let gone = false;
    const t = setTimeout(() => void keepVoice(s.pet.kind, () => gone).catch(() => undefined), 6000);
    return () => {
      gone = true;
      clearTimeout(t);
    };
  }, [s.pet.adopted, s.pet.kind]);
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

  const fresh = S.newcomer(p);
  const free = p.adopted && p.alive && s.mode === "home" && !fresh;
  const Panel = open && (free || open === "more") ? SHEETS[open] : null;
  const guide = (topic: Topic) => {
    stage.hideTip();
    setOpen(null);
    setPage(topic);
  };
  const words = s.toast || (free && !open && !page && !s.tip ? s.plea : "");
  const sp = SPECIES[p.kind];
  const where = p.kind === "pony" ? "in the stable" : "in the kitchen";
  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-paper text-ink landscape:flex-row">
      <div className="relative min-h-0 min-w-0 flex-1">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={p.adopted ? p.mates.length ? `${S.names(p)}, your ${sp.label.toLowerCase()} friends, together ${where}` : `${p.name}, your ${sp.one}, ${where}` : `A ${sp.one} ${where}`} />
        <div className="pointer-events-none absolute left-2 right-[66px] top-2 grid gap-1.5">
        <div className="flex min-h-[48px] items-start justify-center" aria-live="polite">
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
        {free && !open && !page && <Who stage={stage} pet={p} add={() => setOpen("friend")} family={() => setOpen("family")} className="pointer-events-auto justify-self-start" />}
        </div>
        {free && !open && !page && !s.hazard && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-center [&>*]:pointer-events-auto">
            <Urgent stage={stage} pet={p} homes={() => setOpen("homes")} />
            {s.chase && !F.tense(p) && !F.grown(p) && !S.isNight(p) && <Btn look="main" className="shadow-lg" onClick={() => stage.start("out")}>{he(p.sex, p.kind === "dog" || p.kind === "cat" ? "Chase her round the big room" : p.kind === "pony" ? "Chase her in the field" : p.kind === "tortoise" ? "Take her to the garden" : "Let her out to run")}</Btn>}
          </div>
        )}
        {(free || !p.adopted) && !open && !page && !s.hazard && (
          <button type="button" onClick={() => guide("food")} className="absolute right-2 top-2 flex h-[52px] w-[52px] flex-col items-center justify-center rounded-2xl border border-line bg-paper text-[12px] font-bold leading-tight shadow-md">
            <Icon name="book" size={20} />
            Guide
          </button>
        )}
        {!open && !page && !s.hazard && s.mode === "home" && <SoundOn className="absolute right-2 top-[60px]" />}
      </div>
      <div className={`flex shrink-0 flex-col justify-center border-t border-line bg-paper p-2 ${p.adopted && !fresh ? "h-[156px]" : "h-[216px]"} landscape:h-auto landscape:w-[236px] landscape:border-l landscape:border-t-0`}>
        {!p.adopted ? <Adopt key={p.past.length} stage={stage} pet={p} more={() => setOpen("more")} /> : fresh ? <Newcomer key={fresh.id} stage={stage} pet={p} it={fresh} /> : !p.alive ? <Farewell stage={stage} pet={p} more={() => setOpen("more")} /> : s.mode === "home" ? <Care stage={stage} pet={p} open={setOpen} /> : s.out ? <OutTask stage={stage} s={s} /> : <Task stage={stage} s={s} />}
      </div>
      {page && <GuideSheet kind={p.kind} breed={p.breed} start={page} onClose={() => setPage(null)} />}
      {Panel && <Panel key={p.id} stage={stage} pet={p} onClose={() => setOpen(null)} startOver={startOver} homes={() => setOpen("homes")} add={() => setOpen("friend")} />}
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
        <button key={icon} type="button" aria-label={icon === "check" && S.jobDue(pet) ? `${label}, something to do today` : label} onClick={go} className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border bg-panel px-2 transition-transform active:scale-[.97] ${icon !== "train" && value >= 0 && value < 25 ? "border-danger text-danger" : "border-line"}`}>
          <span className="relative"><Icon name={icon} size={22} />{icon === "check" && S.jobDue(pet) && <span className="absolute -right-2 -top-1 h-2.5 w-2.5 rounded-full bg-accent" />}</span>
          <span className="whitespace-nowrap text-[13px] font-bold leading-tight">{label}</span>
          {icon === "train" ? <span className="text-[12px] font-semibold leading-none text-muted">Trust {S.bondLevel(pet)}</span> : value >= 0 ? <Bar value={value} label={label} /> : <span className="text-[12px] font-semibold leading-none text-muted">{pet.coins} coins</span>}
        </button>
      ))}
    </div>
  );
}

function Farewell({ stage, pet, more }: { stage: Stage; pet: S.Pet; more: () => void }) {
  const days = Math.max(1, Math.floor(pet.age) + 1);
  const left = pet.mates.map((m) => m.name).join(" and ");
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[20px] font-bold leading-tight">{pet.name} has died</h2>
      <p className="text-[14px] leading-tight">{he(pet.sex, `${pet.cause} She had ${days} ${days === 1 ? "day" : "days"} with you, and you'll find her in the album.`)}</p>
      <div className="flex gap-2 landscape:flex-col">
        {pet.mates.length ? (
          <Btn look="main" className="flex-1" onClick={() => stage.goOn()}>Look after {left}</Btn>
        ) : (
          <>
            <Btn look="main" className="flex-1" onClick={() => stage.another()}>Welcome a new {SPECIES[pet.kind].one}</Btn>
            <Btn onClick={more}>Other pets</Btn>
          </>
        )}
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
      <h2 className="font-display text-[19px] font-bold leading-tight">{he(s.pet.sex, title)}</h2>
      <p className="min-h-[38px] text-[15px] leading-tight">{he(s.pet.sex, text)}</p>
      <div className="flex gap-2 landscape:flex-col">
        {l && !l.done && <Btn look="main" className="flex-[2] !min-h-[56px] text-[19px]" onPointerDown={() => stage.click()} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && stage.click()}>Click!</Btn>}
        {c?.state === "pick" && ["Left", "Middle", "Right"].map((n, i) => <Btn key={n} className="flex-1" onClick={() => stage.chooseCup(i)}>{n}</Btn>)}
        {over && <Btn look="main" className="flex-1" onClick={again}>Again</Btn>}
        {c?.state !== "pick" && <Btn className="flex-1" onClick={() => stage.home()}>{over || s.mode === "ball" ? "Done" : "Stop"}</Btn>}
      </div>
    </div>
  );
}
