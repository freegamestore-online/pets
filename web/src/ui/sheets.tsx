import { breedOf, choices, coatName } from "../game/breeds";
import { Options } from "./adopt";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { atHome, movesOut } from "../game/copy";
import { offlineReady, onOffline } from "../game/offline";
import { Who } from "./friends";
import * as S from "../game/sim";
import { illness, itemsFor, SPECIES } from "../game/species";
import { quickTips } from "../game/guides";
import type { Stage } from "../game/stage";
import { he } from "../game/words";
import { Bar, Btn, Icon, Pic, Sheet } from "./bits";
import { Operation } from "./family";
import { Listen, lit, useTalk } from "./listen";

interface Props {
  stage: Stage;
  pet: S.Pet;
  onClose: () => void;
  startOver: () => void;
  homes: () => void;
  add: () => void;
}

const TILE = "flex min-h-[66px] flex-col items-center justify-center gap-0.5 rounded-xl border border-line bg-panel px-1 py-1.5 text-center text-[13px] font-semibold leading-tight active:scale-[.97] transition-transform";
const NOTE = "pt-2 text-[14px] leading-tight text-muted";

export function FoodSheet({ stage, pet, onClose }: Props) {
  const sp = SPECIES[pet.kind];
  const h = (t: string) => he(pet.sex, t);
  const treat = sp.foods.find((f) => f.id === sp.treat)!.name.toLowerCase();
  return (
    <Sheet title={h("What will she eat?")} onClose={onClose}>
      <div className="grid grid-cols-4 gap-2">
        {sp.foods.map((f) => (
          <button key={f.id} type="button" className={TILE} onClick={() => { stage.feed(f); onClose(); }}>
            <Pic id={f.id === sp.treat ? sp.treatPic : f.id} />
            {f.name}
          </button>
        ))}
      </div>
      <p className={NOTE}>{h(pet.food > 92 ? `She's full, but there's always room for ${treat}.` : `Give her different foods. Some foods here are bad for ${sp.many}.`)}</p>
    </Sheet>
  );
}

/** Time out of the cage, or a run around the room. */
export const OUT: Partial<Record<S.Pet["kind"], [string, string]>> = {
  dog: ["Run around the room", "Stroke, chase and throw a toy"],
  cat: ["Run around the room", "Stroke her and play with a feather"],
  rabbit: ["Let her out", "Make the room safe, then open the hutch"],
  guinea: ["Let her out", "Make the room safe, then open the cage"],
  hamster: ["Let her out", "Into the play pen, with walls all round"],
  tortoise: ["Out to the garden", "Make it safe, then open the door"],
  budgie: ["Let her out", "Make the room safe, then let her fly"],
  parrot: ["Let her out", "Make the room safe, then let her fly"],
  pony: ["Out to the field", "Make it safe, then open the stable"],
};

export function PlaySheet({ stage, pet, onClose }: Props) {
  const h = (t: string) => he(pet.sex, t);
  const sp = SPECIES[pet.kind];
  return (
    <Sheet title={h("Play with her")} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {sp.games.map((x) => (
          <button key={x.id} type="button" className={`${TILE} min-h-[104px]`} onClick={() => { onClose(); stage.start(x.id); }}>
            <Pic id={x.pic} size={44} />
            <span className="text-[15px] font-bold">{x.name}</span>
            <span className="text-[12px] font-medium text-muted">{h(x.text)}</span>
          </button>
        ))}
      </div>
      {OUT[pet.kind] ? (
        <button type="button" className={`${TILE} mt-2 min-h-[58px] w-full !flex-row gap-3`} onClick={() => { onClose(); stage.start("out"); }}>
          <Icon name="home" size={30} />
          <span className="text-left">
            <span className="block text-[16px] font-bold">{h(OUT[pet.kind]![0])}</span>
            <span className="block text-[13px] font-medium text-muted">{h(OUT[pet.kind]![1])}</span>
          </span>
        </button>
      ) : null}
      <p className={NOTE}>{h(sp.stroke)}</p>
    </Sheet>
  );
}

