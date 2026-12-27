import { useState } from "react";
import { APART, BAD_HOMES, canFix, FAST, GOOD_HOMES, grown, HANDS, HOMES_HELP, OP_COST, type Sex, tense, YOUNG } from "../game/family";
import * as S from "../game/sim";
import { SPECIES } from "../game/species";
import type { Stage } from "../game/stage";
import { he } from "../game/words";
import { Bar, Btn, Icon, Sheet } from "./bits";
import { Listen, lit, useTalk } from "./listen";

/** A girl or a boy. */
export function GirlBoy({ value, pick }: { value: Sex; pick: (s: Sex) => void }) {
  return (
    <span className="flex shrink-0 gap-1" role="group" aria-label="Girl or boy">
      {([["f", "Girl"], ["m", "Boy"]] as const).map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => pick(id)} className={`h-[44px] min-w-[48px] rounded-xl border-2 bg-panel px-1 text-[14px] font-bold ${value === id ? "border-accent" : "border-line"}`}>{label}</button>
      ))}
    </span>
  );
}

const about = (p: S.Pet, m: S.Own) => {
  const { babies, eggs } = YOUNG[p.kind];
  if (m.due !== undefined) return eggs ? "has laid eggs" : `is going to have ${babies}`;
  if (p.litter?.mum === m.id) return `is a mother of ${p.litter.coats.length}`;
  return `${m.sex === "m" ? "Boy" : "Girl"}${m.fixed ? `, can't have ${babies}` : ""}`;
};

/** What needs doing at once, over the scene: a wall, or homes for the babies. */
export function Urgent({ stage, pet, homes }: { stage: Stage; pet: S.Pet; homes: () => void }) {
  if (tense(pet)) return <Btn look="main" className="!bg-danger shadow-lg" onClick={() => stage.wall(true)}>Put the wall up</Btn>;
  if (grown(pet)) return <Btn look="main" className="shadow-lg" onClick={homes}>Find good homes for the {pet.litter!.coats.length === 1 ? YOUNG[pet.kind].baby : YOUNG[pet.kind].babies}</Btn>;
  return null;
}

/** Everyone at home: who is a boy or a girl, how they get on, the wall and the babies. */
export function FamilySheet({ stage, pet, onClose, homes, add }: { stage: Stage; pet: S.Pet; onClose: () => void; homes: () => void; add: () => void }) {
  const all = S.everyone(pet);
  const { one } = SPECIES[pet.kind];
  const y = YOUNG[pet.kind];
  const { line: heard } = useTalk();
  const l = pet.litter;
  const cross = pet.strife;
  const lines = [...(pet.kind === "fish" ? [] : [pet.split ? APART : HANDS]), ...(l || all.some((m) => m.due !== undefined) ? [FAST] : [])];
  return (
    <Sheet title="Living together" onClose={onClose}>
      <div className="grid gap-2 text-[15px] leading-snug">
        <ul className="grid gap-1">
          {all.map((m) => <li key={m.id}><b>{m.name}</b> <span className="text-muted">{about(pet, m)}</span></li>)}
        </ul>
        {all.length > 1 && pet.kind !== "fish" && (
          <>
            <div className="grid grid-cols-[92px_1fr] items-center gap-2 font-semibold">Friendship <Bar value={100 - cross} label="Friendship" /></div>
            <p>{pet.split ? "The wall is up. They can see and smell each other, but they can't fight." : cross > 45 ? "They're very cross. They may fight soon." : cross > 15 ? "They don't always get on. Watch them." : "They get on well."}</p>
            <Btn look={!pet.split && cross > 45 ? "main" : undefined} onClick={() => { stage.wall(!pet.split); onClose(); }}>{pet.split ? "Take the wall down" : "Put a wall up"}</Btn>
          </>
        )}
        {l && (
          <p>{grown(pet) ? `The ${l.coats.length === 1 ? y.baby : y.babies} can leave now.` : `The ${y.babies} still need their mother. They need extra food and water too.`}</p>
        )}
        {l && grown(pet) && <Btn look="main" onClick={homes}>Find good homes</Btn>}
        {lines.length > 0 && <Listen lines={lines} />}
        {lines.map((line) => <p key={line} className={`text-[14px] ${lit(heard === line)}`}>{line}</p>)}
        {all.length < S.MOST && <Btn onClick={add}><span className="flex items-center justify-center gap-1"><Icon name="plus" size={18} />Add another {one}</span></Btn>}
      </div>
    </Sheet>
  );
}

