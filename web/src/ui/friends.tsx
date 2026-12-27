import { useState } from "react";
import { friendLines } from "../game/friends";
import * as S from "../game/sim";
import { SPECIES } from "../game/species";
import type { Stage } from "../game/stage";
import { Looks } from "./adopt";
import { Btn, Icon, Sheet } from "./bits";
import { Listen, lit, useTalk } from "./listen";

const troubled = (m: S.Own) => m.ill !== null || m.health < 40;

/** Everyone who lives here. A tap on a name makes that one the pet you're looking after. */
export function Who({ stage, pet, add, family, className = "" }: { stage: Stage; pet: S.Pet; add?: () => void; family?: () => void; className?: string }) {
  const all = S.everyone(pet);
  if (all.length < 2 && !add && !family) return null;
  return (
    <div className={`flex min-w-0 gap-1 ${className}`} role="group" aria-label="Your pets">
      {all.length > 1 && all.map((m) => (
        <button key={m.id} type="button" aria-label={troubled(m) ? `${m.name}, not well` : m.name} aria-pressed={m.id === pet.id} onClick={() => stage.choose_(m.id)} className={`flex h-[44px] min-w-0 max-w-[104px] items-center gap-1 rounded-xl border-2 bg-paper px-2 text-[13px] font-bold ${m.id === pet.id ? "border-accent" : "border-line"}`}>
          {troubled(m) && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger" />}
          <span className="truncate">{m.name}</span>
        </button>
      ))}
      {add && family && (all.length > 1 || pet.litter || pet.due !== undefined) ? (
        <button type="button" onClick={family} aria-label="Living together" className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border bg-paper ${pet.split ? "border-accent text-accent" : "border-line"}`}>
          <Icon name="family" size={22} />
        </button>
      ) : add && all.length < S.MOST ? (
        <button type="button" onClick={add} aria-label={`Add another ${SPECIES[pet.kind].one}`} className="flex h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-line bg-paper px-2 text-[13px] font-bold">
          <Icon name="plus" size={18} />{all.length < 2 && "Add a friend"}
        </button>
      ) : null}
    </div>
  );
}

/** What to think about before another one comes to live here. */
export function FriendSheet({ stage, pet, onClose }: { stage: Stage; pet: S.Pet; onClose: () => void }) {
  const { one } = SPECIES[pet.kind];
  const lines = friendLines(pet.kind);
  const { line: heard } = useTalk();
  const awake = !pet.asleep;
  return (
    <Sheet title={`Another ${one}?`} onClose={onClose}>
      <div className="grid gap-2.5 text-[15px] leading-snug">
        <Listen lines={lines} />
        <ul className="grid gap-1.5">
          {lines.map((line) => <li key={line} className={`flex gap-2 ${lit(heard === line)}`}><span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-accent" />{line}</li>)}
        </ul>
        <p className="text-[14px] text-muted">{awake ? `Up to three can live here together. They all share one breed, but each has its own name and look.` : `Wait until it's light again. ${S.names(pet)} ${pet.mates.length ? "are" : "is"} asleep.`}</p>
        <div className="flex gap-1.5">
          <Btn onClick={onClose}>Not now</Btn>
          <Btn look="main" className="flex-1" disabled={!awake} onClick={() => { onClose(); stage.tryFriend(); }}>Meet a new {one}</Btn>
        </div>
      </div>
    </Sheet>
  );
}

/** She stands in the kitchen already, while her looks and name are chosen. */
export function Newcomer({ stage, pet, it }: { stage: Stage; pet: S.Pet; it: S.Own }) {
  const [name, setName] = useState(it.name);
  return (
    <Looks
      kind={pet.kind}
      breed={pet.breed}
      look={it}
      dress={(o) => stage.dressFriend(o)}
      name={name}
      setName={setName}
      back={() => stage.sendBack()}
      backLabel="Not now"
      done={() => stage.welcome(name)}
    />
  );
}