export function TrainSheet({ stage, pet, onClose }: Props) {
  const { tricks } = SPECIES[pet.kind];
  const h = (t: string) => he(pet.sex, t);
  const [id, setId] = useState(tricks[0]!.id);
  const [word, setWord] = useState(pet.word);
  const level = S.bondLevel(pet);
  const trick = tricks.find((t) => t.id === id)!;
  const skill = pet.tricks[id] ?? 0;
  const locked = level < trick.bond;
  return (
    <Sheet title={h("Train her")} onClose={onClose} extra={<span className="text-[14px] font-semibold text-muted">Trust {level}</span>}>
      <Who stage={stage} pet={pet} className="mb-2" />
      <div className="grid grid-cols-3 gap-2">
        {tricks.map((t) => {
          const n = pet.tricks[t.id] ?? 0;
          return (
            <button key={t.id} type="button" aria-pressed={t.id === id} onClick={() => setId(t.id)} className={`min-h-[54px] rounded-xl border px-1 text-[13px] font-bold leading-tight ${t.id === id ? "border-accent bg-panel" : "border-line"} ${level < t.bond ? "text-muted" : ""}`}>
              {t.name}
              <span className="mt-1 flex justify-center gap-[3px]" role="img" aria-label={`Skill ${n} of 5`}>
                {level < t.bond ? <span className="text-[12px] font-medium">Trust {t.bond}</span> : [1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-[7px] w-[7px] rounded-full ${n >= i ? "bg-accent" : n >= i - 0.5 ? "bg-warning" : "bg-line"}`} />)}
              </span>
            </button>
          );
        })}
      </div>
      {id === "talk" && !locked && (
        <label className="mt-2 flex items-center gap-2 text-[14px] font-semibold">
          {h("Her word")}
          <input value={word} maxLength={16} onChange={(e) => setWord(e.target.value)} onBlur={() => stage.setWord(word)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
        </label>
      )}
      <p className="min-h-[21px] py-2 text-[14px] leading-tight text-muted">
        {h(locked ? `Look after her until her trust is ${trick.bond}.` : skill === 0 ? "Teach her first. Then you can ask for it." : skill >= 5 ? "She knows this one by heart." : "The more she practises, the more often she'll do it.")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Btn look="main" disabled={locked} onClick={() => { stage.setWord(word); onClose(); stage.teach(id); }}>Teach</Btn>
        <Btn disabled={locked || skill === 0} onClick={() => { stage.setWord(word); onClose(); stage.perform(id); }}>{h("Ask her")}</Btn>
      </div>
    </Sheet>
  );
}

type Tab = "health" | "tips" | "album" | "more";

export function CheckSheet({ stage, pet, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("health");
  const [name, setName] = useState(pet.name);
  const h = (t: string) => he(pet.sex, t);
  const sp = SPECIES[pet.kind];
  const ill = pet.ill;
  const low = S.NEEDS.filter((n) => pet[n] < 30);
  const words: Record<S.Need, string> = { food: "food", water: "fresh water", fun: "some fun", clean: sp.clean.need, rest: "sleep" };
  const { job, name: breed } = breedOf(pet.kind, pet.breed);
  const due = S.jobDue(pet);
  const collar = choices(pet.kind, pet.breed, pet.colour).find((c) => c.key === "wear");
  const what = ill && illness(pet.kind, ill.kind);
  const { line: heard } = useTalk();
  return (
    <Sheet title="Check-up" onClose={onClose}>
      <Who stage={stage} pet={pet} className="mb-1.5" />
      <div className="mb-1.5 grid grid-cols-4 gap-1 rounded-xl bg-panel p-0.5">
        {([["health", "Health"], ["tips", "Tips"], ["album", "Album"], ["more", "New pet"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-lg text-[14px] font-bold ${tab === k ? "bg-paper text-ink" : "text-muted"}`}>{l}</button>
        ))}
      </div>
      <div className="min-h-[150px]">
        {tab === "health" && (
          <div className="grid gap-2 text-[14px]">
            <div className="grid grid-cols-[64px_1fr] items-center gap-2 font-semibold">
              Health <Bar value={pet.health} label="Health" />
              Trust {S.bondLevel(pet)} <Bar value={S.bondPart(pet)} label="Trust" />
            </div>
            <p className="min-h-[52px] leading-tight">
              {ill && what ? <><b>{h("She")} has {what.name}.</b> {h(what.why)} {h(ill.wait > 0 ? "The medicine is working. She can have the next dose soon." : ill.doses ? "She's ready for her last dose." : "She needs two doses.")}</>
                : h(low.length ? `She isn't ill, but she needs ${low.map((n) => words[n]).join(" and ")}.` : pet.health < 90 ? "She's getting stronger." : "She's bright and healthy.")}
            </p>
            <div className="flex gap-1.5">
              <Btn look={ill ? "main" : undefined} className="flex-1" disabled={!ill || ill.wait > 0} onClick={() => { stage.medicine(); onClose(); }}>{ill && ill.wait > 0 ? "Next dose soon" : "Give medicine"}</Btn>
              {job && <Btn look={due ? "main" : undefined} className="flex-1" disabled={!due} onClick={() => { stage.job(); onClose(); }}>{due ? h(job.button) : "Done for today"}</Btn>}
            </div>
            <Operation stage={stage} pet={pet} onClose={onClose} />
            {job && <p className="text-[13px] leading-tight text-muted">{job.why}</p>}
            {(what || job) && <Listen lines={[...(what ? [what.why] : []), ...(job ? [job.why] : [])]} />}
          </div>
        )}
        {tab === "tips" && (
          <div className="grid gap-1.5 text-[14px] leading-snug">
            <Listen lines={quickTips(pet.kind)} />
            <ul className="grid gap-1">{quickTips(pet.kind).map((t) => <li key={t} className={lit(heard === t)}>{t}</li>)}</ul>
          </div>
        )}
        {tab === "album" && (
          <div className="grid gap-2 text-[14px]">
            <label className="flex items-center gap-2 font-semibold">
              Name
              <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} onBlur={() => stage.rename(name)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
            </label>
            <p className="text-muted">
              {breed}. Day {Math.floor(pet.age) + 1} with you, {S.learned(pet)} of 6 tricks. Best games: {sp.games.filter((x) => pet.best[x.id]).map((x) => `${x.name} ${pet.best[x.id]}`).join(", ") || "none yet"}.
            </p>
            {collar && <Options label={collar.label} list={collar.list} value={pet.style.wear} pick={(id) => stage.wear(id)} />}
            {pet.past.length > 0 && (
              <ul className="grid gap-1" aria-label={`${sp.label}s you remember`}>
                {pet.past.slice(0, 3).map((p, i) => (
                  <li key={`${p.name}${i}`} className="flex items-center gap-2">
                    {/* dynamic: her own colour */}
                    <span className="h-3 w-3 rounded-full border border-line" style={{ background: coatName(p.kind, p.breed ?? "", p.colour).dot[1] }} />
                    <b>{p.name}</b> {p.days} {p.days === 1 ? "day" : "days"}, {p.tricks} {p.tricks === 1 ? "trick" : "tricks"}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {tab === "more" && <More name={S.names(pet)} brief />}
      </div>
    </Sheet>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className="grid list-decimal gap-1 pl-5">{children}</ol>;

/** How to keep another pet: one home screen icon each. */
export function More({ name, brief = false }: { name: string; brief?: boolean }) {
  const site = <a className="font-bold text-accent underline" href="/" target="_blank" rel="noreferrer">pets.freegamestore.online</a>;
  return (
    <div className="grid gap-2 text-[14px] leading-snug">
      <p>One icon is home to one kind of pet: up to three of the same breed. For a different animal or breed, add Pets to your home screen again. Every icon has its own pets.</p>
      {movesOut() ? (
        <Steps>
          {atHome() ? <li>Open {site} in your browser.</li> : null}
          {atHome() || !name ? <li>Choose your new pet there.</li> : null}
          <li>In the browser menu, tap <b>Add to Home screen</b> or <b>Install</b>.</li>
          {!atHome() && name ? <li>This page is free for a new pet then. {name} will be on the new icon.</li> : null}
        </Steps>
      ) : (
        <Steps>
          <li>{atHome() ? <>Open {site} in Safari.</> : "Stay on this page in your browser."}</li>
          <li>Tap <b>Share</b>, then <b>Add to Home Screen</b>.</li>
          <li>Give it a new name, open the new icon and choose a pet.</li>
        </Steps>
      )}
      {!brief && <Offline />}
    </div>
  );
}

function Offline() {
  const ok = useSyncExternalStore(onOffline, offlineReady);
  return (
    <p>
      {ok ? <b>Ready to play without internet.</b> : "Getting ready to play without internet."} Open each new icon once while you're online.
    </p>
  );
}

export function MoreSheet({ pet, onClose, startOver }: Props) {
  return (
    <Sheet title="More pets" onClose={onClose}>
      <div className="grid min-h-0 gap-3 overflow-y-auto">
        <More name={pet.adopted ? S.names(pet) : ""} />
        <StartOver pet={pet} startOver={startOver} />
      </div>
    </Sheet>
  );
}

/** Back to choosing an animal, for this icon only. It asks twice, and the safe answer always comes first. */
export function StartOver({ pet, startOver }: Pick<Props, "pet" | "startOver">) {
  const [asked, setAsked] = useState(0);
  const all = S.names(pet);
  const several = pet.mates.length > 0;
  const their = several ? "their" : he(pet.sex, "her");
  if (!pet.adopted) return null;
  if (!asked)
    return (
      <div className="grid gap-2 text-[14px] leading-snug">
        <p>Want a different animal or breed on this icon? You can start over from the beginning.</p>
        <Btn onClick={() => setAsked(1)}>Start over</Btn>
      </div>
    );
  const yes = () => {
    if (asked === 1) setAsked(2);
    else startOver();
  };
  return (
    <div ref={(el) => el?.scrollIntoView?.({ block: "nearest" })} role="group" aria-label="Start over" className="grid gap-2 rounded-2xl border-2 border-danger p-3 text-[15px] leading-snug" aria-live="polite">
      <p className="font-display text-[18px] font-bold leading-tight">{asked === 1 ? `Say goodbye to ${all}?` : "Are you really sure?"}</p>
      <p>
        {asked === 1
          ? `${all}, ${their} tricks, your ${pet.coins} coins, ${their} toys and the album will all be gone from this icon. A real pet can't be started over, so ask a grown-up first.`
          : `This can't be undone. ${all} won't come back.`}
      </p>
      <Btn look="main" onClick={() => setAsked(0)}>{pet.alive || several ? `Keep ${several ? "them" : pet.name}` : "Go back"}</Btn>
      <Btn className="!text-danger" onClick={yes}>{asked === 1 ? "Yes, start over" : `Yes, delete ${several ? "them all" : pet.name}`}</Btn>
      <p className="text-[13px] text-muted">Pets on your other home screen icons stay as they are.</p>
    </div>
  );
}

export function ShopSheet({ stage, pet, onClose }: Props) {
  return (
    <Sheet title={he(pet.sex, "Her shop")} onClose={onClose} extra={<span className="text-[15px] font-bold">{pet.coins} coins</span>}>
      <div className="grid grid-cols-4 gap-2">
        {itemsFor(pet.kind).map((it) => {
          const own = pet.owned.includes(it.id);
          return (
            <button key={it.id} type="button" className={`${TILE} ${!own && pet.coins < it.cost ? "opacity-55" : ""}`} onClick={() => stage.buy(it)}>
              <Pic id={it.id} size={30} />
              {it.name}
              <span className="text-[12px] font-bold text-accent">{own ? (it.wall ? (pet.wall === it.id ? "In use" : "Use") : "Yours") : it.cost}</span>
            </button>
          );
        })}
      </div>
      <p className={NOTE}>{he(pet.sex, "Toys keep her happy for longer.")} Care and play earn coins.</p>
    </Sheet>
  );
}