/** Two families ask for a baby. One home is good, and the other isn't. */
export function HomesSheet({ stage, pet, onClose }: { stage: Stage; pet: S.Pet; onClose: () => void }) {
  const [no, setNo] = useState("");
  const { line: heard } = useTalk();
  const left = pet.litter?.coats.length ?? 0;
  const n = pet.homed;
  const good = GOOD_HOMES[n % GOOD_HOMES.length]!;
  const bad = BAD_HOMES[(n * 3 + 1) % BAD_HOMES.length]!;
  const two = (n * 7) % 3 === 1 ? [bad[0], good] : [good, bad[0]];
  const y = YOUNG[pet.kind];
  if (!left)
    return (
      <Sheet title="All have a home" onClose={onClose}>
        <p className="text-[16px] leading-snug">Well done! Every one has a good home now. You found homes for {n} {n === 1 ? y.baby : y.babies} so far.</p>
        <Btn look="main" className="mt-3 w-full" onClick={onClose}>Done</Btn>
      </Sheet>
    );
  const pick = (say: string) => {
    if (say !== good) return setNo(bad[1]);
    setNo("");
    stage.rehome();
  };
  return (
    <Sheet title="Who can give a good home?" onClose={onClose} extra={<span className="text-[14px] font-semibold text-muted">{left} left</span>}>
      <div className="grid gap-2 text-[16px] leading-snug">
        <Listen lines={[...two, HOMES_HELP]} />
        {two.map((say, i) => (
          <button key={say} type="button" onClick={() => pick(say)} className="flex min-h-[64px] items-center gap-3 rounded-2xl border-2 border-line bg-panel px-3 py-2 text-left font-semibold">
            <span className="shrink-0 text-accent"><Icon name="home" size={30} /></span>
            <span className={lit(heard === say)}><span className="block text-[13px] font-bold text-muted">Family {i + 1}</span>{say}</span>
          </button>
        ))}
        <p className="min-h-[44px] text-[15px]" aria-live="polite">{no ? <b className="text-danger">{no}</b> : HOMES_HELP}</p>
      </div>
    </Sheet>
  );
}

/** At the vet: the operation that stops babies. */
export function Operation({ stage, pet, onClose }: { stage: Stage; pet: S.Pet; onClose: () => void }) {
  const no = canFix(pet);
  const { babies } = YOUNG[pet.kind];
  const [sure, setSure] = useState(false);
  if (no === "never") return null;
  if (no === "done") return <p className="text-[14px] text-muted">{he(pet.sex, `She had an operation, so she can't have ${babies}.`)}</p>;
  if (!sure) return <Btn disabled={no !== ""} onClick={() => setSure(true)}>{no ? he(pet.sex, no) : `Operation to stop ${babies}, ${OP_COST} coins`}</Btn>;
  return (
    <div className="grid gap-1.5 rounded-xl border-2 border-accent p-2">
      <p className="text-[14px] leading-tight">{he(pet.sex, `The vet does a small operation while she sleeps. Then ${pet.name} can never have ${babies}. She needs rest after it.`)}</p>
      <div className="flex gap-1.5">
        <Btn onClick={() => setSure(false)}>Not now</Btn>
        <Btn look="main" className="flex-1" onClick={() => { stage.operate(); onClose(); }}>Yes, go to the vet</Btn>
      </div>
    </div>
  );
}
